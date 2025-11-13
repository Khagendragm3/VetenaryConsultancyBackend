import { Router } from "express";
import { loginUser, logoutUser, registerUser, googleLogin } from "../controllers/auth.controller.js";
import { authMiddleware } from "../middlewares/auth.middleware.js";

const router = Router();

router.route("/register").post(registerUser);
router.route("/login").post(loginUser);

// Secured routes
router.route("/logout").post(authMiddleware, logoutUser);
router.route("/google").post(googleLogin);

export default router;