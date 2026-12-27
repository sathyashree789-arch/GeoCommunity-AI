
import mongoose from "mongoose";
import Report from "../models/Report.js";
import Comment from "../models/Comment.js";

const publicStatuses = [
  "verified",
  "in_progress",
  "resolved"
];

const allowedCategories = [
  "pothole",
  "road_damage",
  "streetlight",
  "waste",
  "drainage",
  "water",
  "footpath",
  "other"
];

// ==========================================
// HELPER FUNCTIONS
// ==========================================

function getUserId(req) {
  return (
    req.user?.id ||
    req.user?.userId ||
    req.user?._id
  );
}

function validId(id) {
  return mongoose.isValidObjectId(id);
}

function escapeRegex(value) {
  return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

function isPublicReportStatus(status) {
  return publicStatuses.includes(status);
}

// ==========================================
// 1. GET COMMUNITY FEED
// ==========================================

export async function getCommunityFeed(req, res) {
  try {
    const page = Math.max(
      1,
      Number(req.query.page) || 1
    );

    const limit = Math.min(
      30,
      Math.max(1, Number(req.query.limit) || 10)
    );

    const filter = {
      status: { $in: publicStatuses }
    };

    // Category filter
    if (
      req.query.category &&
      req.query.category !== "all"
    ) {
      if (!allowedCategories.includes(req.query.category)) {
        return res.status(400).json({
          success: false,
          message: "Invalid category"
        });
      }

      filter.category = req.query.category;
    }

    // Status filter
    if (
      req.query.status &&
      req.query.status !== "all"
    ) {
      if (!isPublicReportStatus(req.query.status)) {
        return res.status(400).json({
          success: false,
          message: "Invalid status"
        });
      }

      filter.status = req.query.status;
    }

    // Search filter
    if (
      typeof req.query.search === "string" &&
      req.query.search.trim()
    ) {
      const search = escapeRegex(
        req.query.search.trim()
      );

      filter.$or = [
        {
          title: {
            $regex: search,
            $options: "i"
          }
        },
        {
          description: {
            $regex: search,
            $options: "i"
          }
        }
      ];
    }

    const [reports, total] = await Promise.all([
      Report.find(filter)
        .select(
          "title description category imageUrl status createdAt likes reportedBy location severity resolutionNote resolvedAt"
        )
        .populate("reportedBy", "name")
        .sort({ createdAt: -1 })
        .skip((page - 1) * limit)
        .limit(limit)
        .lean(),

      Report.countDocuments(filter)
    ]);

    // Get comment counts for all reports
    const reportIds = reports.map(
      report => report._id
    );

    const commentCounts = reportIds.length
      ? await Comment.aggregate([
          {
            $match: {
              report: { $in: reportIds }
            }
          },
          {
            $group: {
              _id: "$report",
              count: { $sum: 1 }
            }
          }
        ])
      : [];

    const commentCountMap = new Map(
      commentCounts.map(item => [
        item._id.toString(),
        item.count
      ])
    );

    const userId = getUserId(req);

    // Format reports for frontend
    const formattedReports = reports.map(report => {
      const likes = report.likes || [];

      return {
        ...report,

        // Frontend uses report.user
        user: report.reportedBy || null,

        likeCount: likes.length,

        commentCount:
          commentCountMap.get(
            report._id.toString()
          ) || 0,

        likedByMe: userId
          ? likes.some(
              id =>
                id.toString() ===
                userId.toString()
            )
          : false,

        // Do not expose complete likes array
        likes: undefined,
        reportedBy: undefined
      };
    });

    return res.status(200).json({
      success: true,
      reports: formattedReports,
      pagination: {
        page,
        limit,
        total,
        totalPages: Math.ceil(total / limit),
        hasMore: page * limit < total
      }
    });

  } catch (error) {
    console.error(
      "Community feed error:",
      error
    );

    return res.status(500).json({
      success: false,
      message: "Unable to load community feed",
      error:
        process.env.NODE_ENV === "development"
          ? error.message
          : undefined
    });
  }
}

// ==========================================
// 2. LIKE / UNLIKE A REPORT
// ==========================================

export async function toggleLike(req, res) {
  try {
    const { reportId } = req.params;
    const userId = getUserId(req);

    if (!userId || !validId(userId)) {
      return res.status(401).json({
        success: false,
        message: "Authentication required"
      });
    }

    if (!validId(reportId)) {
      return res.status(400).json({
        success: false,
        message: "Invalid report ID"
      });
    }

    const report = await Report.findOne({
      _id: reportId,
      status: { $in: publicStatuses }
    }).select("likes");

    if (!report) {
      return res.status(404).json({
        success: false,
        message: "Community report not found"
      });
    }

    const alreadyLiked = (report.likes || []).some(
      id => id.toString() === userId.toString()
    );

    let updatedReport;

    if (alreadyLiked) {
      updatedReport = await Report.findByIdAndUpdate(
        reportId,
        {
          $pull: {
            likes: userId
          }
        },
        {
          new: true
        }
      ).select("likes");
    } else {
      updatedReport = await Report.findByIdAndUpdate(
        reportId,
        {
          $addToSet: {
            likes: userId
          }
        },
        {
          new: true
        }
      ).select("likes");
    }

    if (!updatedReport) {
      return res.status(404).json({
        success: false,
        message: "Report not found"
      });
    }

    const likes = updatedReport.likes || [];

    return res.status(200).json({
      success: true,
      likedByMe: likes.some(
        id => id.toString() === userId.toString()
      ),
      likeCount: likes.length,
      message: alreadyLiked
        ? "Report unliked successfully"
        : "Report liked successfully"
    });

  } catch (error) {
    console.error("Toggle report like error:", error);

    return res.status(500).json({
      success: false,
      message: "Unable to update report like"
    });
  }
}

// ==========================================
// 3. GET COMMENTS FOR A REPORT
// ==========================================

export async function getComments(req, res) {
  try {
    const { reportId } = req.params;

    if (!validId(reportId)) {
      return res.status(400).json({
        success: false,
        message: "Invalid report ID"
      });
    }

    const report = await Report.findOne({
      _id: reportId,
      status: { $in: publicStatuses }
    }).select("_id");

    if (!report) {
      return res.status(404).json({
        success: false,
        message: "Community report not found"
      });
    }

    const comments = await Comment.find({
      report: reportId
    })
      .populate("user", "name")
      .sort({ createdAt: 1 })
      .lean();

    return res.status(200).json({
      success: true,
      count: comments.length,
      comments
    });

  } catch (error) {
    console.error("Get comments error:", error);

    return res.status(500).json({
      success: false,
      message: "Unable to load comments"
    });
  }
}

// ==========================================
// 4. ADD COMMENT TO A REPORT
// ==========================================

export async function addComment(req, res) {
  try {
    const { reportId } = req.params;
    const userId = getUserId(req);

    const { text } = req.body;

    if (!userId || !validId(userId)) {
      return res.status(401).json({
        success: false,
        message: "Authentication required"
      });
    }

    if (!validId(reportId)) {
      return res.status(400).json({
        success: false,
        message: "Invalid report ID"
      });
    }

    if (
      typeof text !== "string" ||
      !text.trim()
    ) {
      return res.status(400).json({
        success: false,
        message: "Comment cannot be empty"
      });
    }

    if (text.trim().length > 500) {
      return res.status(400).json({
        success: false,
        message: "Comment cannot exceed 500 characters"
      });
    }

    const report = await Report.findOne({
      _id: reportId,
      status: { $in: publicStatuses }
    }).select("_id");

    if (!report) {
      return res.status(404).json({
        success: false,
        message: "Community report not found"
      });
    }

    const comment = await Comment.create({
      report: reportId,
      user: userId,
      text: text.trim()
    });

    const populatedComment = await Comment.findById(
      comment._id
    )
      .populate("user", "name")
      .lean();

    const commentCount = await Comment.countDocuments({
      report: reportId
    });

    return res.status(201).json({
      success: true,
      message: "Comment added successfully",
      comment: populatedComment,
      commentCount
    });

  } catch (error) {
    console.error("Add comment error:", error);

    return res.status(500).json({
      success: false,
      message: "Unable to add comment"
    });
  }
}

// ==========================================
// 5. DELETE YOUR OWN COMMENT
// ==========================================

export async function deleteComment(req, res) {
  try {
    const { reportId, commentId } = req.params;
    const userId = getUserId(req);

    if (!userId || !validId(userId)) {
      return res.status(401).json({
        success: false,
        message: "Authentication required"
      });
    }

    if (
      !validId(reportId) ||
      !validId(commentId)
    ) {
      return res.status(400).json({
        success: false,
        message: "Invalid report or comment ID"
      });
    }

    const comment = await Comment.findOneAndDelete({
      _id: commentId,
      report: reportId,
      user: userId
    });

    if (!comment) {
      return res.status(404).json({
        success: false,
        message: "Comment not found or you cannot delete it"
      });
    }

    const commentCount = await Comment.countDocuments({
      report: reportId
    });

    return res.status(200).json({
      success: true,
      message: "Comment deleted successfully",
      commentCount
    });

  } catch (error) {
    console.error("Delete comment error:", error);

    return res.status(500).json({
      success: false,
      message: "Unable to delete comment"
    });
  }
}

