import asyncHandler from "../utils/asyncHandler.js";
import { Appointment } from "../models/appointment.model.js";
import { VetProfile } from "../models/vetProfile.model.js";
import { Pet } from "../models/pet.model.js";
import ApiError from "../utils/ApiError.js";
import ApiResponse from "../utils/ApiResponse.js";

const bookAppointment = asyncHandler(async (req, res) => {
    const { vetId, petId, appointmentTime, reasonForVisit } = req.body;
    const petOwnerId = req.user._id;
    const vetProfile = await VetProfile.findOne({ user: vetId });
    if (!vetProfile) throw new ApiError(404, "Vet profile not found, cannot determine fee.");
    const appointment = await Appointment.create({
        petOwner: petOwnerId, vet: vetId, pet: petId,
        appointmentTime, reasonForVisit, consultationFee: vetProfile.consultationFee,
    });
    return res.status(201).json(new ApiResponse(201, appointment, "Appointment created and awaiting payment."));
});

const getMyAppointments = asyncHandler(async (req, res) => {
    try {
        let query = {};
        if (req.user.role === 'VET') query = { vet: req.user._id };
        else query = { petOwner: req.user._id };
        query.status = { $in: ['SCHEDULED', 'COMPLETED', 'CANCELLED'] };

        const appointments = await Appointment.find(query).sort({ appointmentTime: -1 })
            .populate([
                 { path: "pet", select: "name species" },
                 { path: "vet", select: "fullName avatar" }, 
                 { path: "petOwner", select: "fullName avatar" }
            ]).lean();
        return res.status(200).json(new ApiResponse(200, appointments, "Appointments fetched successfully"));
    } catch (error) {
        console.error("Error fetching appointments:", error);
        throw new ApiError(500, "An error occurred while fetching appointments.");
    }
});

const updateAppointmentStatus = asyncHandler(async (req, res) => {
    const { status } = req.body;
    const { appointmentId } = req.params;
    const appointment = await Appointment.findById(appointmentId);
    if (!appointment) throw new ApiError(404, "Appointment not found.");
    if (appointment.petOwner.toString() !== req.user._id.toString() && appointment.vet.toString() !== req.user._id.toString()) {
        throw new ApiError(403, "You do not have permission to update this appointment.");
    }
    appointment.status = status;
    await appointment.save();
    return res.status(200).json(new ApiResponse(200, appointment, `Appointment status updated to ${status}`));
});

// --- UPDATED FUNCTION WITH DEBUG LOGS ---
const getPetHistory = asyncHandler(async (req, res) => {
    console.log("\n--- 2. API CALL: getPetHistory ---"); // <-- ADDED LOG
    const { petId } = req.params;
    const { _id: userId, role } = req.user;

    console.log(`User Role: ${role}, User ID: ${userId}`);
    console.log(`Attempting to find history for Pet ID: ${petId}`);

    // --- A. Check Permission ---
    const pet = await Pet.findById(petId);
    if (!pet) {
        console.log("--- PERMISSION DENIED (Pet not found) ---");
        throw new ApiError(404, "Pet not found.");
    }
    
    const isOwner = pet.owner.toString() === userId.toString();
    console.log("Is user the owner?", isOwner ? "YES" : "NO");

    let isVetWithAccess = false;
    if (!isOwner && role === 'VET') {
        console.log("Not owner. Checking Vet permissions...");
        const hasAppointment = await Appointment.findOne({
            pet: petId,
            vet: userId
        });
        isVetWithAccess = !!hasAppointment;
        console.log("Appointment Found?", isVetWithAccess ? "YES" : "NO");
    }

    if (!isOwner && !isVetWithAccess) {
        console.log("--- PERMISSION DENIED (Not owner or vet) ---");
        throw new ApiError(403, "You do not have permission to view this pet's history.");
    }

    // --- B. Fetch Data ---
    console.log("--- PERMISSION GRANTED. Fetching history. ---");
    const appointments = await Appointment.find({
        pet: petId,
        status: { $in: ['SCHEDULED', 'COMPLETED', 'CANCELLED'] }
    })
    .populate("vet", "fullName")
    .sort({ appointmentTime: -1 });

    return res.status(200).json(new ApiResponse(200, appointments, "Pet history fetched successfully."));
});

export { bookAppointment, getMyAppointments, updateAppointmentStatus, getPetHistory };