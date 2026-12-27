import mongoose from "mongoose";
import Report from "../models/Report.js";
import User from "../models/User.js";
import ServiceProvider from "../models/ServiceProvider.js";
import Comment from "../models/Comment.js";

const ALL_STATUSES = [
  "reported",
  "under_verification",
  "verified",
  "in_progress",
  "resolved",
  "rejected",
];

const ALL_CATEGORIES = [
  "pothole",
  "road_damage",
  "streetlight",
  "waste",
  "drainage",
  "water",
  "footpath",
  "other",
];

async function buildReportAnalytics(baseMatch = {}) {
  // Start of the month, five months before the current month.
  const now = new Date();
  const startDate = new Date(
    Date.UTC(now.getUTCFullYear(), now.getUTCMonth() - 5, 1)
  );

  const hasMatch = Object.keys(baseMatch).length > 0;
  const matchStage = hasMatch ? [{ $match: baseMatch }] : [];

  const [
    totalReports,
    statusResults,
    categoryResults,
    monthlyResults,
  ] = await Promise.all([
    Report.countDocuments(baseMatch),

    Report.aggregate([
      ...matchStage,
      {
        $group: {
          _id: "$status",
          count: { $sum: 1 },
        },
      },
    ]),

    Report.aggregate([
      ...matchStage,
      {
        $group: {
          _id: "$category",
          count: { $sum: 1 },
        },
      },
      { $sort: { count: -1 } },
    ]),

    Report.aggregate([
      {
        $match: {
          ...baseMatch,
          createdAt: { $gte: startDate },
        },
      },
      {
        $group: {
          _id: {
            $dateToString: {
              format: "%Y-%m",
              date: "$createdAt",
            },
          },
          count: { $sum: 1 },
        },
      },
      { $sort: { _id: 1 } },
    ]),
  ]);

  // Include statuses with zero reports.
  const statusCounts = Object.fromEntries(
    ALL_STATUSES.map((status) => [status, 0])
  );

  statusResults.forEach((item) => {
    if (item._id && Object.prototype.hasOwnProperty.call(statusCounts, item._id)) {
      statusCounts[item._id] = item.count;
    }
  });

  // Include categories with zero reports.
  const categoryCounts = Object.fromEntries(
    ALL_CATEGORIES.map((category) => [category, 0])
  );

  categoryResults.forEach((item) => {
    if (item._id && Object.prototype.hasOwnProperty.call(categoryCounts, item._id)) {
      categoryCounts[item._id] = item.count;
    }
  });

  // Fill missing months with zero.
  const monthlyMap = new Map(
    monthlyResults.map((item) => [item._id, item.count])
  );

  const monthlyTrend = [];

  for (let i = 0; i < 6; i++) {
    const monthDate = new Date(
      Date.UTC(
        startDate.getUTCFullYear(),
        startDate.getUTCMonth() + i,
        1
      )
    );

    const key = monthDate.toISOString().slice(0, 7);

    monthlyTrend.push({
      month: key,
      label: monthDate.toLocaleString("en-IN", {
        month: "short",
        year: "numeric",
        timeZone: "UTC",
      }),
      count: monthlyMap.get(key) || 0,
    });
  }

  const resolvedReports = statusCounts.resolved;
  const ongoingReports = statusCounts.in_progress;
  const verifiedReports = statusCounts.verified;

  const resolutionRate =
    totalReports > 0
      ? Number(((resolvedReports / totalReports) * 100).toFixed(1))
      : 0;

  return {
    overview: {
      totalReports,
      resolvedReports,
      ongoingReports,
      verifiedReports,
      pendingReports:
        statusCounts.reported + statusCounts.under_verification,
      rejectedReports: statusCounts.rejected,
      resolutionRate,
    },

    statusDistribution: ALL_STATUSES.map((status) => ({
      status,
      count: statusCounts[status],
    })),

    categoryDistribution: ALL_CATEGORIES.map((category) => ({
      category,
      count: categoryCounts[category],
    })),

    monthlyTrend,
  };
}

// GET /api/analytics (accessible to both authenticated users and administrators)
export async function getAnalytics(req, res) {
  try {
    const isAdmin = req.user?.role === "admin";
    const analytics = await buildReportAnalytics();

    let adminSummary = null;

    if (isAdmin) {
      const [
        totalUsers,
        totalProviders,
        pendingProviders,
        totalComments,
      ] = await Promise.all([
        User.countDocuments(),
        ServiceProvider.countDocuments(),
        ServiceProvider.countDocuments({ isVerified: false }),
        Comment.countDocuments(),
      ]);

      adminSummary = {
        totalUsers,
        totalProviders,
        pendingProviders,
        verifiedProviders: Math.max(0, totalProviders - pendingProviders),
        totalComments,
      };
    }

    return res.status(200).json({
      success: true,
      scope: "community",
      role: req.user?.role || "resident",
      ...analytics,
      ...(adminSummary ? { adminSummary } : {}),
    });
  } catch (error) {
    console.error("Analytics error:", error);

    return res.status(500).json({
      success: false,
      message: "Unable to load analytics data.",
    });
  }
}

// GET /api/analytics/my (personal analytics for the logged-in user)
export async function getMyAnalytics(req, res) {
  try {
    const userId = req.user?.id;

    if (!userId || !mongoose.isValidObjectId(userId)) {
      return res.status(401).json({
        success: false,
        message: "Authentication required.",
      });
    }

    const analytics = await buildReportAnalytics({
      user: new mongoose.Types.ObjectId(userId),
    });

    return res.status(200).json({
      success: true,
      scope: "personal",
      role: req.user?.role || "resident",
      ...analytics,
    });
  } catch (error) {
    console.error("Personal analytics error:", error);

    return res.status(500).json({
      success: false,
      message: "Unable to load your analytics data.",
    });
  }
}
