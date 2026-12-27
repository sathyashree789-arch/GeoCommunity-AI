
import mongoose from "mongoose";
import Report from "../models/Report.js";

const categories = [
  "pothole",
  "road_damage",
  "streetlight",
  "waste",
  "drainage",
  "water",
  "footpath",
  "other"
];

const statuses = [
  "reported",
  "under_verification",
  "verified",
  "in_progress",
  "resolved",
  "rejected"
];

const categoryTitles = {
  pothole: "Pothole",
  road_damage: "Road Damage",
  streetlight: "Streetlight",
  waste: "Waste Management",
  drainage: "Drainage",
  water: "Water Supply",
  footpath: "Footpath",
  other: "Other Issue"
};

// ADMIN: Get all reports
export async function getReports(req, res) {
  try {
    const reports = await Report.find()
      .populate("reportedBy", "name email")
      .sort({ createdAt: -1 })
      .lean();

    res.status(200).json({
      success: true,
      count: reports.length,
      reports
    });
  } catch (error) {
    console.error("Get reports error:", error);
    res.status(500).json({
      success: false,
      message: "Unable to fetch reports"
    });
  }
}

// RESIDENT: Get only logged-in user's reports
export async function getMyReports(req, res) {
  try {
    const userId = req.user?.id || req.user?._id;

    if (!userId) {
      return res.status(401).json({
        success: false,
        message: "Authentication required"
      });
    }

    const reports = await Report.find({
      reportedBy: userId
    })
      .sort({ createdAt: -1 })
      .lean();

    res.status(200).json({
      success: true,
      reports
    });
  } catch (error) {
    console.error("Get my reports error:", error);
    res.status(500).json({
      success: false,
      message: "Failed to fetch your reports"
    });
  }
}

// RESIDENT: Create a report
export async function createReport(req, res) {
  try {
    const {
      category,
      description,
      latitude,
      longitude,
      horizontalAccuracy,
      imageUrl
    } = req.body;

    const lat = Number(latitude);
    const lng = Number(longitude);

    if (
      !categories.includes(category) ||
      typeof description !== "string" ||
      !description.trim() ||
      !Number.isFinite(lat) ||
      !Number.isFinite(lng) ||
      Math.abs(lat) > 90 ||
      Math.abs(lng) > 180
    ) {
      return res.status(400).json({
        success: false,
        message: "Invalid report details"
      });
    }

    const userId = req.user?.id || req.user?._id;

    if (!userId) {
      return res.status(401).json({
        success: false,
        message: "Authentication required"
      });
    }

    const report = await Report.create({
      title: categoryTitles[category],
      category,
      description: description.trim(),
      imageUrl:
        typeof imageUrl === "string" ? imageUrl : "",
      horizontalAccuracy:
        Number.isFinite(Number(horizontalAccuracy))
          ? Number(horizontalAccuracy)
          : null,
      location: {
        type: "Point",
        coordinates: [lng, lat]
      },
      reportedBy: userId
    });

    res.status(201).json({
      success: true,
      message: "Report submitted successfully",
      report
    });
  } catch (error) {
    console.error("Create report error:", error);
    res.status(500).json({
      success: false,
      message: "Unable to create report"
    });
  }
}

// ADMIN: Update report status
export async function updateReportStatus(req, res) {
  try {
    const { status, resolutionNote } = req.body;
    const { id } = req.params;

    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({
        success: false,
        message: "Invalid report ID"
      });
    }

    if (!statuses.includes(status)) {
      return res.status(400).json({
        success: false,
        message: "Invalid report status"
      });
    }

    if (
      status === "resolved" &&
      typeof resolutionNote === "string" &&
      resolutionNote.length > 1000
    ) {
      return res.status(400).json({
        success: false,
        message: "Resolution note cannot exceed 1000 characters"
      });
    }

    const update = {
      status,
      resolutionNote:
        status === "resolved"
          ? (resolutionNote || "").trim()
          : ""
    };

    if (status === "resolved") {
      update.resolvedAt = new Date();
    } else {
      update.resolvedAt = null;
    }

    const report = await Report.findByIdAndUpdate(
      id,
      { $set: update },
      { new: true, runValidators: true }
    ).populate("reportedBy", "name email");

    if (!report) {
      return res.status(404).json({
        success: false,
        message: "Report not found"
      });
    }

    res.status(200).json({
      success: true,
      message: `Report marked as ${status.replaceAll("_", " ")}`,
      report
    });
  } catch (error) {
    console.error("Update report status error:", error);
    res.status(500).json({
      success: false,
      message: "Unable to update report status"
    });
  }
}

// MAP: Get nearby reports
export async function getNearbyReports(req, res) {
  try {
    const latitude = Number(req.query.lat);
    const longitude = Number(req.query.lng);
    const distance = Number(req.query.distance || 1000);

    if (
      !Number.isFinite(latitude) ||
      !Number.isFinite(longitude) ||
      Math.abs(latitude) > 90 ||
      Math.abs(longitude) > 180 ||
      !Number.isFinite(distance) ||
      distance <= 0 ||
      distance > 50000
    ) {
      return res.status(400).json({
        success: false,
        message: "Invalid location or distance"
      });
    }

    const reports = await Report.find({
      location: {
        $near: {
          $geometry: {
            type: "Point",
            coordinates: [longitude, latitude]
          },
          $maxDistance: distance
        }
      }
    })
      .limit(100)
      .lean();

    res.status(200).json({
      success: true,
      count: reports.length,
      reports
    });
  } catch (error) {
    console.error("Nearby reports error:", error);
    res.status(500).json({
      success: false,
      message: "Nearby search failed"
    });
  }
}


