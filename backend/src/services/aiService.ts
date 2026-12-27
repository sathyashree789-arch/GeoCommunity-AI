
import express from "express";
import multer from "multer";
import axios from "axios";
import FormData from "form-data";

const router = express.Router();

// --------------------------------------------------
// MULTER CONFIGURATION
// --------------------------------------------------

const upload = multer({
  storage: multer.memoryStorage(),

  limits: {
    fileSize: 10 * 1024 * 1024
  },

  fileFilter: (_req, file, callback) => {
    const allowedTypes = [
      "image/jpeg",
      "image/png",
      "image/webp"
    ];

    if (!allowedTypes.includes(file.mimetype)) {
      return callback(
        new Error("Only JPG, PNG, and WEBP images are allowed.")
      );
    }

    callback(null, true);
  }
});

// --------------------------------------------------
// AI ROAD DAMAGE DETECTION
// --------------------------------------------------

router.post(
  "/detect-road",
  upload.single("image"),
  async (req, res) => {

    // Check uploaded image.
    if (!req.file) {
      return res.status(400).json({
        success: false,
        error: "No road image uploaded."
      });
    }

    try {

      // --------------------------------------------------
      // AI SERVICE CONFIGURATION
      // --------------------------------------------------

      const aiServiceUrl = (
        process.env.AI_SERVICE_URL ||
        "http://localhost:8000"
      ).replace(/\/+$/, "");

      // --------------------------------------------------
      // CONFIDENCE VALIDATION
      // --------------------------------------------------

      const confidenceValue = Number(
        req.query.confidence ?? 0.25
      );

      if (
        !Number.isFinite(confidenceValue) ||
        confidenceValue < 0 ||
        confidenceValue > 1
      ) {
        return res.status(400).json({
          success: false,
          error: "Confidence must be between 0 and 1."
        });
      }

      // --------------------------------------------------
      // PREPARE MULTIPART FORM DATA
      // --------------------------------------------------

      const form = new FormData();

      form.append(
        "image",
        req.file.buffer,
        {
          filename: req.file.originalname || "road-image.jpg",
          contentType: req.file.mimetype
        }
      );

      // --------------------------------------------------
      // SEND IMAGE TO FASTAPI
      // --------------------------------------------------

      const response = await axios.post(
        `${aiServiceUrl}/detect`,
        form,
        {
          params: {
            confidence: confidenceValue
          },

          headers: {
            ...form.getHeaders()
          },

          timeout: 60000,

          maxBodyLength: Infinity,

          maxContentLength: Infinity
        }
      );

      // --------------------------------------------------
      // RETURN AI RESULTS TO REACT
      // --------------------------------------------------

      return res.status(200).json(response.data);

    } catch (error: unknown) {

      console.error("AI model inference failed:", error);

      if (axios.isAxiosError(error)) {

        const statusCode = error.response?.status || 503;

        const serverError =
          error.response?.data?.detail ||
          error.response?.data?.message ||
          error.response?.data?.error;

        return res.status(statusCode).json({
          success: false,
          error: serverError ||
            "Unable to process the road image.",
          message: error.message
        });
      }

      return res.status(500).json({
        success: false,
        error: "Unexpected error while analyzing the road image."
      });
    }
  }
);

export default router;
