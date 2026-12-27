
import express from "express";

import {
  getNearbyServices,
  createServiceProvider,
  getPendingServices,
  verifyServiceProvider,
  rejectServiceProvider,
  getMyServiceApplication
} from "../controllers/serviceController.js";

import {
  authenticate,
  adminOnly
} from "../middleware/authMiddleware.js";

const router = express.Router();

// Public: find approved nearby providers.
router.get("/nearby", getNearbyServices);

// Authenticated user: register as a provider and view application status.
router.post("/", authenticate, createServiceProvider);
router.get("/my-application", authenticate, getMyServiceApplication);

// Admin-only: review and verify or reject registrations.
router.get("/pending", authenticate, adminOnly, getPendingServices);
router.patch("/:id/verify", authenticate, adminOnly, verifyServiceProvider);
router.patch("/:id/reject", authenticate, adminOnly, rejectServiceProvider);

export default router;


