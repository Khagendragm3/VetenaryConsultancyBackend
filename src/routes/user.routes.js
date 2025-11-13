import { Router } from "express";
import { 
    getCurrentUser, 
    updateAccountDetails, 
    updateUserAvatar, 
    changeCurrentPassword 
} from "../controllers/user.controller.js";
import { authMiddleware } from "../middlewares/auth.middleware.js";
// --- 1. Import your middleware factory ---
import { uploadOnImageKit } from "../middlewares/upload.middleware.js";

const router = Router();

// All routes below this line will be protected
router.use(authMiddleware);

router.route("/me").get(getCurrentUser);
router.route("/update-account").patch(updateAccountDetails);
router.route("/change-password").post(changeCurrentPassword);

// --- 2. Use the middleware factory correctly for the avatar route ---
// This tells the route to use multer and then the ImageKit upload logic
// for the form field named "avatar".
router.route("/update-avatar").patch(uploadOnImageKit("avatar"), updateUserAvatar);

export default router;