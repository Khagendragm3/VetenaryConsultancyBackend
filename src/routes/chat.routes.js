import { Router } from "express";
import { getChatMessages } from "../controllers/chat.controller.js";
import { authMiddleware } from "../middlewares/auth.middleware.js";

const router = Router();
router.use(authMiddleware);

router.route("/:appointmentId/messages").get(getChatMessages);

export default router;