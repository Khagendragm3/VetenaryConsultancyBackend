import asyncHandler from "../utils/asyncHandler.js";
import ApiError from "../utils/ApiError.js";
import { Review } from "../models/review.model.js";
import { Appointment } from "../models/appointment.model.js";
import { VetProfile } from "../models/vetProfile.model.js";
import { sentimentService } from "../services/sentiment.service.js"; 
import ApiResponse from "../utils/ApiResponse.js";

const createReview = asyncHandler(async (req, res) => {
    const { appointmentId, rating, comment } = req.body;
    const petOwnerId = req.user._id;

    const appointment = await Appointment.findById(appointmentId);
    
    if (!appointment) {
        throw new ApiError(404, "Appointment not found.");
    }
    if (appointment.petOwner.toString() !== petOwnerId.toString()) {
        throw new ApiError(403, "You can only review your own appointments.");
    }
    if (appointment.effectiveStatus !== 'COMPLETED') {
        throw new ApiError(400, "You can only review completed appointments.");
    }
    if (appointment.reviewSubmitted) {
        throw new ApiError(400, "A review has already been submitted for this appointment.");
    }

    const { score, sentiment } = sentimentService.analyzeTextSentiment(comment || "");

    const review = await Review.create({
        vet: appointment.vet,
        petOwner: petOwnerId,
        appointment: appointmentId,
        rating,
        comment,
        sentiment,
        sentimentScore: score,
    });

    appointment.reviewSubmitted = true;
    await appointment.save();

    const vetReviews = await Review.find({ vet: appointment.vet });
    const totalRating = vetReviews.reduce((acc, item) => acc + item.rating, 0);
    const averageRating = totalRating / vetReviews.length;

    await VetProfile.findOneAndUpdate(
        { user: appointment.vet },
        {
          $set: {
            "rating.average": averageRating.toFixed(2),
            "rating.count": vetReviews.length,
          },
        },
        { new: true }
    );

    return res.status(201).json(new ApiResponse(201, review, "Review submitted and vet rating updated."));
});

const getReviewsForVet = asyncHandler(async (req, res) => {
    const { vetId } = req.params;
    const reviews = await Review.find({ vet: vetId }).populate("petOwner", "fullName avatar");
    return res.status(200).json(new ApiResponse(200, reviews, "Reviews fetched successfully."));
});

export { createReview, getReviewsForVet };