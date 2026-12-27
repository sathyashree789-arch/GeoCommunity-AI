import express from "express";
import {
  getAnalytics,
  getMyAnalytics,
} from "../controllers/analyticsController.js";
import { authenticate } from "../middleware/authMiddleware.js";

const router = express.Router();

// Community-wide analytics (visible to both users and administrators;
// administrators additionally receive platform adminSummary metrics).
router.get("/", authenticate, getAnalytics);

// Personal analytics scoped to the signed-in user's own reports.
router.get("/my", authenticate, getMyAnalytics);

export default router;
