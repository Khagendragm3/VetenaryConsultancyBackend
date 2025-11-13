import ApiError from "../utils/ApiError.js";

export const errorMiddleware = (err, req, res, next) => {
    // If the error is not an instance of our custom ApiError, create one
    if (!(err instanceof ApiError)) {
        // Log the original error for debugging purposes if it's unexpected
        console.error(err);
        err = new ApiError(500, "Internal Server Error");
    }

    return res.status(err.statusCode).json({
        success: err.success,
        message: err.message,
        errors: err.errors,
    });
};