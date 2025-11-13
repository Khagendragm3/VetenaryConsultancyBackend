import { Router } from "express";
import { 
    bookAppointment, 
    getMyAppointments, 
    updateAppointmentStatus,
    getPetHistory // 1. Import the new controller
} from "../controllers/appointment.controller.js";
import { authMiddleware } from "../middlewares/auth.middleware.js";

const router = Router();
router.use(authMiddleware);

router.route("/book").post(bookAppointment);
router.route("/my-appointments").get(getMyAppointments);
router.route("/:appointmentId/status").patch(updateAppointmentStatus);

// 2. Add the new route for fetching pet history
router.route("/history/:petId").get(getPetHistory);


export default router;