import asyncHandler from "../utils/asyncHandler.js";
import ApiError from "../utils/ApiError.js";
import { Pet } from "../models/pet.model.js";
import { Appointment } from "../models/appointment.model.js";
import ApiResponse from "../utils/ApiResponse.js";

const createPetProfile = asyncHandler(async (req, res) => {
    const { name, species, breed, dateOfBirth, gender, weight, height } = req.body;
    const pet = await Pet.create({
        owner: req.user._id, name, species, breed, dateOfBirth, gender,
        weight: weight || null, height: height || null,
    });
    return res.status(201).json(new ApiResponse(201, pet, "Pet profile created successfully"));
});

const getMyPets = asyncHandler(async (req, res) => {
    const pets = await Pet.find({ owner: req.user._id });
    return res.status(200).json(new ApiResponse(200, pets, "User pets fetched successfully"));
});

// --- UPDATED FUNCTION WITH DEBUG LOGS ---
const getPetById = asyncHandler(async (req, res) => {
    console.log("\n--- 1. API CALL: getPetById ---"); // <-- ADDED LOG
    const { petId } = req.params;
    const { _id: userId, role } = req.user;

    console.log(`User Role: ${role}, User ID: ${userId}`);
    console.log(`Attempting to find Pet ID: ${petId}`);

    // 1. Check if the user is the owner
    let pet = await Pet.findOne({ _id: petId, owner: userId });
    console.log("Is user the owner?", pet ? "YES" : "NO");

    // 2. If not the owner, check if the user is a VET who has an appointment
    if (!pet && role === 'VET') {
        console.log("Not owner. Checking Vet permissions...");
        const hasAppointment = await Appointment.findOne({
            pet: petId,
            vet: userId
        });
        
        console.log("Appointment Found?", hasAppointment ? "YES" : "NO");

        if (hasAppointment) {
            console.log("Permission GRANTED. Fetching pet.");
            pet = await Pet.findById(petId);
        }
    }

    // 3. Final check
    if (!pet) {
        console.log("--- PERMISSION DENIED ---");
        throw new ApiError(404, "Pet not found or you do not have permission to view it.");
    }

    console.log("--- PERMISSION GRANTED. Sending pet data. ---");
    return res.status(200).json(new ApiResponse(200, pet, "Pet fetched successfully"));
});

const deletePet = asyncHandler(async (req, res) => {
    const pet = await Pet.findOneAndDelete({ _id: req.params.petId, owner: req.user._id });
    if (!pet) throw new ApiError(404, "Pet not found or you do not have permission to delete it.");
    return res.status(200).json(new ApiResponse(200, {}, "Pet profile deleted successfully"));
});

const updatePet = asyncHandler(async (req, res) => {
    const { name, species, breed, dateOfBirth, gender, weight, height } = req.body;
    const pet = await Pet.findOneAndUpdate(
        { _id: req.params.petId, owner: req.user._id },
        { $set: { name, species, breed, dateOfBirth, gender, weight: weight || null, height: height || null, } },
        { new: true }
    );
    if (!pet) throw new ApiError(404, "Pet not found or you do not have permission to update it.");
    return res.status(200).json(new ApiResponse(200, pet, "Pet profile updated successfully"));
});

const updatePetAvatar = asyncHandler(async (req, res) => {
    const { petId } = req.params;
    if (!req.uploadedFile) throw new ApiError(400, "Avatar file is missing");
    const pet = await Pet.findOne({ _id: petId, owner: req.user._id });
    if (!pet) throw new ApiError(404, "Pet not found or you do not have permission.");
    pet.avatar = { url: req.uploadedFile.url, fileId: req.uploadedFile.fileId };
    await pet.save();
    return res.status(200).json(new ApiResponse(200, pet, "Pet avatar updated successfully."));
});

export { createPetProfile, getMyPets, getPetById, deletePet, updatePet, updatePetAvatar };