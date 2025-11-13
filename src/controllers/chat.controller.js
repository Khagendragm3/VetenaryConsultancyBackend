import asyncHandler from "../utils/asyncHandler.js";
import { Message } from "../models/message.model.js";
import { Appointment } from "../models/appointment.model.js";
import ApiError from "../utils/ApiError.js";
import ApiResponse from "../utils/ApiResponse.js";

const getChatMessages = asyncHandler(async (req, res) => {
    const { appointmentId } = req.params;
    const { page = 1, limit = 20 } = req.query; // Default to page 1, limit 20

    // 1. Verify that the user has access to this chat
    const appointment = await Appointment.findById(appointmentId);
    if (!appointment) {
        throw new ApiError(404, "Appointment not found.");
    }

    const isUserAuthorized =
        appointment.petOwner.toString() === req.user._id.toString() ||
        appointment.vet.toString() === req.user._id.toString() ||
        req.user.role === 'ADMIN';

    if (!isUserAuthorized) {
        throw new ApiError(403, "You do not have permission to view this chat.");
    }

    // 2. Fetch paginated messages for the appointment
    const messages = await Message.find({ appointment: appointmentId })
        .sort({ createdAt: -1 }) // Get newest first to correctly apply skip/limit
        .skip((page - 1) * limit)
        .limit(limit)
        .populate("sender", "fullName avatar")
        .lean(); // Use .lean() for better performance
    
    // Reverse the array so the client receives them in chronological order (oldest to newest for the page)
    messages.reverse();

    return res.status(200).json(new ApiResponse(200, messages, "Chat history fetched successfully."));
});

export { getChatMessages };