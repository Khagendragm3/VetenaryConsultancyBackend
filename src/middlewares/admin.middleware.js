import ApiError  from "../utils/ApiError.js";
import  asyncHandler from "../utils/asyncHandler.js";

export const adminOnly = asyncHandler(async (req, res, next) => {
    if (req.user?.role !== "ADMIN") {
        throw new ApiError(403, "Forbidden: This resource is accessible only by administrators.");
    }
    next();
});