
import mongoose from "mongoose";

const communityPostSchema = new mongoose.Schema(
  {
    author: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true
    },

    content: {
      type: String,
      required: true,
      trim: true,
      maxlength: 2000
    },

    category: {
      type: String,
      enum: [
        "general",
        "roads",
        "water",
        "electricity",
        "waste",
        "safety",
        "events",
        "public_services",
        "other"
      ],
      default: "general"
    },

    postType: {
      type: String,
      enum: ["community", "announcement"],
      default: "community"
    },

    photos: [
      {
        url: {
          type: String,
          required: true
        },
        publicId: {
          type: String,
          default: ""
        }
      }
    ],

    location: {
      type: String,
      trim: true,
      maxlength: 150,
      default: ""
    },

    likes: [
      {
        type: mongoose.Schema.Types.ObjectId,
        ref: "User"
      }
    ],

    isPinned: {
      type: Boolean,
      default: false
    },

    isHidden: {
      type: Boolean,
      default: false
    }
  },
  { timestamps: true }
);

communityPostSchema.index({ createdAt: -1 });

export default mongoose.model("CommunityPost", communityPostSchema);

