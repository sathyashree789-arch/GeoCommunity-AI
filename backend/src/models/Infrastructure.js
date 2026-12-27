
import mongoose from "mongoose";

const infrastructureSchema = new mongoose.Schema({
  name: {
    type: String,
    required: true
  },

  category: {
    type: String,
    enum: [
      "road",
      "park",
      "streetlight",
      "water",
      "drainage",
      "school",
      "other"
    ],
    required: true
  },

  description: String,

  condition: {
    type: String,
    enum: ["good", "average", "poor", "unknown"],
    default: "unknown"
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
  }

}, { timestamps: true });

infrastructureSchema.index({ location: "2dsphere" });

export default mongoose.model(
  "Infrastructure",
  infrastructureSchema
);
