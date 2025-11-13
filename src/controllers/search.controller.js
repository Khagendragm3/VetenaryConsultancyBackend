import asyncHandler from "../utils/asyncHandler.js";
import ApiResponse from "../utils/ApiResponse.js";
import { recommendationService } from "../services/recommendation.service.js";

const findSpecialistVets = asyncHandler(async (req, res) => {
    const { query } = req.body;
    // --- 1. GET THE USER ID ---
    // We get the userId from the auth middleware
    const userId = req.user?._id; 

    if (!query) {
        return res.status(400).json(new ApiResponse(400, null, "Query is required"));
    }

    // --- 2. PASS THE USER ID TO THE SERVICE ---
    // Pass the userId to the recommendation engine for personalization
    const recommendedVets = await recommendationService.recommendVets(query, userId);

    return res.status(200).json(
        new ApiResponse(200, { 
            specialistType: "Top Matches", 
            recommendedVets 
        }, "Vets ranked by relevance successfully.")
    );
});

const searchSimilarCases = asyncHandler(async (req, res) => {
    const { query } = req.body;

    if (!query) {
        return res.status(400).json(new ApiResponse(400, null, "Query is required"));
    }

    // This function doesn't need personalization, so it's unchanged
    const rankedCases = await recommendationService.findSimilarCases(query);

    return res.status(200).json(
        new ApiResponse(200, rankedCases, "Similar cases ranked successfully.")
    );
});

export { findSpecialistVets, searchSimilarCases };