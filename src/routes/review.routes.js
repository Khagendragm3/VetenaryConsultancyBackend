import { Router } from "express";
import { createReview, getReviewsForVet } from "../controllers/review.controller.js";
import { authMiddleware } from "../middlewares/auth.middleware.js";

const router = Router();

// Public route to get reviews for a vet
router.route("/vet/:vetId").get(getReviewsForVet);

// Protected route to create a review
router.route("/").post(authMiddleware, createReview);

export default router;