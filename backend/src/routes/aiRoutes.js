import express from "express";
import multer from "multer";
import axios from "axios";
import FormData from "form-data";

const router = express.Router();
const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 10 * 1024 * 1024 }
});

router.post("/detect-road", upload.single("image"), async (req, res) => {
  if (!req.file) {
    return res.status(400).json({ error: "No road image uploaded" });
  }

  try {
    const aiServiceUrl = process.env.AI_SERVICE_URL || "http://localhost:8000";
    const parsedConfidence = Number(req.query.confidence);
    const confidence =
      Number.isFinite(parsedConfidence) &&
      parsedConfidence >= 0 &&
      parsedConfidence <= 1
        ? parsedConfidence
        : 0.25;

    const form = new FormData();
    form.append("image", req.file.buffer, {
      filename: req.file.originalname,
      contentType: req.file.mimetype
    });

    const response = await axios.post(`${aiServiceUrl}/detect`, form, {
      params: { confidence },
      headers: form.getHeaders(),
      timeout: 60000
    });

    return res.json(response.data);
  } catch (error) {
    console.error("AI model inference failed:", error?.response?.data || error.message);
    return res.status(503).json({
      error: "AI model service is unavailable",
      message: "Start the AI service on port 8000"
    });
  }
});

router.get("/health", async (_req, res) => {
  try {
    const aiServiceUrl = process.env.AI_SERVICE_URL || "http://localhost:8000";
    const response = await axios.get(`${aiServiceUrl}/health`, { timeout: 15000 });
    return res.json(response.data);
  } catch (error) {
    console.error("AI health check failed:", error?.response?.data || error.message);
    return res.status(503).json({ status: "offline" });
  }
});

export default router;
