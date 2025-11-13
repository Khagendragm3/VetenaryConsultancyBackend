import { Router } from "express";
import { findSpecialistVets, searchSimilarCases } from "../controllers/search.controller.js";
import { authMiddleware } from "../middlewares/auth.middleware.js";

const router = Router();
router.use(authMiddleware);

router.route("/vets").post(findSpecialistVets);
router.route("/cases").post(searchSimilarCases);

export default router;