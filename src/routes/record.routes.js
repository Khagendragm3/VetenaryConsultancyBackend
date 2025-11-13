import { Router } from "express";
import { authMiddleware } from "../middlewares/auth.middleware.js";
import { createMedicalRecord, findSimilarMedicalRecords, getRecordsForPet } from "../controllers/record.controller.js";

const router = Router();
router.use(authMiddleware); // Secure all record routes

router.route("/").post(createMedicalRecord);
router.route("/:recordId/similar").get(findSimilarMedicalRecords);
router.route("/pet/:petId").get(getRecordsForPet);

export default router;