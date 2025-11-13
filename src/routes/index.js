import { Router } from "express";
import authRouter from './auth.routes.js';
import userRouter from './user.routes.js';
import petRouter from './pet.routes.js';
import vetRouter from './vet.routes.js';
import appointmentRouter from './appointment.routes.js';
import searchRouter from './search.routes.js';
import recordRouter from './record.routes.js';
import paymentRouter from './payment.routes.js'
import reviewRouter from './review.routes.js'
import chatRouter from './chat.routes.js';
import adminRouter from './admin.routes.js'
import uploadRouter from './upload.routes.js'

const router = Router();

router.use("/auth", authRouter);
router.use("/users", userRouter);
router.use("/pets", petRouter);
router.use("/vets", vetRouter);
router.use("/appointments", appointmentRouter);
router.use("/reviews", reviewRouter);
router.use("/search", searchRouter);
router.use("/records", recordRouter);
router.use("/payments",paymentRouter);
router.use("/chats", chatRouter);
router.use("/admin", adminRouter);
router.use("/uploads", uploadRouter);

export default router;