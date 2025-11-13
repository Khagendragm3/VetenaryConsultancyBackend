import { imagekit } from "../config/imagekit.config.js";
import multer from "multer";
import asyncHandler from "../utils/asyncHandler.js";
import ApiError from "../utils/ApiError.js";

const storage = multer.memoryStorage();
const multerUpload = multer({
    storage: storage,
    limits: { fileSize: 5 * 1024 * 1024 } // 5 MB file size limit
});

/**
 * A reusable middleware factory for uploading a single file to ImageKit.
 * @param {string} fieldName The name of the form field containing the file (e.g., 'avatar').
 * @returns An array of middleware functions for use in Express routes.
 */
export const uploadOnImageKit = (fieldName) => {
    return [
        multerUpload.single(fieldName),
        asyncHandler(async (req, res, next) => {
            if (!req.file) return next();
            try {
                const result = await imagekit.upload({
                    file: req.file.buffer,
                    fileName: req.file.originalname,
                    folder: "/vet_consultancy/",
                });

                req.uploadedFile = {
                    url: result.url,
                    fileId: result.fileId,
                    fileName: result.name,
                    fileType: result.fileType,
                };
                next();
            } catch (error) {
                console.error("ImageKit Upload Error:", error);
                throw new ApiError(500, "Failed to upload file to cloud storage.");
            }
        })
    ];
};