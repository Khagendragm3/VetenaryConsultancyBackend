import { Router } from "express";
import { 
    getAllUsers, 
    getPlatformStats, 
    toggleUserStatus, 
    deleteReview, 
    createUserByAdmin, 
    updateUserByAdmin,
    updateVetVerificationStatus,
    rebuildKnowledgeBase // <-- 1. IMPORT NEW CONTROLLER
} from "../controllers/admin.controller.js";
import { authMiddleware } from "../middlewares/auth.middleware.js";
import { adminOnly } from "../middlewares/admin.middleware.js";

const router = Router();


router.use(authMiddleware);
router.use(adminOnly); // Ensure all routes here are admin-only

// Platform Stats
router.route("/stats").get(getPlatformStats);

// User Management
router.route("/users").get(getAllUsers);
router.route("/users").post(createUserByAdmin);
router.route("/users/:userId").patch(updateUserByAdmin);
router.route("/users/:userId/toggle-status").patch(toggleUserStatus);

// Vet Management
router.route("/vets/:vetUserId/status").patch(updateVetVerificationStatus);

// Other Management
router.route("/reviews/:reviewId").delete(deleteReview);

// --- 2. NEW ROUTE FOR KNOWLEDGE BASE ---
router.route("/knowledge-base/rebuild").post(rebuildKnowledgeBase);
// --- END ---

export default router;