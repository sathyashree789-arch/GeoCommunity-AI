import mongoose, { Schema } from "mongoose";

const userSchema = new Schema({

  name: {
    type: String,
    required: true,
    trim: true
  },

  email: {
    type: String,
    required: true,
    unique: true,
    lowercase: true
  },

  password: {
    type: String,
    required: true,
    select: false
  },

  role: {
    type: String,
    enum: ["resident", "admin", "service_provider"],
    default: "resident"
  },

  roles: {
    type: [String],
    enum: ["resident", "admin", "service_provider"],
    default: ["resident"]
  },

  phone: {
    type: String
  },

  createdAt: {
    type: Date,
    default: Date.now
  }

});

export default mongoose.model("User", userSchema);