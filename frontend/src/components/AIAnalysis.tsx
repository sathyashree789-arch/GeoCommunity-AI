
import { useEffect, useState, type ChangeEvent } from "react";
import api from "../services/api";

type Detection = {
  classId?: number;
  label: string;
  issueType: string;
  category: string;
  description: string;
  recommendedAction?: string;
  position: string;
  visualSize: string;
  confidence: number;
  confidencePercent?: number;
  areaPixels: number;
  imageCoveragePercent: number;
  box: {
    x1: number;
    y1: number;
    x2: number;
    y2: number;
  };
};

type DetectionResult = {
  success?: boolean;
  model?: string;
  modelClasses?: Record<string, string> | string[];
  imageWidth: number;
  imageHeight: number;
  totalDetections?: number;
  detections: Detection[];
  message?: string;
};

export default function AIAnalysis() {
  const [image, setImage] = useState<File | null>(null);
  const [preview, setPreview] = useState("");
  const [result, setResult] = useState<DetectionResult | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [confidence, setConfidence] = useState("0.10");

  // Clean up preview URLs when an image is changed or component unmounts.
  useEffect(() => {
    return () => {
      if (preview) {
        URL.revokeObjectURL(preview);
      }
    };
  }, [preview]);

  // Handle image selection.
  const handleImageChange = (
    event: ChangeEvent<HTMLInputElement>
  ) => {
    const file = event.target.files?.[0] || null;

    setResult(null);
    setError("");
    setImage(null);
    setPreview("");

    if (!file) return;

    const allowedTypes = [
      "image/jpeg",
      "image/png",
      "image/webp"
    ];

    if (!allowedTypes.includes(file.type)) {
      setError("Please upload a JPG, PNG, or WEBP image.");
      event.target.value = "";
      return;
    }

    if (file.size > 10 * 1024 * 1024) {
      setError("Image size must be less than 10 MB.");
      event.target.value = "";
      return;
    }

    setImage(file);
    setPreview(URL.createObjectURL(file));
  };

  // Send image to Express backend and receive YOLO detections.
  const handleAnalyze = async () => {
    if (!image) {
      setError("Please select a road image first.");
      return;
    }

    try {
      setLoading(true);
      setError("");
      setResult(null);

      const formData = new FormData();
      formData.append("image", image);

      const response = await api.post(
        "/ai/detect-road",
        formData,
        {
          params: {
            confidence: Number(confidence)
          }
        }
      );

      const data = response.data as DetectionResult;

      console.log("AI HTTP STATUS:", response.status);
      console.log("AI FULL RESPONSE:", data);
      console.log("AI DETECTIONS:", data.detections);

      if (!data || !Array.isArray(data.detections)) {
        throw new Error(
          "Invalid response: the detections array is missing."
        );
      }

      setResult(data);

      if (data.detections.length === 0) {
        setError(
          data.message ||
          "No road damage was detected. Try another image or lower the confidence threshold."
        );
      }
    } catch (err: any) {
      console.error("AI ANALYSIS ERROR:", err);
      console.error("SERVER ERROR RESPONSE:", err.response?.data);

      setError(
        err.response?.data?.detail ||
        err.response?.data?.message ||
        err.message ||
        "Road damage analysis failed. Check your backend services."
      );
    } finally {
      setLoading(false);
    }
  };

  const getConfidence = (item: Detection) => {
    if (typeof item.confidence === "number") {
      return item.confidence * 100;
    }

    return item.confidencePercent || 0;
  };

  return (
    <div className="w-full rounded-2xl border border-slate-200 bg-white p-6 shadow-sm space-y-6">

      {/* Header */}
      <div>
        <h2 className="text-2xl font-bold text-slate-900">
          AI Road Damage Analysis
        </h2>

        <p className="mt-2 text-sm text-slate-500">
          Upload a road image to identify potholes and other
          road surface damage using AI.
        </p>
      </div>

      {/* Image Upload */}
      <div className="rounded-xl border-2 border-dashed border-slate-300 p-5">

        <label className="mb-3 block font-semibold text-slate-700">
          Upload Road Image
        </label>

        <input
          type="file"
          accept="image/jpeg,image/png,image/webp"
          onChange={handleImageChange}
          className="block w-full text-sm text-slate-600
          file:mr-4 file:rounded-lg file:border-0
          file:bg-teal-600 file:px-4 file:py-2
          file:text-white hover:file:bg-teal-700"
        />

        <p className="mt-2 text-xs text-slate-500">
          Supported formats: JPG, PNG, WEBP. Maximum size: 10 MB.
        </p>
      </div>

      {/* Image Preview and Bounding Boxes */}
      {preview && (
        <div>
          <h3 className="mb-3 font-semibold text-slate-800">
            Image Analysis Preview
          </h3>

          <div className="relative inline-block max-w-full overflow-hidden rounded-xl bg-slate-100">
            <img
              src={preview}
              alt="Uploaded road"
              className="block max-h-[450px] max-w-full h-auto w-auto"
            />

            {result &&
              result.detections.length > 0 &&
              result.imageWidth > 0 &&
              result.imageHeight > 0 && (
                <svg
                  className="pointer-events-none absolute inset-0 h-full w-full"
                  viewBox={`0 0 ${result.imageWidth} ${result.imageHeight}`}
                  preserveAspectRatio="none"
                >
                  {result.detections.map((item, index) => {
                    const boxWidth = item.box.x2 - item.box.x1;
                    const boxHeight = item.box.y2 - item.box.y1;

                    return (
                      <g key={`${item.label}-${index}`}>
                        <rect
                          x={item.box.x1}
                          y={item.box.y1}
                          width={boxWidth}
                          height={boxHeight}
                          fill="rgba(239, 68, 68, 0.15)"
                          stroke="#ef4444"
                          strokeWidth={Math.max(
                            result.imageWidth / 300,
                            2
                          )}
                        />

                        <text
                          x={item.box.x1}
                          y={Math.max(
                            item.box.y1 - result.imageHeight / 100,
                            result.imageHeight / 30
                          )}
                          fill="#ffffff"
                          stroke="#991b1b"
                          strokeWidth={Math.max(
                            result.imageWidth / 500,
                            2
                          )}
                          paintOrder="stroke"
                          fontSize={Math.max(
                            result.imageWidth / 30,
                            14
                          )}
                          fontWeight="bold"
                        >
                          {item.issueType}
                        </text>
                      </g>
                    );
                  })}
                </svg>
              )}
          </div>
        </div>
      )}

      {/* Confidence Selection */}
      <div>
        <label className="mb-2 block font-semibold text-slate-700">
          Detection Confidence Threshold
        </label>

        <select
          value={confidence}
          onChange={(event) => setConfidence(event.target.value)}
          className="w-full rounded-lg border border-slate-300 p-3"
        >
          <option value="0.10">10% - More sensitive</option>
          <option value="0.25">25% - Balanced</option>
          <option value="0.40">40% - Moderate</option>
          <option value="0.50">50% - Higher confidence</option>
        </select>

        <p className="mt-2 text-xs text-slate-500">
          Lower thresholds may detect more objects but can also
          produce false positives.
        </p>
      </div>

      {/* Analyze Button */}
      <button
        onClick={handleAnalyze}
        disabled={!image || loading}
        className="w-full rounded-xl bg-teal-600 px-5 py-3
        font-semibold text-white transition
        hover:bg-teal-700 disabled:cursor-not-allowed
        disabled:opacity-50"
      >
        {loading ? "Analyzing Road Image..." : "Analyze Road Image"}
      </button>

      {/* Error Message */}
      {error && (
        <div className="rounded-xl border border-red-200 bg-red-50 p-4">
          <p className="font-semibold text-red-700">
            Analysis Information
          </p>
          <p className="mt-1 text-sm text-red-600">
            {error}
          </p>
        </div>
      )}

      {/* Detection Results */}
      {result && (
        <div className="space-y-4">

          <div className="rounded-xl bg-slate-100 p-4">
            <h3 className="text-lg font-bold text-slate-900">
              Detection Summary
            </h3>

            <div className="mt-3 grid grid-cols-2 gap-4">

              <div>
                <p className="text-sm text-slate-500">
                  Total detections
                </p>
                <p className="text-2xl font-bold text-teal-700">
                  {result.totalDetections ?? result.detections.length}
                </p>
              </div>

              <div>
                <p className="text-sm text-slate-500">
                  AI Model
                </p>
                <p className="break-all text-sm font-semibold text-slate-800">
                  {result.model || "YOLO Road Damage Model"}
                </p>
              </div>

            </div>

            {result.detections.length === 0 && (
              <p className="mt-3 text-sm text-amber-700">
                No objects were returned by the AI model.
                Try a different image or adjust the confidence threshold.
              </p>
            )}

            {result.detections.some(
              (item) => item.category?.toLowerCase() === "pothole"
            ) && (
              <p className="mt-3 font-semibold text-red-700">
                Pothole damage identified. Verify the location
                before submitting a community report.
              </p>
            )}
          </div>

          {/* Individual Detection Cards */}
          {result.detections.map((item, index) => {
            const confidenceValue = getConfidence(item);

            return (
              <div
                key={`${item.label}-${index}`}
                className="rounded-xl border border-slate-200 p-5"
              >

                <div className="flex flex-wrap items-center justify-between gap-3">

                  <h3 className="text-lg font-bold text-slate-900">
                    {item.issueType || item.label}
                  </h3>

                  <span className="rounded-full bg-red-100 px-3 py-1 text-sm font-semibold text-red-700">
                    {item.visualSize || "Detected"}
                  </span>

                </div>

                <p className="mt-2 text-sm text-slate-600">
                  {item.description}
                </p>

                {/* Confidence Bar */}
                <div className="mt-4">
                  <div className="mb-1 flex justify-between text-sm">
                    <span className="text-slate-500">
                      Detection Confidence
                    </span>

                    <span className="font-bold text-teal-700">
                      {confidenceValue.toFixed(1)}%
                    </span>
                  </div>

                  <div className="h-2 overflow-hidden rounded-full bg-slate-200">
                    <div
                      className="h-full rounded-full bg-teal-600"
                      style={{
                        width: `${Math.min(
                          Math.max(confidenceValue, 0),
                          100
                        )}%`
                      }}
                    />
                  </div>
                </div>

                {/* Detection Details */}
                <div className="mt-4 grid grid-cols-1 gap-4 text-sm sm:grid-cols-2">

                  <div>
                    <p className="text-slate-500">
                      Damage Category
                    </p>
                    <p className="font-semibold text-slate-800">
                      {item.category} ({item.label})
                    </p>
                  </div>

                  <div>
                    <p className="text-slate-500">
                      Image Position
                    </p>
                    <p className="font-semibold text-slate-800">
                      {item.position}
                    </p>
                  </div>

                  <div>
                    <p className="text-slate-500">
                      Image Coverage
                    </p>
                    <p className="font-semibold text-slate-800">
                      {item.imageCoveragePercent}%
                    </p>
                  </div>

                  <div>
                    <p className="text-slate-500">
                      Bounding Box Size
                    </p>
                    <p className="font-semibold text-slate-800">
                      {Math.round(item.box.x2 - item.box.x1)} ×{" "}
                      {Math.round(item.box.y2 - item.box.y1)} px
                    </p>
                  </div>

                </div>

                {/* Recommended Action */}
                {item.recommendedAction && (
                  <div className="mt-4 rounded-lg bg-teal-50 p-4">
                    <p className="font-semibold text-teal-800">
                      Recommended Action
                    </p>

                    <p className="mt-1 text-sm text-teal-700">
                      {item.recommendedAction}
                    </p>
                  </div>
                )}

              </div>
            );
          })}

          <p className="text-xs text-slate-500">
            AI detections are preliminary visual estimates.
            Bounding boxes and image coverage do not represent
            actual road dimensions or a certified safety assessment.
            Please verify findings before reporting them.
          </p>

        </div>
      )}

    </div>
  );
}

