import { Router } from "express";
import { createOrUpdateVetProfile, getAllVets, getVetProfileByUserId } from "../controllers/vet.controller.js";
import { authMiddleware } from "../middlewares/auth.middleware.js";

const router = Router();

// Public route to see all vets
router.route("/").get(getAllVets);

// Protected route for a vet to manage their profile
router.route("/profile").post(authMiddleware, createOrUpdateVetProfile);
router.route("/profile/:userId").get(authMiddleware, getVetProfileByUserId);


export default router;