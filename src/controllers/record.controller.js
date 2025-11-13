import asyncHandler from "../utils/asyncHandler.js";
import ApiError from "../utils/ApiError.js";
import { Appointment } from "../models/appointment.model.js";
import { MedicalRecord } from "../models/medicalRecord.model.js";
import ApiResponse from "../utils/ApiResponse.js";
import { similarityService } from "../services/similarity.service.js";

const createMedicalRecord = asyncHandler(async (req, res) => {
    // 1. Ensure the user is a vet
    if (req.user.role !== 'VET') {
        throw new ApiError(403, "Only vets can create medical records.");
    }

    // 2. Get details from the request body
    const { appointmentId, diagnosis, vetNotes, prescription } = req.body;

    // 3. Find the appointment to link the record to
    const appointment = await Appointment.findById(appointmentId);
    if (!appointment) {
        throw new ApiError(404, "Appointment not found.");
    }

    // 4. Check if a record for this appointment already exists
    const existingRecord = await MedicalRecord.findOne({ appointment: appointmentId });
    if (existingRecord) {
        throw new ApiError(409, "A medical record for this appointment already exists.");
    }

    // 5. Create the record
    const record = await MedicalRecord.create({
        appointment: appointmentId,
        pet: appointment.pet,
        vet: req.user._id, // The logged-in vet
        diagnosis,
        vetNotes,
        prescription,
    });

    // 6. Update the appointment status to 'COMPLETED'
    appointment.status = 'COMPLETED';
    await appointment.save();

    return res.status(201).json(new ApiResponse(201, record, "Medical record created and appointment completed."));
});

const findSimilarMedicalRecords = asyncHandler(async (req, res) => {
    const { recordId } = req.params;

    const similarRecords = await similarityService.findSimilarRecords(recordId);

    return res.status(200).json(new ApiResponse(200, similarRecords, "Similar records fetched successfully."));
});

const getRecordsForPet = asyncHandler(async (req, res) => {
    const { petId } = req.params;
    // You might want to add a check here to ensure the req.user is the owner of the pet
    const records = await MedicalRecord.find({ pet: petId }).populate("vet", "fullName");
    return res.status(200).json(new ApiResponse(200, records, "Medical records fetched successfully."));
});

export { createMedicalRecord, findSimilarMedicalRecords, getRecordsForPet };