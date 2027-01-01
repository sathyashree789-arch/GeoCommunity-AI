

import "./config/loadEnv.js";

import express from "express";
import cors from "cors";
import helmet from "helmet";
import { rateLimit } from "express-rate-limit";

import { connectDB } from "./config/db.js";

import authRoutes from "./routes/authRoutes.js";
import reportRoutes from "./routes/reportRoutes.js";
import aiRoutes from "./routes/aiRoutes.js";
import uploadRoutes from "./routes/uploadRoutes.js";
import serviceRoutes from "./routes/serviceRoutes.js";
import maintenanceRoutes from "./routes/maintenanceRoutes.js";
import communityRoutes from "./routes/communityRoutes.js";
import analyticsRoutes from "./routes/analyticsRoutes.js";
import profileRoutes from "./routes/profileRoutes.js";
import communityPostRoutes from "./routes/communityPostRoutes.js";
import serviceProviderRoutes from "./routes/serviceProviderRoutes.js";


const app = express();
const allowedOrigins = [
  process.env.WEB_ORIGIN?.trim(),
  "https://geo-community-ai.vercel.app"
].filter(Boolean);

// Security middleware
app.use(helmet());

// CORS configuration
app.use(
  cors({
    origin: allowedOrigins,
    credentials: true
  })
);

// Request body parser
app.use(express.json({ limit: "1mb" }));

// Rate limiting
app.use(
  rateLimit({
    windowMs: 15 * 60 * 1000,
    limit: 100,
    standardHeaders: "draft-8",
    legacyHeaders: false
  })
);

// Health check
app.get("/", (req, res) => {
  res.status(200).json({
    success: true,
    message: "GeoCommunity AI API running",
    services: {
      authentication: "/api/auth",
      reports: "/api/reports",
      uploads: "/api/uploads",
      aiDetection: "/api/ai/detect-road",
      communityFeed: "/api/community"
    }
  });
});

// API routes
// API routes

// TEMPORARY ROUTE DIAGNOSTIC
app.get("/api/community/posts/__server_test", (req, res) => {
  res.json({
    success: true,
    message: "Main server route is working"
  });
});
app.use("/api/auth", authRoutes);
app.use("/api/reports", reportRoutes);

app.use("/api/community/posts", communityPostRoutes);
app.use("/api/community", communityRoutes);

app.use("/api/uploads", uploadRoutes);
app.use("/api/ai", aiRoutes);
app.use("/api/services", serviceRoutes);
app.use("/api/maintenance", maintenanceRoutes);
app.use("/api/analytics", analyticsRoutes);
app.use("/api/profile", profileRoutes);

app.use("/api/service-providers", serviceProviderRoutes);

// 404 handler
app.use((req, res) => {
  res.status(404).json({
    success: false,
    message: `Route not found: ${req.method} ${req.originalUrl}`
  });
});

// Global error handler
app.use((err, req, res, next) => {
  console.error("Backend error:", err);

  res.status(err.status || 500).json({
    success: false,
    message: err.message || "Internal server error"
  });
});

// Start server
const PORT = process.env.PORT || 5000;

async function startServer() {
  try {
    await connectDB();

    app.listen(PORT, "0.0.0.0", () => {
      console.log("----------------------------------");
      console.log("GeoCommunity AI Backend Started");
      console.log(`Server: http://localhost:${PORT}`);
      console.log(`AI endpoint: http://localhost:${PORT}/api/ai/detect-road`);
      console.log("----------------------------------");
    });
  } catch (error) {
    console.error("Failed to start backend:", error);
    process.exit(1);
  }
}

startServer();
