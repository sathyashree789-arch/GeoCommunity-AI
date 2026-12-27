

import express from "express";

import {
  getCommunityPosts,
  createCommunityPost,
  toggleCommunityPostLike,
  deleteCommunityPost,
  togglePinCommunityPost,
  toggleHideCommunityPost
} from "../controllers/communityPostController.js";

import {
  authenticate,
  optionalAuthenticate,
  adminOnly
} from "../middleware/authMiddleware.js";

const router = express.Router();
console.log("COMMUNITY POST ROUTER LOADED");

router.get("/__test", (req, res) => {
  res.status(200).json({
    success: true,
    message: "Community post router is working"
  });
});

console.log("Community post routes loaded");
// Get all community posts
router.get("/", optionalAuthenticate, getCommunityPosts);

// Create a community post
router.post("/", authenticate, createCommunityPost);

// Like or unlike a post
router.post("/:postId/like", authenticate, toggleCommunityPostLike);

// Delete a post
router.delete("/:postId", authenticate, deleteCommunityPost);

// Admin: pin or unpin a post
router.patch("/:postId/pin", authenticate, adminOnly, togglePinCommunityPost);

// Admin: hide or unhide a post
router.patch("/:postId/hide", authenticate, adminOnly, toggleHideCommunityPost);

export default router;


