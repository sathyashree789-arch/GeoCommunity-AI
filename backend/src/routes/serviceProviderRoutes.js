
import express from "express";

import {
  applyAsServiceProvider,
  getMyProviderApplication,
  getPendingProviders,
  reviewProviderApplication,
  getVerifiedProviders,
  deleteServiceProvider
} from "../controllers/serviceProviderController.js";

import {
  authenticate,
  adminOnly
} from "../middleware/authMiddleware.js";

const router = express.Router();

// Public: view approved providers
router.get("/", getVerifiedProviders);

// Resident: submit application
router.post(
  "/apply",
  authenticate,
  applyAsServiceProvider
);

// Resident/provider: view own application
router.get(
  "/my-application",
  authenticate,
  getMyProviderApplication
);

// Admin: view pending applications
router.get(
  "/pending",
  authenticate,
  adminOnly,
  getPendingProviders
);

// Admin: approve or reject
router.patch(
  "/:id/review",
  authenticate,
  adminOnly,
  reviewProviderApplication
);

// Admin: permanently remove a provider listing.
router.delete(
  "/:id",
  authenticate,
  adminOnly,
  deleteServiceProvider
);

export default router;
