
import mongoose, { Schema } from "mongoose";

const serviceProviderSchema = new Schema(
  {
    // Link to the existing User account
    user: {
      type: Schema.Types.ObjectId,
      ref: "User",
      required: true,
      unique: true
    },

    businessName: {
      type: String,
      required: true,
      trim: true,
      maxlength: 120
    },

    description: {
      type: String,
      required: true,
      trim: true,
      maxlength: 1000
    },

    category: {
      type: String,
      enum: [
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
      ],
      required: true
    },

    phone: {
      type: String,
      required: true,
      trim: true
    },

    address: {
      type: String,
      required: true,
      trim: true
    },

    location: {
      type: {
        type: String,
        enum: ["Point"],
        default: "Point"
      },
      coordinates: {
        type: [Number],
        required: true
      }
    },

    serviceAreas: [{
      type: String,
      trim: true
    }],

    experienceYears: {
      type: Number,
      min: 0,
      max: 100,
      default: 0
    },

    documents: [{
      name: {
        type: String,
        trim: true
      },
      url: {
        type: String,
        trim: true
      },
      publicId: {
        type: String,
        trim: true
      }
    }],

    profileImage: {
      type: String,
      default: ""
    },

    verificationStatus: {
      type: String,
      enum: [
        "pending",
        "verified",
        "rejected",
        "suspended"
      ],
      default: "pending"
    },

    rejectionReason: {
      type: String,
      default: "",
      trim: true
    },

    verifiedBy: {
      type: Schema.Types.ObjectId,
      ref: "User",
      default: null
    },

    verifiedAt: {
      type: Date,
      default: null
    },

    isAvailable: {
      type: Boolean,
      default: true
    },

    averageRating: {
      type: Number,
      default: 0,
      min: 0,
      max: 5
    },

    totalReviews: {
      type: Number,
      default: 0,
      min: 0
    }
  },
  {
    timestamps: true
  }
);

// Location-based provider searches
serviceProviderSchema.index({
  location: "2dsphere"
});

serviceProviderSchema.index({
  verificationStatus: 1,
  category: 1
});

export default mongoose.model(
  "ServiceProvider",
  serviceProviderSchema
);

