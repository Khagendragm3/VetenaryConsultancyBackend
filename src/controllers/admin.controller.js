import asyncHandler from "../utils/asyncHandler.js";
import { User } from "../models/user.model.js";
import { Appointment } from "../models/appointment.model.js";
import ApiError from "../utils/ApiError.js";
import ApiResponse from "../utils/ApiResponse.js";
import { Review } from "../models/review.model.js";
import { VetProfile } from "../models/vetProfile.model.js";
// --- 1. NEW IMPORT ---
import { knowledgeBaseService } from "../services/knowledgebase.service.js";

const getPlatformStats = asyncHandler(async (req, res) => {
    // ... (existing code, no changes)
    const totalUsers = await User.countDocuments();
    const totalVets = await User.countDocuments({ role: 'VET' });
    const totalAppointments = await Appointment.countDocuments();
    const completedAppointments = await Appointment.countDocuments({ status: 'COMPLETED' });

    const stats = {
        totalUsers,
        totalVets,
        totalAppointments,
        completedAppointments,
    };

    return res.status(200).json(new ApiResponse(200, stats, "Platform statistics fetched successfully."));
});

const getAllUsers = asyncHandler(async (req, res) => {
    // ... (existing code, no changes)
    const users = await User.find({}).select("-password -refreshToken").lean();
    const vetProfiles = await VetProfile.find({}).lean();
    const vetProfileMap = new Map();
    vetProfiles.forEach(p => vetProfileMap.set(p.user.toString(), p));
    const usersWithProfile = users.map(user => ({
        ...user,
        vetProfile: user.role === 'VET' ? vetProfileMap.get(user._id.toString()) : undefined
    }));
    
    return res.status(200).json(new ApiResponse(200, usersWithProfile, "All users fetched successfully."));
});

const toggleUserStatus = asyncHandler(async (req, res) => {
    // ... (existing code, no changes)
    const { userId } = req.params;
    const user = await User.findById(userId);
    if (!user) {
        throw new ApiError(404, "User not found");
    }

    user.isActive = !user.isActive;
    await user.save({ validateBeforeSave: false });

    return res.status(200).json(new ApiResponse(200, { userId: user._id, isActive: user.isActive }, `User status updated successfully.`));
});

const deleteReview = asyncHandler(async (req, res) => {
    // ... (existing code, no changes)
    const { reviewId } = req.params;
    const review = await Review.findByIdAndDelete(reviewId);
    if (!review) {
        throw new ApiError(404, "Review not found");
    }
    return res.status(200).json(new ApiResponse(200, {}, "Review deleted successfully."));
});

const createUserByAdmin = asyncHandler(async (req, res) => {
    // ... (existing code, no changes)
    const { fullName, email, password, role } = req.body;

    if ([fullName, email, password, role].some((field) => field?.trim() === "")) {
        throw new ApiError(400, "All fields are required");
    }

    const existedUser = await User.findOne({ email });
    if (existedUser) {
        throw new ApiError(409, "User with this email already exists");
    }

    const user = await User.create({ fullName, email, password, role });

    if (!user) {
        throw new ApiError(500, "Something went wrong while creating the user");
    }
    
    const createdUser = await User.findById(user._id).select("-password -refreshToken");

    return res.status(201).json(
        new ApiResponse(201, createdUser, "User created successfully")
    );
});

const updateUserByAdmin = asyncHandler(async (req, res) => {
    // ... (existing code, no changes)
    const { userId } = req.params;
    const { fullName } = req.body;

    if (!fullName) {
        throw new ApiError(400, "Full name is required.");
    }

    const user = await User.findByIdAndUpdate(
        userId,
        { $set: { fullName } },
        { new: true }
    ).select("-password -refreshToken");

    if (!user) {
        throw new ApiError(404, "User not found");
    }

    return res.status(200).json(
        new ApiResponse(200, user, "User updated successfully")
    );
});

const updateVetVerificationStatus = asyncHandler(async (req, res) => {
    // ... (existing code, no changes)
    const { vetUserId } = req.params;
    const { status } = req.body;

    if (!["VERIFIED", "REJECTED"].includes(status)) {
        throw new ApiError(400, "Invalid status. Must be VERIFIED or REJECTED.");
    }

    const isVerified = status === "VERIFIED";

    const profile = await VetProfile.findOneAndUpdate(
        { user: vetUserId },
        { 
            $set: {
                verificationStatus: status,
                isVerified: isVerified
            }
        },
        { new: true }
    );

    if (!profile) {
        throw new ApiError(404, "VetProfile not found for this user.");
    }

    return res.status(200).json(new ApiResponse(200, profile, "Vet verification status updated."));
});

// --- 2. NEW FUNCTION ---
const rebuildKnowledgeBase = asyncHandler(async (req, res) => {
    console.log("Admin triggered: Knowledge base rebuild started...");

    // Run the build process in the background.
    // DO NOT await this, as it will cause the request to time out.
    knowledgeBaseService.buildKnowledgeBase()
        .then(() => {
            console.log("✅ BACKGROUND JOB: Knowledge base rebuild completed successfully.");
        })
        .catch((err) => {
            console.error("❌ BACKGROUND JOB: Knowledge base rebuild failed:", err);
        });

    // Respond immediately to the admin.
    return res.status(202).json(
        new ApiResponse(202, null, "Knowledge base rebuild initiated. This process runs in the background and may take several minutes.")
    );
});
// --- END ---


// --- 3. NEW EXPORT ---
export { 
    getPlatformStats, 
    getAllUsers, 
    toggleUserStatus, 
    deleteReview, 
    createUserByAdmin, 
    updateUserByAdmin,
    updateVetVerificationStatus,
    rebuildKnowledgeBase // <-- Add new export
};