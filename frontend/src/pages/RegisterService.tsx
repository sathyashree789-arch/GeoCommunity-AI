

import { useState } from "react";
import api from "../services/api";
import { useAppSettings } from "../context/SettingsContext";

const categories = [
  { value: "road_maintenance", label: "Road Maintenance" },
  { value: "electrical", label: "Electrical Services" },
  { value: "plumbing", label: "Plumbing" },
  { value: "drainage", label: "Drainage Management" },
  { value: "waste_management", label: "Waste Management" },
  { value: "water_supply", label: "Water Supply" },
  { value: "construction", label: "Construction" },
  { value: "public_infrastructure", label: "Public Infrastructure" },
  { value: "health_services", label: "Health Services" },
  { value: "emergency_services", label: "Emergency Services" },
  { value: "travel_services", label: "Travel Services" },
  { value: "other", label: "Other" }
];

export default function RegisterService() {
  const { t } = useAppSettings();

  const [form, setForm] = useState({
    name: "",
    category: "road_maintenance",
    description: "",
    phone: "",
    address: "",
    latitude: "",
    longitude: ""
  });

  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  function handleChange(
    e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>
  ) {
    setForm({
      ...form,
      [e.target.name]: e.target.value
    });
  }

  function getLocation() {
    if (!navigator.geolocation) {
      setError(t("Geolocation is not supported."));
      return;
    }

    navigator.geolocation.getCurrentPosition(
      (position) => {
        setForm((previous) => ({
          ...previous,
          latitude: String(position.coords.latitude),
          longitude: String(position.coords.longitude)
        }));

        setError("");
      },
      () => {
        setError(t("Unable to get location. Please allow location access."));
      },
      { enableHighAccuracy: true, timeout: 15000 }
    );
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();

    setMessage("");
    setError("");

    if (!localStorage.getItem("geo_token")) {
      setError("Please log in before registering a service.");
      return;
    }

    setLoading(true);

    try {
      const response = await api.post("/services", {
        ...form,
        businessName: form.name.trim(),
        latitude: Number(form.latitude),
        longitude: Number(form.longitude),
        isAvailable: true
      });

      setMessage(
        response.data.message ||
        t("Your service registration was submitted successfully.")
      );

      setForm({
        name: "",
        category: "road_maintenance",
        description: "",
        phone: "",
        address: "",
        latitude: "",
        longitude: ""
      });

    } catch (err: any) {
      setError(
        err.response?.data?.message ||
        t("Unable to submit your service registration.")
      );
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="mx-auto max-w-3xl space-y-6 p-6">
      <div>
        <h1 className="text-2xl font-bold text-gray-900">
          {t("Register Your Service")}
        </h1>

        <p className="mt-2 text-gray-500">
          {t("Register your local service and help your community find reliable service providers.")}
        </p>
      </div>

      <form
        onSubmit={handleSubmit}
        className="space-y-5 rounded-xl border bg-white p-6 shadow-sm"
      >
        <div>
          <label className="mb-2 block text-sm font-medium">
            {t("Business / Provider Name")}
          </label>

          <input
            name="name"
            value={form.name}
            onChange={handleChange}
            required
            className="w-full rounded-lg border p-3"
            placeholder={t("Enter your service name")}
          />
        </div>

        <div>
          <label className="mb-2 block text-sm font-medium">
            {t("Service Category")}
          </label>

          <select
            name="category"
            value={form.category}
            onChange={handleChange}
            className="w-full rounded-lg border p-3"
          >
            {categories.map((category) => (
              <option key={category.value} value={category.value}>
                {t(category.label)}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label className="mb-2 block text-sm font-medium">
            {t("Phone Number")}
          </label>

          <input
            name="phone"
            value={form.phone}
            onChange={handleChange}
            required
            type="tel"
            className="w-full rounded-lg border p-3"
            placeholder={t("Enter contact number")}
          />
        </div>

        <div>
          <label className="mb-2 block text-sm font-medium">
            {t("Business Address")}
          </label>

          <textarea
            name="address"
            value={form.address}
            onChange={handleChange}
            required
            rows={3}
            className="w-full rounded-lg border p-3"
            placeholder={t("Enter complete service address")}
          />
        </div>

        <div>
          <label className="mb-2 block text-sm font-medium">
            {t("Description")}
          </label>

          <textarea
            name="description"
            value={form.description}
            onChange={handleChange}
            required
            rows={3}
            className="w-full rounded-lg border p-3"
            placeholder={t("Describe your services")}
          />
        </div>

        <div className="rounded-lg border bg-gray-50 p-4">
          <h3 className="font-semibold text-gray-800">
            {t("Service Location")}
          </h3>

          <p className="mt-1 text-sm text-gray-500">
            {t("Use GPS to capture your service location.")}
          </p>

          <button
            type="button"
            onClick={getLocation}
            className="mt-3 rounded-lg bg-blue-600 px-4 py-2 text-sm text-white hover:bg-blue-700"
          >
            {t("Get Current Location")}
          </button>

          <div className="mt-3 grid grid-cols-1 gap-3 md:grid-cols-2">
            <input
              name="latitude"
              value={form.latitude}
              onChange={handleChange}
              type="number"
              step="any"
              required
              placeholder={t("Latitude")}
              className="rounded-lg border p-3"
            />

            <input
              name="longitude"
              value={form.longitude}
              onChange={handleChange}
              type="number"
              step="any"
              required
              placeholder={t("Longitude")}
              className="rounded-lg border p-3"
            />
          </div>
        </div>

        {error && (
          <p className="rounded-lg bg-red-50 p-3 text-sm text-red-700">
            {error}
          </p>
        )}

        {message && (
          <p className="rounded-lg bg-green-50 p-3 text-sm text-green-700">
            {message}
          </p>
        )}

        <button
          type="submit"
          disabled={loading}
          className="w-full rounded-lg bg-blue-600 p-3 font-semibold text-white hover:bg-blue-700 disabled:opacity-50"
        >
          {loading ? t("Submitting...") : t("Submit for Verification")}
        </button>
      </form>
    </div>
  );
}
