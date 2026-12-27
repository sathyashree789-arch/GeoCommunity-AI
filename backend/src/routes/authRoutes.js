
import express from "express";

import {
  register,
  login,
  adminLogin,
  switchRole,
  getCurrentUser,
  getResidents,
  promoteResidentToAdmin
} from "../controllers/authController.js";

import {
  authenticate,
  adminOnly
} from "../middleware/authMiddleware.js";

const router = express.Router();

router.post("/register", register);
router.post("/login", login);
router.post("/admin/login", adminLogin);
router.post("/switch-role", authenticate, switchRole);
router.get("/me", authenticate, getCurrentUser);
router.get("/residents", authenticate, adminOnly, getResidents);
router.patch(
  "/residents/:id/promote",
  authenticate,
  adminOnly,
  promoteResidentToAdmin
);

export default router;
