import asyncHandler from "../utils/asyncHandler.js";
import ApiResponse from "../utils/ApiResponse.js";
import { User } from "../models/user.model.js";
import ApiError from "../utils/ApiError.js";
import { deleteFromImageKit } from "../services/cloud.service.js"; 

const getCurrentUser = asyncHandler(async (req, res) => {
    return res
        .status(200)
        .json(new ApiResponse(200, req.user, "User fetched successfully"));
});

const updateAccountDetails = asyncHandler(async (req, res) => {
    const { fullName, phone, address } = req.body;
    
    if (!fullName) {
        throw new ApiError(400, "Full name is required.");
    }

    const user = await User.findByIdAndUpdate(
        req.user._id,
        { $set: { fullName, phone, address } },
        { new: true }
    ).select("-password -refreshToken");

    return res
        .status(200)
        .json(new ApiResponse(200, user, "Account details updated successfully"));
});

const updateUserAvatar = asyncHandler(async (req, res) => {
    // --- 2. The file has already been uploaded by your middleware ---
    if (!req.uploadedFile) {
        throw new ApiError(400, "Avatar file is missing or failed to upload.");
    }

    // 3. Use the deletion service to remove the old avatar
    const oldAvatarPublicId = req.user.avatar?.public_id;
    if (oldAvatarPublicId) {
        await deleteFromImageKit(oldAvatarPublicId);
    }

    // 4. Get the new avatar details from the request object
    const { url, fileId } = req.uploadedFile;
    const user = await User.findByIdAndUpdate(
        req.user._id,
        { 
            $set: { 
                avatar: { 
                    url: url, 
                    public_id: fileId // Ensure your model uses 'public_id'
                } 
            } 
        },
        { new: true }
    ).select("-password -refreshToken");

    if (!user) {
        throw new ApiError(500, "Failed to update user avatar in the database.");
    }

    return res
        .status(200)
        .json(new ApiResponse(200, user, "Avatar image updated successfully"));
});

const changeCurrentPassword = asyncHandler(async (req, res) => {
    const { oldPassword, newPassword } = req.body;
    const user = await User.findById(req.user._id);

    const isPasswordCorrect = await user.isPasswordCorrect(oldPassword);
    if (!isPasswordCorrect) {
        throw new ApiError(401, "Invalid old password");
    }

    user.password = newPassword;
    await user.save({ validateBeforeSave: true });

    return res
        .status(200)
        .json(new ApiResponse(200, {}, "Password changed successfully"));
});

export { 
    getCurrentUser, 
    updateAccountDetails, 
    updateUserAvatar, 
    changeCurrentPassword 
};