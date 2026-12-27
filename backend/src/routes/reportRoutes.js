
import express from "express";

import {
  getReports,
  getMyReports,
  createReport,
  updateReportStatus,
  getNearbyReports
} from "../controllers/reportController.js";

import {
  authenticate,
  adminOnly
} from "../middleware/authMiddleware.js";

const router = express.Router();

router.get("/nearby", getNearbyReports);

router.get("/my", authenticate, getMyReports);

router.get("/", authenticate, adminOnly, getReports);

router.post("/", authenticate, createReport);

router.patch(
  "/:id/status",
  authenticate,
  adminOnly,
  updateReportStatus
);

export default router;

