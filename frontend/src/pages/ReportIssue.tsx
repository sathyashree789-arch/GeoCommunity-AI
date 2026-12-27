import { useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import api from "../services/api";

const categories = [
  { value: "pothole", label: "Pothole" },
  { value: "road_damage", label: "Road Damage" },
  { value: "streetlight", label: "Streetlight" },
  { value: "waste", label: "Waste" },
  { value: "drainage", label: "Drainage" },
  { value: "water", label: "Water Problem" },
  { value: "footpath", label: "Footpath Damage" },
  { value: "other", label: "Other" }
];

const ALLOWED_IMAGE_TYPES = ["image/jpeg", "image/png", "image/webp"];
const MAX_IMAGE_SIZE = 5 * 1024 * 1024;

export default function ReportIssue() {
  const [category, setCategory] = useState("pothole");
  const [description, setDescription] = useState("");
  const [latitude, setLatitude] = useState("");
  const [longitude, setLongitude] = useState("");
  const [accuracy, setAccuracy] = useState<number | null>(null);
  const [image, setImage] = useState<File | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [statusMessage, setStatusMessage] = useState("");
  const [errorMessage, setErrorMessage] = useState("");
  const [locating, setLocating] = useState(false);
  const [loading, setLoading] = useState(false);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const isLoggedIn = Boolean(localStorage.getItem("geo_token"));

  useEffect(() => {
    if (!image) {
      setPreviewUrl(null);
      return;
    }

    const url = URL.createObjectURL(image);
    setPreviewUrl(url);

    return () => {
      URL.revokeObjectURL(url);
    };
  }, [image]);

  function getCurrentPosition(): Promise<GeolocationPosition> {
    return new Promise((resolve, reject) => {
      if (!navigator.geolocation) {
        reject(new Error("GPS is not supported by this browser."));
        return;
      }

      navigator.geolocation.getCurrentPosition(resolve, reject, {
        enableHighAccuracy: true,
        timeout: 20000,
        maximumAge: 0
      });
    });
  }

  function formatLocationError(error: any): string {
    if (error?.code === 1) {
      return "Location permission denied. Please allow access or enter coordinates manually.";
    }
    if (error?.code === 2) {
      return "Unable to determine your location. Please try again or enter coordinates manually.";
    }
    if (error?.code === 3) {
      return "GPS request timed out. Please try again or enter coordinates manually.";
    }
    return error?.message || "Unable to fetch GPS location.";
  }

  async function handleGetLocation() {
    setErrorMessage("");
    setStatusMessage("Getting your GPS location...");

    try {
      setLocating(true);
      const position = await getCurrentPosition();
      setLatitude(String(position.coords.latitude));
      setLongitude(String(position.coords.longitude));
      setAccuracy(position.coords.accuracy ?? null);
      setStatusMessage("Location captured successfully.");
    } catch (error: any) {
      setStatusMessage("");
      setErrorMessage(formatLocationError(error));
    } finally {
      setLocating(false);
    }
  }

  function handleImageChange(e: React.ChangeEvent<HTMLInputElement>) {
    setErrorMessage("");
    const file = e.target.files?.[0] || null;

    if (!file) {
      setImage(null);
      return;
    }

    if (!ALLOWED_IMAGE_TYPES.includes(file.type)) {
      setErrorMessage("Choose a JPG, PNG, or WEBP image.");
      e.target.value = "";
      return;
    }

    if (file.size > MAX_IMAGE_SIZE) {
      setErrorMessage("Image size must be below 5 MB.");
      e.target.value = "";
      return;
    }

    setImage(file);
  }

  function clearImage() {
    setImage(null);
    if (fileInputRef.current) {
      fileInputRef.current.value = "";
    }
  }

  async function submitReport(e: React.FormEvent) {
    e.preventDefault();
    setStatusMessage("");
    setErrorMessage("");

    if (!localStorage.getItem("geo_token")) {
      setErrorMessage("Please sign in before submitting a report.");
      return;
    }

    if (!description.trim()) {
      setErrorMessage("Please enter a description of the issue.");
      return;
    }

    try {
      setLoading(true);

      // 1. Resolve coordinates (use entered coords, or capture via GPS)
      let lat = latitude.trim() === "" ? NaN : Number(latitude);
      let lng = longitude.trim() === "" ? NaN : Number(longitude);
      let horizontalAccuracy: number | null = accuracy;

      if (!Number.isFinite(lat) || !Number.isFinite(lng)) {
        setStatusMessage("Getting your GPS location...");
        const position = await getCurrentPosition();
        lat = position.coords.latitude;
        lng = position.coords.longitude;
        horizontalAccuracy = position.coords.accuracy ?? null;
        setLatitude(String(lat));
        setLongitude(String(lng));
        setAccuracy(horizontalAccuracy);
      }

      if (Math.abs(lat) > 90 || Math.abs(lng) > 180) {
        setStatusMessage("");
        setErrorMessage(
          "Latitude must be between -90 and 90, and longitude between -180 and 180."
        );
        return;
      }

      // 2. Upload image to Cloudinary (if provided)
      let imageUrl = "";

      if (image) {
        setStatusMessage("Uploading image...");

        const formData = new FormData();
        formData.append("image", image);

        const uploadResponse = await api.post("/uploads", formData);
        imageUrl = uploadResponse.data?.imageUrl || "";
      }

      // 3. Save report in MongoDB
      setStatusMessage("Submitting your report...");

      const response = await api.post("/reports", {
        category,
        description: description.trim(),
        latitude: lat,
        longitude: lng,
        horizontalAccuracy,
        imageUrl
      });

      setStatusMessage(
        response.data?.message || "Report submitted successfully!"
      );

      // Reset form
      setCategory("pothole");
      setDescription("");
      setLatitude("");
      setLongitude("");
      setAccuracy(null);
      clearImage();
    } catch (error: any) {
      console.error("Report submission error:", error);
      setStatusMessage("");

      if (error?.code === 1 || error?.code === 2 || error?.code === 3) {
        setErrorMessage(formatLocationError(error));
      } else if (error?.response?.status === 401) {
        setErrorMessage(
          "Your session has expired or you are not signed in. Please sign in again."
        );
      } else {
        setErrorMessage(
          error?.response?.data?.message ||
            error?.message ||
            "Unable to submit report. Please try again."
        );
      }
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-900">
          Report Infrastructure Issue
        </h1>
        <p className="mt-2 text-slate-500">
          Help improve your community by reporting infrastructure problems with
          location details and an optional photo.
        </p>
      </div>

      {!isLoggedIn && (
        <div className="rounded-xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-800">
          You need to be signed in to submit a report.{" "}
          <Link to="/login" className="font-semibold underline">
            Sign in here
          </Link>
          .
        </div>
      )}

      <form
        onSubmit={submitReport}
        className="space-y-5 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm"
      >
        <div>
          <label
            htmlFor="category"
            className="mb-2 block text-sm font-medium text-slate-700"
          >
            Issue Category
          </label>
          <select
            id="category"
            value={category}
            onChange={(e) => setCategory(e.target.value)}
            disabled={loading}
            className="w-full rounded-lg border border-slate-300 bg-white p-3 outline-none focus:border-teal-500"
          >
            {categories.map((item) => (
              <option key={item.value} value={item.value}>
                {item.label}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label
            htmlFor="description"
            className="mb-2 block text-sm font-medium text-slate-700"
          >
            Description
          </label>
          <textarea
            id="description"
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder="Describe the issue and its exact surroundings..."
            rows={5}
            maxLength={1000}
            disabled={loading}
            required
            className="w-full rounded-lg border border-slate-300 p-3 outline-none focus:border-teal-500"
          />
          <p className="mt-1 text-right text-xs text-slate-400">
            {description.length}/1000
          </p>
        </div>

        <div className="rounded-xl border border-slate-200 bg-slate-50 p-4 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h3 className="font-semibold text-slate-800">Issue Location</h3>
              <p className="text-sm text-slate-500">
                Use GPS to capture your location automatically, or enter
                coordinates manually.
              </p>
            </div>
            <button
              type="button"
              onClick={handleGetLocation}
              disabled={loading || locating}
              className="rounded-lg bg-teal-600 px-4 py-2 text-sm font-medium text-white transition hover:bg-teal-700 disabled:opacity-50"
            >
              {locating ? "Locating..." : "Get Current Location"}
            </button>
          </div>

          <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
            <input
              type="number"
              step="any"
              placeholder="Latitude (e.g. 13.0827)"
              value={latitude}
              onChange={(e) => {
                setLatitude(e.target.value);
                setAccuracy(null);
              }}
              disabled={loading}
              className="rounded-lg border border-slate-300 bg-white p-3 outline-none focus:border-teal-500"
            />
            <input
              type="number"
              step="any"
              placeholder="Longitude (e.g. 80.2707)"
              value={longitude}
              onChange={(e) => {
                setLongitude(e.target.value);
                setAccuracy(null);
              }}
              disabled={loading}
              className="rounded-lg border border-slate-300 bg-white p-3 outline-none focus:border-teal-500"
            />
          </div>

          {accuracy !== null && (
            <p className="text-xs text-slate-500">
              GPS accuracy: ±{Math.round(accuracy)} m
            </p>
          )}
        </div>

        <div>
          <label
            htmlFor="report-image"
            className="mb-2 block text-sm font-medium text-slate-700"
          >
            Upload Issue Image (Optional)
          </label>
          <input
            ref={fileInputRef}
            id="report-image"
            type="file"
            accept="image/jpeg,image/png,image/webp"
            onChange={handleImageChange}
            disabled={loading}
            className="block w-full text-sm text-slate-600 file:mr-4 file:rounded-lg file:border-0 file:bg-slate-100 file:px-4 file:py-2 file:text-sm file:font-medium file:text-slate-700 hover:file:bg-slate-200"
          />
          <p className="mt-1 text-xs text-slate-400">
            JPG, PNG, or WEBP up to 5 MB.
          </p>

          {image && previewUrl && (
            <div className="mt-3 flex items-start gap-4 rounded-lg border border-slate-200 bg-slate-50 p-3">
              <img
                src={previewUrl}
                alt="Selected issue preview"
                className="h-24 w-24 rounded-lg object-cover"
              />
              <div className="flex-1 min-w-0">
                <p className="truncate text-sm font-medium text-slate-700">
                  {image.name}
                </p>
                <p className="text-xs text-slate-500">
                  {(image.size / 1024).toFixed(1)} KB
                </p>
                <button
                  type="button"
                  onClick={clearImage}
                  disabled={loading}
                  className="mt-2 text-xs font-medium text-red-600 hover:underline"
                >
                  Remove image
                </button>
              </div>
            </div>
          )}
        </div>

        {errorMessage && (
          <p
            role="alert"
            className="rounded-lg bg-red-50 p-3 text-sm text-red-700"
          >
            {errorMessage}
          </p>
        )}

        {statusMessage && (
          <p
            role="status"
            className="rounded-lg bg-teal-50 p-3 text-sm text-teal-800"
          >
            {statusMessage}
          </p>
        )}

        <button
          type="submit"
          disabled={loading || !description.trim()}
          className="w-full rounded-lg bg-teal-600 px-4 py-3 font-semibold text-white transition hover:bg-teal-700 disabled:opacity-50"
        >
          {loading
            ? "Please wait..."
            : latitude && longitude
              ? "Submit Report"
              : "Get GPS and Submit Report"}
        </button>
      </form>
    </div>
  );
}
