
import { useState, type FormEvent } from "react";
import { useNavigate } from "react-router-dom";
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

export default function ServiceProviderRegister() {
  const navigate = useNavigate();
  const { t } = useAppSettings();

  const [form, setForm] = useState({
    businessName: "",
    description: "",
    category: "road_maintenance",
    phone: "",
    address: "",
    latitude: "",
    longitude: "",
    serviceAreas: "",
    experienceYears: "0"
  });

  const [loading, setLoading] = useState(false);
  const [locationLoading, setLocationLoading] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const handleChange = (
    event: React.ChangeEvent<
      HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement
    >
  ) => {
    const { name, value } = event.target;

    setForm((previous) => ({
      ...previous,
      [name]: value
    }));
  };

  const getCurrentLocation = () => {
    if (!navigator.geolocation) {
      setError(t("Geolocation is not supported by your browser."));
      return;
    }

    setLocationLoading(true);
    setError("");

    navigator.geolocation.getCurrentPosition(
      (position) => {
        setForm((previous) => ({
          ...previous,
          latitude: position.coords.latitude.toString(),
          longitude: position.coords.longitude.toString()
        }));

        setLocationLoading(false);
      },
      () => {
        setError(
          t("Unable to get your location. Please enter coordinates manually.")
        );
        setLocationLoading(false);
      },
      {
        enableHighAccuracy: true,
        timeout: 15000
      }
    );
  };

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();

    setError("");
    setSuccess("");

    if (!form.latitude || !form.longitude) {
      setError(t("Please provide your business location."));
      return;
    }

    if (!/^[0-9+\-\s]{10,15}$/.test(form.phone.trim())) {
      setError(t("Please enter a valid phone number."));
      return;
    }

    try {
      setLoading(true);

      const payload = {
        businessName: form.businessName.trim(),
        description: form.description.trim(),
        category: form.category,
        phone: form.phone.trim(),
        address: form.address.trim(),
        latitude: Number(form.latitude),
        longitude: Number(form.longitude),
        serviceAreas: form.serviceAreas
          .split(",")
          .map((area) => area.trim())
          .filter(Boolean),
        experienceYears: Number(form.experienceYears)
      };

      const response = await api.post("/services", payload);

      setSuccess(
        response.data.message ||
        t("Your application has been submitted successfully.")
      );

      setTimeout(() => {
        navigate("/service-provider-status");
      }, 1500);

    } catch (err: any) {
      console.error("Provider registration error:", err);

      setError(
        err.response?.data?.message ||
        t("Unable to submit your application. Please try again.")
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-slate-50 px-4 py-10">
      <div className="mx-auto max-w-4xl">

        <div className="mb-8">
          <p className="text-sm font-semibold uppercase tracking-wide text-teal-600">
            GeoCommunity AI
          </p>

          <h1 className="mt-2 text-3xl font-bold text-slate-900">
            {t("Become a Service Provider")}
          </h1>

          <p className="mt-3 text-slate-600">
            {t("Register your business to help your community solve infrastructure and public service problems.")}
          </p>
        </div>

        <form
          onSubmit={handleSubmit}
          className="space-y-7 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm md:p-8"
        >

          {/* Business Information */}
          <section>
            <h2 className="mb-5 text-xl font-bold text-slate-800">
              {t("Business Information")}
            </h2>

            <div className="grid gap-5 md:grid-cols-2">

              <div className="md:col-span-2">
                <label className="mb-2 block text-sm font-semibold text-slate-700">
                  {t("Business Name")} *
                </label>

                <input
                  name="businessName"
                  value={form.businessName}
                  onChange={handleChange}
                  required
                  maxLength={120}
                  placeholder={t("Enter your business name")}
                  className="w-full rounded-lg border border-slate-300 p-3 outline-none focus:border-teal-500 focus:ring-2 focus:ring-teal-100"
                />
              </div>

              <div>
                <label className="mb-2 block text-sm font-semibold text-slate-700">
                  {t("Service Category")} *
                </label>

                <select
                  name="category"
                  value={form.category}
                  onChange={handleChange}
                  className="w-full rounded-lg border border-slate-300 bg-white p-3 outline-none focus:border-teal-500"
                >
                  {categories.map((category) => (
                    <option key={category.value} value={category.value}>
                      {t(category.label)}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="mb-2 block text-sm font-semibold text-slate-700">
                  {t("Phone Number")} *
                </label>

                <input
                  name="phone"
                  type="tel"
                  value={form.phone}
                  onChange={handleChange}
                  required
                  placeholder={t("Enter contact number")}
                  className="w-full rounded-lg border border-slate-300 p-3 outline-none focus:border-teal-500"
                />
              </div>

              <div className="md:col-span-2">
                <label className="mb-2 block text-sm font-semibold text-slate-700">
                  {t("Business Description")} *
                </label>

                <textarea
                  name="description"
                  value={form.description}
                  onChange={handleChange}
                  required
                  maxLength={1000}
                  rows={4}
                  placeholder={t("Describe the services your business provides...")}
                  className="w-full resize-y rounded-lg border border-slate-300 p-3 outline-none focus:border-teal-500"
                />
                <p className="mt-1 text-right text-xs text-slate-400">
                  {form.description.length}/1000
                </p>
              </div>

              <div>
                <label className="mb-2 block text-sm font-semibold text-slate-700">
                  {t("Years of Experience")}
                </label>

                <input
                  name="experienceYears"
                  type="number"
                  min="0"
                  max="100"
                  value={form.experienceYears}
                  onChange={handleChange}
                  className="w-full rounded-lg border border-slate-300 p-3 outline-none focus:border-teal-500"
                />
              </div>

              <div>
                <label className="mb-2 block text-sm font-semibold text-slate-700">
                  {t("Service Areas")}
                </label>

                <input
                  name="serviceAreas"
                  value={form.serviceAreas}
                  onChange={handleChange}
                  placeholder={t("Chennai, Tambaram, Velachery")}
                  className="w-full rounded-lg border border-slate-300 p-3 outline-none focus:border-teal-500"
                />

                <p className="mt-1 text-xs text-slate-400">
                  {t("Separate multiple areas with commas.")}
                </p>
              </div>

            </div>
          </section>

          <div className="border-t border-slate-200" />

          {/* Location */}
          <section>
            <h2 className="mb-2 text-xl font-bold text-slate-800">
              {t("Business Location")}
            </h2>

            <p className="mb-5 text-sm text-slate-500">
              {t("Your location helps residents discover nearby services.")}
            </p>

            <div className="space-y-5">

              <div>
                <label className="mb-2 block text-sm font-semibold text-slate-700">
                  {t("Business Address")} *
                </label>

                <textarea
                  name="address"
                  value={form.address}
                  onChange={handleChange}
                  required
                  rows={2}
                  placeholder={t("Enter your complete business address")}
                  className="w-full rounded-lg border border-slate-300 p-3 outline-none focus:border-teal-500"
                />
              </div>

              <button
                type="button"
                onClick={getCurrentLocation}
                disabled={locationLoading}
                className="rounded-lg border border-teal-600 px-4 py-3 font-semibold text-teal-700 hover:bg-teal-50 disabled:opacity-50"
              >
                {locationLoading
                  ? t("Getting Location...")
                  : t("Use My Current Location")}
              </button>

              <div className="grid gap-5 md:grid-cols-2">

                <div>
                  <label className="mb-2 block text-sm font-semibold text-slate-700">
                    {t("Latitude")} *
                  </label>

                  <input
                    name="latitude"
                    type="number"
                    step="any"
                    min="-90"
                    max="90"
                    value={form.latitude}
                    onChange={handleChange}
                    required
                    placeholder={t("e.g. 13.0827")}
                    className="w-full rounded-lg border border-slate-300 p-3 outline-none focus:border-teal-500"
                  />
                </div>

                <div>
                  <label className="mb-2 block text-sm font-semibold text-slate-700">
                    {t("Longitude")} *
                  </label>

                  <input
                    name="longitude"
                    type="number"
                    step="any"
                    min="-180"
                    max="180"
                    value={form.longitude}
                    onChange={handleChange}
                    required
                    placeholder={t("e.g. 80.2707")}
                    className="w-full rounded-lg border border-slate-300 p-3 outline-none focus:border-teal-500"
                  />
                </div>

              </div>
            </div>
          </section>

          {/* Messages */}
          {error && (
            <div className="rounded-lg border border-red-200 bg-red-50 p-4 text-sm text-red-700">
              {error}
            </div>
          )}

          {success && (
            <div className="rounded-lg border border-green-200 bg-green-50 p-4 text-sm text-green-700">
              {success}
            </div>
          )}

          {/* Submit */}
          <div className="border-t border-slate-200 pt-6">

            <p className="mb-4 text-sm text-slate-500">
              {t("Your application will be reviewed by a GeoCommunity administrator before your business appears in the public service directory.")}
            </p>

            <button
              type="submit"
              disabled={loading}
              className="w-full rounded-xl bg-teal-600 px-6 py-4 font-bold text-white transition hover:bg-teal-700 disabled:cursor-not-allowed disabled:opacity-50"
            >
              {loading
                ? t("Submitting Application...")
                : t("Submit Provider Application")}
            </button>

          </div>

        </form>
      </div>
    </div>
  );
}
