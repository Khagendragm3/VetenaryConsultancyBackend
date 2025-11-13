import { Router } from "express";
import { initiateEsewaPayment, verifyEsewaPayment } from "../controllers/payment.controller.js";
import { authMiddleware } from "../middlewares/auth.middleware.js";

const router = Router();
router.use(authMiddleware);

router.route("/esewa/initiate").post(initiateEsewaPayment);
router.route("/esewa/verify").post(verifyEsewaPayment); // Changed to POST

export default router;