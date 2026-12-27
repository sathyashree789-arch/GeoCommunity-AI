
import express from "express";

import {
  getFinanceDashboard,
  getTransactions,
  createTransaction,
  approveTransaction,
  rejectTransaction,
} from "../controllers/maintenanceController.js";

import {
  authenticate,
  adminOnly,
} from "../middleware/authMiddleware.js";

const router = express.Router();

// All finance information requires login.
router.use(authenticate);

// Residents and admins can view approved financial information.
router.get("/dashboard", getFinanceDashboard);
router.get("/transactions", getTransactions);

// Only administrators can manage financial records.
router.post(
  "/transactions",
  adminOnly,
  createTransaction
);

router.patch(
  "/transactions/:id/approve",
  adminOnly,
  approveTransaction
);

router.patch(
  "/transactions/:id/reject",
  adminOnly,
  rejectTransaction
);

export default router;
