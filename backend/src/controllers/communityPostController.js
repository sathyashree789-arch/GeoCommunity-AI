
import mongoose from "mongoose";
import CommunityPost from "../models/CommunityPost.js";

// GET: Display community posts
export const getCommunityPosts = async (req, res) => {
  try {
    const page = Math.max(1, Number(req.query.page) || 1);
    const limit = Math.min(30, Math.max(1, Number(req.query.limit) || 10));
    const skip = (page - 1) * limit;

    const filter = { isHidden: false };

    if (req.query.category && req.query.category !== "all") {
      filter.category = req.query.category;
    }

    if (req.query.search) {
      filter.content = {
        $regex: String(req.query.search).trim(),
        $options: "i"
      };
    }

    const [posts, total] = await Promise.all([
      CommunityPost.find(filter)
        .populate("author", "name")
        .sort({ isPinned: -1, createdAt: -1 })
        .skip(skip)
        .limit(limit)
        .lean(),

      CommunityPost.countDocuments(filter)
    ]);

    const formattedPosts = posts.map((post) => ({
      ...post,
      likeCount: post.likes.length,
      likedByMe: req.user?.id
        ? post.likes.some(
            (id) => id.toString() === req.user.id.toString()
          )
        : false
    }));

    return res.status(200).json({
      success: true,
      posts: formattedPosts,
      pagination: {
        page,
        limit,
        total,
        totalPages: Math.ceil(total / limit)
      }
    });
  } catch (error) {
    console.error("Get community posts error:", error);

    return res.status(500).json({
      success: false,
      message: "Unable to fetch community posts"
    });
  }
};

// POST: Create a community post
export const createCommunityPost = async (req, res) => {
  try {
    const { content, category, photos, location, postType } = req.body;

    if (!content || !content.trim()) {
      return res.status(400).json({
        success: false,
        message: "Post content is required"
      });
    }

    if (content.trim().length > 2000) {
      return res.status(400).json({
        success: false,
        message: "Post cannot exceed 2000 characters"
      });
    }

    const allowedCategories = [
      "general",
      "roads",
      "water",
      "electricity",
      "waste",
      "safety",
      "events",
      "public_services",
      "other"
    ];

    const selectedCategory = category || "general";

    if (!allowedCategories.includes(selectedCategory)) {
      return res.status(400).json({
        success: false,
        message: "Invalid post category"
      });
    }

    const uploadedPhotos = photos || [];

    if (!Array.isArray(uploadedPhotos) || uploadedPhotos.length > 4) {
      return res.status(400).json({
        success: false,
        message: "You can upload a maximum of 4 photos"
      });
    }

    const validPhotos = uploadedPhotos.every(
      (photo) =>
        photo &&
        typeof photo.url === "string" &&
        photo.url.startsWith("https://")
    );

    if (!validPhotos) {
      return res.status(400).json({
        success: false,
        message: "One or more photo URLs are invalid"
      });
    }

    // Only administrators can publish announcements.
    if (postType === "announcement" && req.user.role !== "admin") {
      return res.status(403).json({
        success: false,
        message: "Only administrators can publish announcements"
      });
    }

    const post = await CommunityPost.create({
      author: req.user.id,
      content: content.trim(),
      category: selectedCategory,
      postType: postType === "announcement" ? "announcement" : "community",
      photos: uploadedPhotos,
      location: typeof location === "string" ? location.trim() : "",
      isPinned: false
    });

    await post.populate("author", "name");

    return res.status(201).json({
      success: true,
      message: "Community post created successfully",
      post: {
        ...post.toObject(),
        likeCount: 0,
        likedByMe: false
      }
    });
  } catch (error) {
    console.error("Create community post error:", error);

    return res.status(500).json({
      success: false,
      message: "Unable to create community post"
    });
  }
};

// POST: Like or unlike a community post
export const toggleCommunityPostLike = async (req, res) => {
  try {
    const { postId } = req.params;

    if (!mongoose.Types.ObjectId.isValid(postId)) {
      return res.status(400).json({
        success: false,
        message: "Invalid post ID"
      });
    }

    const post = await CommunityPost.findOne({
      _id: postId,
      isHidden: false
    });

    if (!post) {
      return res.status(404).json({
        success: false,
        message: "Post not found"
      });
    }

    const userId = req.user.id;

    const alreadyLiked = post.likes.some(
      (id) => id.toString() === userId.toString()
    );

    if (alreadyLiked) {
      post.likes.pull(userId);
    } else {
      post.likes.addToSet(userId);
    }

    await post.save();

    return res.status(200).json({
      success: true,
      liked: !alreadyLiked,
      likeCount: post.likes.length,
      message: alreadyLiked ? "Like removed" : "Post liked"
    });
  } catch (error) {
    console.error("Toggle community post like error:", error);

    return res.status(500).json({
      success: false,
      message: "Unable to update post like"
    });
  }
};

// DELETE: Delete your own post (or any post as admin)
export const deleteCommunityPost = async (req, res) => {
  try {
    const { postId } = req.params;

    if (!mongoose.Types.ObjectId.isValid(postId)) {
      return res.status(400).json({
        success: false,
        message: "Invalid post ID"
      });
    }

    const post = await CommunityPost.findById(postId);

    if (!post) {
      return res.status(404).json({
        success: false,
        message: "Post not found"
      });
    }

    const isOwner = post.author.toString() === req.user.id.toString();
    const isAdmin = req.user.role === "admin";

    if (!isOwner && !isAdmin) {
      return res.status(403).json({
        success: false,
        message: "You can only delete your own posts"
      });
    }

    await post.deleteOne();

    return res.status(200).json({
      success: true,
      message: "Community post deleted successfully"
    });
  } catch (error) {
    console.error("Delete community post error:", error);

    return res.status(500).json({
      success: false,
      message: "Unable to delete community post"
    });
  }
};

// PATCH: Pin or unpin a post (admin only)
export const togglePinCommunityPost = async (req, res) => {
  try {
    const { postId } = req.params;

    if (!mongoose.Types.ObjectId.isValid(postId)) {
      return res.status(400).json({
        success: false,
        message: "Invalid post ID"
      });
    }

    const post = await CommunityPost.findById(postId);

    if (!post) {
      return res.status(404).json({
        success: false,
        message: "Post not found"
      });
    }

    post.isPinned = !post.isPinned;
    await post.save();

    return res.status(200).json({
      success: true,
      isPinned: post.isPinned,
      message: post.isPinned ? "Post pinned" : "Post unpinned"
    });
  } catch (error) {
    console.error("Pin community post error:", error);

    return res.status(500).json({
      success: false,
      message: "Unable to update pinned post"
    });
  }
};

// PATCH: Hide or restore a post (admin only)
export const toggleHideCommunityPost = async (req, res) => {
  try {
    const { postId } = req.params;

    if (!mongoose.Types.ObjectId.isValid(postId)) {
      return res.status(400).json({
        success: false,
        message: "Invalid post ID"
      });
    }

    const post = await CommunityPost.findById(postId);

    if (!post) {
      return res.status(404).json({
        success: false,
        message: "Post not found"
      });
    }

    post.isHidden = !post.isHidden;
    await post.save();

    return res.status(200).json({
      success: true,
      isHidden: post.isHidden,
      message: post.isHidden ? "Post hidden" : "Post restored"
    });
  } catch (error) {
    console.error("Hide community post error:", error);

    return res.status(500).json({
      success: false,
      message: "Unable to update post visibility"
    });
  }
};
