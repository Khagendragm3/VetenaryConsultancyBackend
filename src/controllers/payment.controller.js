import asyncHandler from "../utils/asyncHandler.js";
import ApiError from "../utils/ApiError.js";
import ApiResponse from "../utils/ApiResponse.js";
import { Appointment } from "../models/appointment.model.js";
import { VetProfile } from "../models/vetProfile.model.js";
import { esewaService } from "../services/esewa.service.js";
import { v4 as uuidv4 } from 'uuid';
import axios from "axios";

const IS_TEST_MODE = process.env.NODE_ENV === 'development';

const initiateEsewaPayment = asyncHandler(async (req, res) => {
    const { appointmentId } = req.body;
    const appointment = await Appointment.findById(appointmentId);
    if (!appointment) throw new ApiError(404, "Appointment not found");
    const vetProfile = await VetProfile.findOne({ user: appointment.vet });
    if (!vetProfile) throw new ApiError(404, "Vet profile not found");
    const transaction_uuid = uuidv4();
    appointment.transactionUuid = transaction_uuid;
    await appointment.save();

    if (IS_TEST_MODE) {
        const mockSuccessData = { status: "COMPLETE", total_amount: vetProfile.consultationFee, transaction_uuid, product_code: esewaService.config.MERCHANT_CODE };
        const encodedData = Buffer.from(JSON.stringify(mockSuccessData)).toString('base64');
        const mockPaymentUrl = `${process.env.APP_BASE_URL}/payment-status?data=${encodedData}`;
        return res.status(200).json(new ApiResponse(200, { isTestMode: true, paymentUrl: mockPaymentUrl }, "Test payment initiated."));
    }
    
    const payload = { amount: vetProfile.consultationFee, failure_url: `${process.env.APP_BASE_URL}/payment-status?status=failure`, product_delivery_charge: "0", product_service_charge: "0", product_code: esewaService.config.MERCHANT_CODE, success_url: `${process.env.APP_BASE_URL}/payment-status`, tax_amount: "0", total_amount: vetProfile.consultationFee, transaction_uuid };
    const signature = esewaService.createSignature(payload);
    const formData = { ...payload, signature, signed_field_names: "total_amount,transaction_uuid,product_code" };
    return res.status(200).json(new ApiResponse(200, { isTestMode: false, formData, paymentUrl: `${esewaService.config.BASE_URL}/epay/main` }, "eSewa form data generated."));
});

const verifyEsewaPayment = asyncHandler(async (req, res) => {
    const { encodedData } = req.body;
    if (!encodedData) throw new ApiError(400, "eSewa data is required.");

    const decodedData = JSON.parse(Buffer.from(encodedData, 'base64').toString('utf-8'));
    const { transaction_uuid, total_amount, product_code, status } = decodedData;

    let appointment = await Appointment.findOne({ transactionUuid: transaction_uuid });
    if (!appointment) throw new ApiError(404, "Transaction not found in our system.");

    // Test mode verification logic
    if (IS_TEST_MODE && status === "COMPLETE") {
        // --- FINAL FIX: Update the unified status field ---
        appointment.status = 'SCHEDULED'; 
        await appointment.save();
        const populatedAppointment = await Appointment.findById(appointment._id).populate({ path: 'vet', select: 'fullName' }).lean();
        return res.status(200).json(new ApiResponse(200, { appointment: populatedAppointment, message: "Mock payment verified and completed." }));
    }

    // Live mode verification logic
    const verificationUrl = `${esewaService.config.APP_BASE_URL}/api/epay/transaction/status/?product_code=${product_code}&total_amount=${total_amount}&transaction_uuid=${transaction_uuid}`;

    try {
        const response = await axios.get(verificationUrl);
        if (response.data.status === "COMPLETE") {
            // --- FINAL FIX: Update the unified status field ---
            appointment.status = 'SCHEDULED'; 
            await appointment.save();
            const populatedAppointment = await Appointment.findById(appointment._id).populate({ path: 'vet', select: 'fullName' }).lean();
            return res.status(200).json(new ApiResponse(200, { appointment: populatedAppointment, message: "Payment verified and completed." }));
        } else {
             return res.status(400).json(new ApiResponse(400, { status: response.data.status, message: `Payment not completed. Status: ${response.data.status}` }));
        }
    } catch (error) {
        console.error("eSewa Verification Error:", error.response?.data || error.message);
        throw new ApiError(500, "Failed to verify eSewa transaction.");
    }
});

export { initiateEsewaPayment, verifyEsewaPayment };

