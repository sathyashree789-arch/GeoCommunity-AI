
import mongoose, { Schema } from "mongoose";

const reportSchema = new Schema(
  {
    title: {
      type: String,
      required: true,
      trim: true
    },

    description: {
      type: String,
      required: true,
      trim: true
    },

    category: {
      type: String,
      enum: [
        "pothole",
        "road_damage",
        "streetlight",
        "waste",
        "drainage",
        "water",
        "footpath",
        "other"
      ],
      required: true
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

    imageUrl: {
      type: String,
      default: ""
    },

    horizontalAccuracy: {
      type: Number,
      default: null
    },

    severity: {
      type: String,
      enum: ["low", "medium", "high", "critical"],
      default: "medium"
    },

    status: {
      type: String,
      enum: [
        "reported",
        "under_verification",
        "verified",
        "in_progress",
        "resolved",
        "rejected"
      ],
      default: "reported"
    },

    reportedBy: {
      type: Schema.Types.ObjectId,
      ref: "User",
      required: true
    },

    // Users who liked this report
    likes: [
      {
        type: Schema.Types.ObjectId,
        ref: "User"
      }
    ],

    resolutionNote: {
      type: String,
      trim: true,
      maxlength: 1000,
      default: ""
    },

    resolvedAt: {
      type: Date,
      default: null
    },

    verificationCount: {
      type: Number,
      default: 0
    }
  },
  {
    timestamps: true
  }
);

reportSchema.index({ location: "2dsphere" });
reportSchema.index({ reportedBy: 1, createdAt: -1 });
reportSchema.index({ status: 1, createdAt: -1 });

export default mongoose.model("Report", reportSchema);

