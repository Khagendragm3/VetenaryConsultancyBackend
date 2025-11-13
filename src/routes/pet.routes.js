import { Router } from "express";
import { createPetProfile, getMyPets, getPetById, deletePet, updatePet, updatePetAvatar } from "../controllers/pet.controller.js";
import { authMiddleware } from "../middlewares/auth.middleware.js";
import { uploadOnImageKit } from "../middlewares/upload.middleware.js"; // Import the new factory function

const router = Router();
router.use(authMiddleware); // This secures ALL routes in this file

router.route("/").post(createPetProfile).get(getMyPets);
router.route("/:petId").get(getPetById).patch(updatePet).delete(deletePet);

// --- UPDATED PET AVATAR ROUTE ---
// We use the same factory function, telling it to also expect the "avatar" field
// The redundant `authMiddleware` is removed because router.use() already covers it.
router.route("/:petId/avatar").patch(uploadOnImageKit("avatar"), updatePetAvatar);

export default router;