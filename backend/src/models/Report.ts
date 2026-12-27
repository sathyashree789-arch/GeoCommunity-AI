import mongoose, { Schema } from "mongoose";

const reportSchema = new Schema({

  title: {
    type: String,
    required: true,
    trim: true
  },

  description: {
    type: String,
    required: true
  },

  category: {
    type: String,
    enum: [
      "Road",
      "Drainage",
      "Electricity",
      "Waste",
      "Water",
      "Accessibility",
      "Other"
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

  image: {
    type: String
  },

  severity: {
    type: String,
    enum: ["Low", "Medium", "High", "Critical"],
    default: "Medium"
  },

  status: {
    type: String,
    enum: [
      "Pending",
      "Verified",
      "In Progress",
      "Resolved",
      "Rejected"
    ],
    default: "Pending"
  },

  reportedBy: {
    type: Schema.Types.ObjectId,
    ref: "User",
    required: true
  },

  verificationCount: {
    type: Number,
    default: 0
  },

  createdAt: {
    type: Date,
    default: Date.now
  }

});

reportSchema.index({ location: "2dsphere" });

export default mongoose.model("Report", reportSchema);