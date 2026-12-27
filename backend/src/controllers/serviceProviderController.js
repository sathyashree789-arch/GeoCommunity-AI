
import mongoose from "mongoose";
import User from "../models/User.js";
import ServiceProvider from "../models/ServiceProvider.js";

const allowedCategories = [
  "road_maintenance",
  "electrical",
  "plumbing",
  "drainage",
  "waste_management",
  "water_supply",
  "construction",
  "public_infrastructure",
  "health_services",
  "emergency_services",
  "travel_services",
  "other"
];

function getUserId(req) {
  return (
    req.user?.id ||
    req.user?.userId ||
    req.user?._id
  );
}

// ==========================================
// 1. APPLY TO BECOME A SERVICE PROVIDER
// ==========================================

export async function applyAsServiceProvider(req, res) {
  try {
    const userId = getUserId(req);

    if (!userId || !mongoose.isValidObjectId(userId)) {
      return res.status(401).json({
        success: false,
        message: "Please log in first"
      });
    }

    const user = await User.findById(userId);

    if (!user) {
      return res.status(404).json({
        success: false,
        message: "User account not found"
      });
    }

    const existingApplication =
      await ServiceProvider.findOne({ user: userId });

    if (existingApplication) {
      return res.status(409).json({
        success: false,
        message: "You have already submitted a provider application",
        application: existingApplication
      });
    }

    const {
      businessName,
      description,
      category,
      phone,
      address,
      latitude,
      longitude,
      serviceAreas,
      experienceYears
    } = req.body || {};

    if (
      typeof businessName !== "string" ||
      !businessName.trim() ||
      typeof description !== "string" ||
      !description.trim() ||
      typeof phone !== "string" ||
      !phone.trim() ||
      typeof address !== "string" ||
      !address.trim()
    ) {
      return res.status(400).json({
        success: false,
        message: "Please complete all required provider details"
      });
    }

    if (!allowedCategories.includes(category)) {
      return res.status(400).json({
        success: false,
        message: "Invalid service category"
      });
    }

    const lat = Number(latitude);
    const lng = Number(longitude);

    if (
      latitude === undefined ||
      longitude === undefined ||
      !Number.isFinite(lat) ||
      !Number.isFinite(lng) ||
      lat < -90 ||
      lat > 90 ||
      lng < -180 ||
      lng > 180
    ) {
      return res.status(400).json({
        success: false,
        message: "Valid service location coordinates are required"
      });
    }

    const experience = Number(experienceYears ?? 0);

    if (
      !Number.isInteger(experience) ||
      experience < 0 ||
      experience > 100
    ) {
      return res.status(400).json({
        success: false,
        message: "Enter valid experience years"
      });
    }

    const areas = Array.isArray(serviceAreas)
      ? serviceAreas
          .filter(area => typeof area === "string")
          .map(area => area.trim())
          .filter(Boolean)
          .slice(0, 20)
      : [];

    const application = await ServiceProvider.create({
      user: userId,
      businessName: businessName.trim(),
      description: description.trim(),
      category,
      phone: phone.trim(),
      address: address.trim(),

      location: {
        type: "Point",
        coordinates: [lng, lat]
      },

      serviceAreas: areas,
      experienceYears: experience,

      verificationStatus: "pending",
      isAvailable: true
    });

    return res.status(201).json({
      success: true,
      message: "Service provider application submitted successfully. Waiting for admin verification.",
      application
    });

  } catch (error) {
    console.error("Provider application error:", error);

    if (error.code === 11000) {
      return res.status(409).json({
        success: false,
        message: "A provider application already exists for this account"
      });
    }

    return res.status(500).json({
      success: false,
      message: "Unable to submit provider application"
    });
  }
}

// ==========================================
// 2. GET MY PROVIDER APPLICATION
// ==========================================

export async function getMyProviderApplication(req, res) {
  try {
    const userId = getUserId(req);

    if (!userId || !mongoose.isValidObjectId(userId)) {
      return res.status(401).json({
        success: false,
        message: "Authentication required"
      });
    }

    const application = await ServiceProvider.findOne({
      user: userId
    })
      .populate("user", "name email phone")
      .lean();

    if (!application) {
      return res.status(404).json({
        success: false,
        message: "No provider application found"
      });
    }

    return res.status(200).json({
      success: true,
      application
    });

  } catch (error) {
    console.error("Get provider application error:", error);

    return res.status(500).json({
      success: false,
      message: "Unable to load provider application"
    });
  }
}

// ==========================================
// 3. ADMIN: GET PENDING APPLICATIONS
// ==========================================

export async function getPendingProviders(req, res) {
  try {
    const applications = await ServiceProvider.find({
      verificationStatus: "pending"
    })
      .populate("user", "name email phone createdAt")
      .sort({ createdAt: -1 })
      .lean();

    return res.status(200).json({
      success: true,
      count: applications.length,
      applications
    });

  } catch (error) {
    console.error("Pending providers error:", error);

    return res.status(500).json({
      success: false,
      message: "Unable to load pending applications"
    });
  }
}

// ==========================================
// 4. ADMIN: APPROVE OR REJECT APPLICATION
// ==========================================

export async function reviewProviderApplication(req, res) {
  try {
    const { id } = req.params;
    const { status, rejectionReason } = req.body || {};

    const adminId = getUserId(req);

    if (!mongoose.isValidObjectId(id)) {
      return res.status(400).json({
        success: false,
        message: "Invalid application ID"
      });
    }

    if (!["verified", "rejected"].includes(status)) {
      return res.status(400).json({
        success: false,
        message: "Status must be verified or rejected"
      });
    }

    if (
      status === "rejected" &&
      (
        typeof rejectionReason !== "string" ||
        !rejectionReason.trim()
      )
    ) {
      return res.status(400).json({
        success: false,
        message: "A rejection reason is required"
      });
    }

    const application = await ServiceProvider.findById(id);

    if (!application) {
      return res.status(404).json({
        success: false,
        message: "Provider application not found"
      });
    }

    if (application.verificationStatus !== "pending") {
      return res.status(409).json({
        success: false,
        message: "This application has already been reviewed"
      });
    }

    const user = await User.findById(application.user);

    if (!user) {
      return res.status(404).json({
        success: false,
        message: "Provider user account not found"
      });
    }

    application.verificationStatus = status;
    application.rejectionReason =
      status === "rejected"
        ? rejectionReason.trim()
        : "";

    application.verifiedBy =
      status === "verified" ? adminId : null;

    application.verifiedAt =
      status === "verified" ? new Date() : null;

    if (status === "verified") {
      // Grant provider role only after admin approval.
      user.roles = [
        ...new Set([
          ...(user.roles || []),
          user.role || "resident",
          "service_provider"
        ])
      ];

      await user.save();
    }

    await application.save();

    const updatedApplication = await ServiceProvider.findById(
      application._id
    )
      .populate("user", "name email phone roles")
      .populate("verifiedBy", "name email");

    return res.status(200).json({
      success: true,
      message:
        status === "verified"
          ? "Service provider approved successfully"
          : "Service provider application rejected",
      application: updatedApplication
    });

  } catch (error) {
    console.error("Provider review error:", error);

    return res.status(500).json({
      success: false,
      message: "Unable to review provider application"
    });
  }
}

// ==========================================
// 5. GET VERIFIED SERVICE PROVIDERS
// ==========================================

export async function getVerifiedProviders(req, res) {
  try {
    const filter = {
      verificationStatus: "verified",
      isAvailable: true
    };

    if (req.query.category && req.query.category !== "all") {
      if (!allowedCategories.includes(req.query.category)) {
        return res.status(400).json({
          success: false,
          message: "Invalid category"
        });
      }

      filter.category = req.query.category;
    }

    const providers = await ServiceProvider.find(filter)
      .select(
        "businessName description category phone address location serviceAreas experienceYears profileImage averageRating totalReviews"
      )
      .populate("user", "name")
      .sort({ createdAt: -1 })
      .lean();

    return res.status(200).json({
      success: true,
      count: providers.length,
      providers
    });

  } catch (error) {
    console.error("Verified providers error:", error);

    return res.status(500).json({
      success: false,
      message: "Unable to load service providers"
    });
  }
}

export async function deleteServiceProvider(req, res) {
  try {
    const { id } = req.params;

    if (!mongoose.isValidObjectId(id)) {
      return res.status(400).json({
        success: false,
        message: "Invalid service provider ID"
      });
    }

    const provider = await ServiceProvider.findByIdAndDelete(id);

    if (!provider) {
      return res.status(404).json({
        success: false,
        message: "Service provider not found"
      });
    }

    return res.status(200).json({
      success: true,
      message: "Service provider listing permanently removed"
    });
  } catch (error) {
    console.error("Delete service provider error:", error);

    return res.status(500).json({
      success: false,
      message: "Unable to remove service provider"
    });
  }
}
