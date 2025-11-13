import { Router } from 'express';
import { authMiddleware } from '../middlewares/auth.middleware.js';
import { uploadOnImageKit } from '../middlewares/upload.middleware.js'; // --- UPDATED: Import the new factory function ---
import ApiError from '../utils/ApiError.js';
import ApiResponse from '../utils/ApiResponse.js';
import asyncHandler  from '../utils/asyncHandler.js';

const router = Router();

// Secure this route so only logged-in users can upload files
router.use(authMiddleware);

// This endpoint is used for general file uploads, like in the real-time chat
router.post(
    '/file', 
    // --- UPDATED: Use the factory and specify the expected field name is "file" ---
    uploadOnImageKit('file'), 
    asyncHandler(async (req, res) => {
        if (!req.uploadedFile) {
            throw new ApiError(400, "File is required but was not uploaded successfully.");
        }
        return res.status(200).json(new ApiResponse(200, req.uploadedFile, "File uploaded successfully."));
    })
);

export default router;