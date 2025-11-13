import asyncHandler from "../utils/asyncHandler.js";
import ApiError from "../utils/ApiError.js";
import { VetProfile } from "../models/vetProfile.model.js";
import ApiResponse from "../utils/ApiResponse.js";

const createOrUpdateVetProfile = asyncHandler(async (req, res) => {
    if (req.user.role !== 'VET') {
        throw new ApiError(403, "Only VETs can create a profile.");
    }

    // Correctly handle the new 'education' field from the request body
    const { specializations, bio, licenseNumber, experienceYears, consultationFee, education } = req.body;
    
    const profileData = {
        specializations,
        bio,
        licenseNumber,
        experienceYears,
        consultationFee,
        education, // Save the new education array
    };

    const profile = await VetProfile.findOneAndUpdate(
        { user: req.user._id },
        { $set: profileData },
        { new: true, upsert: true, runValidators: true }
    ).populate('user', 'fullName email');

    return res.status(200).json(new ApiResponse(200, profile, "Vet profile updated successfully."));
});

// --- UPDATED FUNCTION ---
const getAllVets = asyncHandler(async (req, res) => {
    const { specialty } = req.query; // Get the specialty from the query

    // 1. Build the base query
    let query = { isVerified: true };

    // 2. Add filters if they exist
    if (specialty) {
        // This line filters the database for vets whose 'specializations'
        // array contains the value passed in the 'specialty' query.
        query.specializations = specialty;
    }

    // 3. Find vets based on the built query and populate user data
    const vets = await VetProfile.find(query)
        .populate("user", "fullName email avatar")
        .lean();
    
    // Note: Sorting by rating or name is best done on the frontend
    // after fetching, as it's complex to sort on populated fields.

    return res.status(200).json(new ApiResponse(200, vets, "Verified vets fetched successfully"));
});

const getVetProfileByUserId = asyncHandler(async (req, res) => {
    const { userId } = req.params;

    // --- THIS IS THE FIX FOR THE INFINITE SPINNER ---
    try {
        const profile = await VetProfile.findOne({ user: userId })
            .populate('user', 'fullName email avatar')
            .lean();

        if (!profile) {
            // Gracefully handle when a vet has not created a profile yet
            return res.status(200).json(new ApiResponse(200, null, "Vet profile has not been created yet."));
        }
        
        // Handle data integrity issues where the profile exists but the user was deleted
        if (!profile.user) {
             throw new ApiError(404, "Associated user for this profile not found.");
        }

        return res.status(200).json(new ApiResponse(200, profile, "Vet profile fetched successfully."));

    } catch (error) {
        // This catch block guarantees a response is ALWAYS sent, even if a db error occurs.
        console.error("Error fetching vet profile:", error);
        throw new ApiError(500, "An error occurred while fetching the vet profile.");
    }
});

export { createOrUpdateVetProfile, getAllVets, getVetProfileByUserId };