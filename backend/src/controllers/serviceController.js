
import mongoose from "mongoose";
import ServiceProvider from "../models/ServiceProvider.js";
import User from "../models/User.js";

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
  return req.user?.id || req.user?.userId || req.user?._id;
}

// Calculate distance using the Haversine formula.
function getDistance(lat1, lon1, lat2, lon2) {
  const earthRadius = 6371;
  const toRadians = (degrees) => degrees * Math.PI / 180;

  const dLat = toRadians(lat2 - lat1);
  const dLon = toRadians(lon2 - lon1);

  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRadians(lat1)) *
    Math.cos(toRadians(lat2)) *
    Math.sin(dLon / 2) ** 2;

  return earthRadius * 2 * Math.atan2(
    Math.sqrt(a),
    Math.sqrt(1 - a)
  );
}

// GET /api/services/nearby
// Public: find verified and available providers.
export async function getNearbyServices(req, res) {
  try {
    const lat = Number(req.query.lat);
    const lng = Number(req.query.lng);
    const radius = Number(req.query.radius || 10);
    const category = String(req.query.category || "all").toLowerCase();
    const search = String(req.query.search || "").trim();

    if (
      !Number.isFinite(lat) ||
      !Number.isFinite(lng) ||
      lat < -90 || lat > 90 ||
      lng < -180 || lng > 180
    ) {
      return res.status(400).json({
        success: false,
        message: "Valid latitude and longitude are required."
      });
    }

    if (!Number.isFinite(radius) || radius <= 0 || radius > 100) {
      return res.status(400).json({
        success: false,
        message: "Radius must be between 0 and 100 kilometres."
      });
    }

    if (
      category !== "all" &&
      !allowedCategories.includes(category)
    ) {
      return res.status(400).json({
        success: false,
        message: "Invalid service category."
      });
    }

    const query = {
      verificationStatus: "verified",
      isAvailable: true,
      location: {
        $near: {
          $geometry: {
            type: "Point",
            coordinates: [lng, lat]
          },
          $maxDistance: radius * 1000
        }
      }
    };

    if (category !== "all") {
      query.category = category;
    }

    if (search) {
      const escapedSearch = search.replace(
        /[.*+?^${}()|[\]\\]/g,
        "\\$&"
      );

      query.$or = [
        { businessName: { $regex: escapedSearch, $options: "i" } },
        { address: { $regex: escapedSearch, $options: "i" } },
        { description: { $regex: escapedSearch, $options: "i" } }
      ];
    }

    const providers = await ServiceProvider.find(query)
      .select("-documents -__v")
      .populate("user", "name")
      .limit(100)
      .lean();

    const services = providers.map((provider) => {
      const [providerLng, providerLat] =
        provider.location.coordinates;

      const distance = getDistance(
        lat,
        lng,
        providerLat,
        providerLng
      );

      return {
        ...provider,
        distanceKm: Number(distance.toFixed(2))
      };
    });

    return res.status(200).json({
      success: true,
      count: services.length,
      radiusKm: radius,
      services
    });

  } catch (error) {
    console.error("Nearby services error:", error);

    return res.status(500).json({
      success: false,
      message: "Unable to retrieve nearby services."
    });
  }
}

// POST /api/services
// Authenticated user: apply to become a service provider.
export async function createServiceProvider(req, res) {
  try {
    const userId = getUserId(req);

    if (!userId || !mongoose.Types.ObjectId.isValid(userId)) {
      return res.status(401).json({
        success: false,
        message: "Valid user authentication is required."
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
    } = req.body;

    const lat = Number(latitude);
    const lng = Number(longitude);
    const normalizedCategory = String(category || "").toLowerCase();

    if (
      !businessName?.trim() ||
      !description?.trim() ||
      !phone?.trim() ||
      !address?.trim() ||
      !normalizedCategory
    ) {
      return res.status(400).json({
        success: false,
        message: "Business name, description, category, phone and address are required."
      });
    }

    if (
      !Number.isFinite(lat) ||
      !Number.isFinite(lng) ||
      lat < -90 || lat > 90 ||
      lng < -180 || lng > 180
    ) {
      return res.status(400).json({
        success: false,
        message: "Valid latitude and longitude are required."
      });
    }

    if (!allowedCategories.includes(normalizedCategory)) {
      return res.status(400).json({
        success: false,
        message: "Invalid service category."
      });
    }

    const years = Number(experienceYears ?? 0);

    if (!Number.isInteger(years) || years < 0 || years > 100) {
      return res.status(400).json({
        success: false,
        message: "Experience must be a whole number between 0 and 100."
      });
    }

    const existingApplication = await ServiceProvider.findOne({
      user: userId
    });

    if (existingApplication) {
      return res.status(409).json({
        success: false,
        message: "You have already submitted a service provider application.",
        verificationStatus: existingApplication.verificationStatus
      });
    }

    const userExists = await User.findById(userId);

    if (!userExists) {
      return res.status(404).json({
        success: false,
        message: "User account not found."
      });
    }

    const provider = await ServiceProvider.create({
      user: userId,
      businessName: businessName.trim(),
      description: description.trim(),
      category: normalizedCategory,
      phone: phone.trim(),
      address: address.trim(),

      location: {
        type: "Point",
        coordinates: [lng, lat]
      },

      serviceAreas: Array.isArray(serviceAreas)
        ? serviceAreas.map((area) => String(area).trim()).filter(Boolean)
        : [],

      experienceYears: years,
      verificationStatus: "pending",
      isAvailable: false
    });

    return res.status(201).json({
      success: true,
      message: "Your service provider application has been submitted for admin verification.",
      service: provider
    });

  } catch (error) {
    console.error("Create service provider error:", error);

    if (error.code === 11000) {
      return res.status(409).json({
        success: false,
        message: "You have already submitted a provider application."
      });
    }

    if (error instanceof mongoose.Error.ValidationError) {
      return res.status(400).json({
        success: false,
        message: error.message
      });
    }

    return res.status(500).json({
      success: false,
      message: "Unable to register service provider."
    });
  }
}

// GET /api/services/pending
// Admin: retrieve applications awaiting verification.
export async function getPendingServices(req, res) {
  try {
    const providers = await ServiceProvider.find({
      verificationStatus: "pending"
    })
      .populate("user", "name email phone")
      .sort({ createdAt: -1 })
      .select("-__v")
      .lean();

    return res.status(200).json({
      success: true,
      count: providers.length,
      services: providers
    });

  } catch (error) {
    console.error("Pending services error:", error);

    return res.status(500).json({
      success: false,
      message: "Unable to retrieve pending applications."
    });
  }
}

// PATCH /api/services/:id/verify
// Admin: approve an application and grant provider role.
export async function verifyServiceProvider(req, res) {
  try {
    const { id } = req.params;
    const adminId = getUserId(req);

    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({
        success: false,
        message: "Invalid service provider ID."
      });
    }

    const provider = await ServiceProvider.findOne({
      _id: id,
      verificationStatus: "pending"
    });

    if (!provider) {
      return res.status(404).json({
        success: false,
        message: "Pending service provider application not found."
      });
    }

    const user = await User.findById(provider.user);

    if (!user) {
      return res.status(404).json({
        success: false,
        message: "Provider user account not found."
      });
    }

    // Add the provider role without removing existing roles.
    const roles = new Set([
      ...(user.roles || []),
      user.role || "resident",
      "service_provider"
    ]);

    user.roles = [...roles];
    await user.save();

    provider.verificationStatus = "verified";
    provider.verifiedBy = adminId;
    provider.verifiedAt = new Date();
    provider.rejectionReason = "";
    provider.isAvailable = true;

    await provider.save();

    return res.status(200).json({
      success: true,
      message: "Service provider approved successfully.",
      service: provider
    });

  } catch (error) {
    console.error("Service verification error:", error);

    return res.status(500).json({
      success: false,
      message: "Unable to verify service provider."
    });
  }
}

// PATCH /api/services/:id/reject
// Admin: reject an application without deleting its history.
export async function rejectServiceProvider(req, res) {
  try {
    const { id } = req.params;
    const reason = String(req.body?.reason || "").trim();

    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({
        success: false,
        message: "Invalid service provider ID."
      });
    }

    const provider = await ServiceProvider.findOne({
      _id: id,
      verificationStatus: "pending"
    });

    if (!provider) {
      return res.status(404).json({
        success: false,
        message: "Pending service provider application not found."
      });
    }

    provider.verificationStatus = "rejected";
    provider.rejectionReason = reason || "Application did not meet verification requirements.";
    provider.isAvailable = false;

    await provider.save();

    return res.status(200).json({
      success: true,
      message: "Service provider application rejected.",
      service: provider
    });

  } catch (error) {
    console.error("Service rejection error:", error);

    return res.status(500).json({
      success: false,
      message: "Unable to reject service provider."
    });
  }
}

// Get the logged-in user's service provider application
export const getMyServiceApplication = async (req, res) => {
  try {
    const userId =
      req.user?.id ||
      req.user?.userId ||
      req.user?._id;

    if (!userId) {
      return res.status(401).json({
        success: false,
        message: "User authentication required"
      });
    }

    const application = await ServiceProvider.findOne({
      user: userId
    }).populate("user", "name email phone");

    if (!application) {
      return res.status(404).json({
        success: false,
        message: "No service provider application found"
      });
    }

    return res.status(200).json({
      success: true,
      application
    });
  } catch (error) {
    console.error("Get service application error:", error);

    return res.status(500).json({
      success: false,
      message: "Unable to retrieve application status"
    });
  }
};


