
import mongoose from "mongoose";

const transactionSchema = new mongoose.Schema(
  {
    type: {
      type: String,
      enum: ["income", "expense"],
      required: true,
    },

reviewedBy: {
  type: mongoose.Schema.Types.ObjectId,
  ref: "User",
  default: null,
},

reviewedAt: {
  type: Date,
  default: null,
},


    category: {
      type: String,
      enum: [
        "maintenance_fee",
        "government_grant",
        "donation",
        "road_repair",
        "pothole_repair",
        "streetlight",
        "drainage",
        "water_supply",
        "waste_management",
        "labour",
        "materials",
        "equipment",
        "utilities",
        "cleaning",
        "other",
      ],
      required: true,
    },

    amountPaise: {
      type: Number,
      required: true,
      min: 1,
      validate: {
        validator: Number.isSafeInteger,
        message: "Amount must be a valid integer in paise.",
      },
    },

    description: {
      type: String,
      required: true,
      trim: true,
      maxlength: 1000,
    },

    transactionDate: {
      type: Date,
      required: true,
      default: Date.now,
    },

    vendor: {
      type: String,
      trim: true,
      default: "",
    },

    receiptUrl: {
      type: String,
      default: "",
    },

    linkedReport: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Report",
      default: null,
    },

    status: {
      type: String,
      enum: ["pending", "approved", "rejected"],
      default: "pending",
    },

    createdBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },

    approvedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      default: null,
    },

    approvedAt: {
      type: Date,
      default: null,
    },

    rejectionReason: {
      type: String,
      default: "",
      trim: true,
    },
  },
  { timestamps: true }
);

transactionSchema.index({ transactionDate: -1 });
transactionSchema.index({ type: 1, status: 1 });
transactionSchema.index({ category: 1 });

export default mongoose.model(
  "MaintenanceTransaction",
  transactionSchema
);
