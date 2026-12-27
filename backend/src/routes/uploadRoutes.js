
import express from "express";
import multer from "multer";
import cloudinary, {
  isCloudinaryConfigured
} from "../config/cloudinary.js";
import { authenticate } from "../middleware/authMiddleware.js";

const router = express.Router();

const requireCloudinary = (_req, res, next) => {
  if (!isCloudinaryConfigured) {
    return res.status(503).json({
      success: false,
      message:
        "Photo uploads are not configured. Set CLOUDINARY_URL or all three CLOUDINARY_CLOUD_NAME, CLOUDINARY_API_KEY and CLOUDINARY_API_SECRET values in backend/.env."
    });
  }

  return next();
};

const sendCloudinaryError = (res, error, label) => {
  console.error(`${label} error:`, error);

  const invalidSignature =
    error?.http_code === 401 &&
    /invalid signature/i.test(String(error?.message || ""));

  return res.status(502).json({
    success: false,
    message: invalidSignature
      ? "Cloudinary rejected its API signature. Verify that CLOUDINARY_CLOUD_NAME, CLOUDINARY_API_KEY, and CLOUDINARY_API_SECRET belong to the same Cloudinary account, then update backend/.env."
      : `${label} failed`,
    ...(process.env.NODE_ENV === "development" &&
    error instanceof Error
      ? { error: error.message }
      : {})
  });
};

const upload = multer({
  storage: multer.memoryStorage(),
  limits: {
    fileSize: 5 * 1024 * 1024,
    files: 4
  },
  fileFilter: (_req, file, callback) => {
    const allowedTypes = [
      "image/jpeg",
      "image/png",
      "image/webp"
    ];

    if (!allowedTypes.includes(file.mimetype)) {
      return callback(
        new Error("Only JPG, PNG and WEBP images are allowed")
      );
    }

    callback(null, true);
  }
});

// Upload one image to Cloudinary
const uploadToCloudinary = (file, folder) => {
  return new Promise((resolve, reject) => {
    const stream = cloudinary.uploader.upload_stream(
      {
        folder,
        resource_type: "image"
      },
      (error, result) => {
        if (error) {
          return reject(error);
        }

        if (!result?.secure_url || !result.public_id) {
          return reject(
            new Error("Cloudinary returned an incomplete upload result")
          );
        }

        resolve({
          url: result.secure_url,
          publicId: result.public_id
        });
      }
    );

    stream.on("error", reject);
    stream.end(file.buffer);
  });
};

// Existing report image upload
router.post(
  "/",
  authenticate,
  requireCloudinary,
  upload.single("image"),
  async (req, res) => {
    try {
      if (!req.file) {
        return res.status(400).json({
          success: false,
          message: "Please select an image"
        });
      }

      const result = await uploadToCloudinary(
        req.file,
        "geocommunity/reports"
      );

      return res.status(200).json({
        success: true,
        imageUrl: result.url,
        publicId: result.publicId
      });
    } catch (error) {
      return sendCloudinaryError(res, error, "Report image upload");
    }
  }
);

// New community post photo upload (maximum 4 images)
router.post(
  "/community",
  authenticate,
  requireCloudinary,
  upload.array("images", 4),
  async (req, res) => {
    try {
      if (!req.files || req.files.length === 0) {
        return res.status(400).json({
          success: false,
          message: "Please select at least one photo"
        });
      }

      const results = await Promise.all(
        req.files.map((file) =>
          uploadToCloudinary(file, "geocommunity/community")
        )
      );

      return res.status(200).json({
        success: true,
        message: "Community photos uploaded successfully",
        images: results
      });
    } catch (error) {
      return sendCloudinaryError(
        res,
        error,
        "Community photo upload"
      );
    }
  }
);

// Handle Multer and upload errors
router.use((error, _req, res, _next) => {
  if (error instanceof multer.MulterError) {
    return res.status(400).json({
      success: false,
      message:
        error.code === "LIMIT_FILE_SIZE"
          ? "Each image must be 5 MB or smaller"
          : "You can upload a maximum of 4 images"
    });
  }

  return res.status(400).json({
    success: false,
    message: error.message || "Image upload failed"
  });
});

export default router;

