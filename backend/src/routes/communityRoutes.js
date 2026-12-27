

import express from "express";

import {
  getCommunityFeed,
  toggleLike,
  getComments,
  addComment,
  deleteComment
} from "../controllers/communityController.js";

import {
  authenticate,
  optionalAuthenticate
} from "../middleware/authMiddleware.js";

const router = express.Router();

// Community feed (uses optional auth so likedByMe works when signed in)
router.get("/", optionalAuthenticate, getCommunityFeed);

// Like / unlike
router.post("/:reportId/like", authenticate, toggleLike);

// View comments
router.get("/:reportId/comments", getComments);

// Add comment
router.post("/:reportId/comments", authenticate, addComment);

// Delete own comment
router.delete("/:reportId/comments/:commentId", authenticate, deleteComment);

export default router;

