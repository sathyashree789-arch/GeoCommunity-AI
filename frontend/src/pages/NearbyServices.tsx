
import { useCallback, useEffect, useState } from "react";
import {
  MapContainer,
  TileLayer,
  CircleMarker,
  Popup,
  useMap
} from "react-leaflet";
import type { LatLngExpression } from "leaflet";
import { Link } from "react-router-dom";
import api from "../services/api";
import { useAppSettings } from "../context/SettingsContext";

type Coordinates = {
  latitude: number;
  longitude: number;
};

type Service = {
  _id: string;
  businessName: string;
  category: string;
  description?: string;
  phone: string;
  address: string;
  location: {
    type: "Point";
    coordinates: [number, number];
  };
  isAvailable: boolean;
  rating?: number;
  distanceKm?: number;
};

const categories = [
  { value: "all", label: "All Services" },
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

const defaultCenter: LatLngExpression = [20.5937, 78.9629];

function RecenterMap({ center }: { center: LatLngExpression }) {
  const map = useMap();

  useEffect(() => {
    map.setView(center, 14);
  }, [center, map]);

  return null;
}

export default function NearbyServices() {
  const { settings, t } = useAppSettings();
  const [location, setLocation] = useState<Coordinates | null>(null);
  const [services, setServices] = useState<Service[]>([]);
  const [category, setCategory] = useState("all");
  const [search, setSearch] = useState("");
  const [radius, setRadius] = useState(10);
  const [loading, setLoading] = useState(false);
  const [locationLoading, setLocationLoading] = useState(false);
  const [error, setError] = useState("");

  const getCurrentLocation = useCallback(() => {
    if (!settings.allowNearbyLocation) {
      setError(t("Automatic location access is disabled in Settings."));
      return;
    }

    if (!navigator.geolocation) {
      setError(t("Geolocation is not supported by this browser."));
      return;
    }

    setLocationLoading(true);
    setError("");

    navigator.geolocation.getCurrentPosition(
      (position) => {
        setLocation({
          latitude: position.coords.latitude,
          longitude: position.coords.longitude
        });
        setLocationLoading(false);
      },
      (geoError) => {
        setLocationLoading(false);

        if (geoError.code === geoError.PERMISSION_DENIED) {
          setError(t("Location permission was denied. Please allow location access."));
        } else if (geoError.code === geoError.TIMEOUT) {
          setError(t("Location request timed out. Please try again."));
        } else {
          setError(t("Unable to get your location."));
        }
      },
      {
        enableHighAccuracy: true,
        timeout: 15000,
        maximumAge: 0
      }
    );
  }, [settings.allowNearbyLocation, t]);

  const fetchServices = useCallback(async () => {
    if (!location) return;

    setLoading(true);
    setError("");

    try {
      const response = await api.get("/services/nearby", {
        params: {
          lat: location.latitude,
          lng: location.longitude,
          radius,
          category,
          search: search.trim()
        }
      });

      setServices(response.data.services || []);
    } catch (err: any) {
      console.error("Nearby services error:", err);

      setServices([]);
      setError(
        err.response?.data?.message ||
        t("Unable to load nearby services. Please check your backend connection.")
      );
    } finally {
      setLoading(false);
    }
  }, [location, radius, category, search, t]);

  useEffect(() => {
    if (settings.allowNearbyLocation) {
      getCurrentLocation();
    } else {
      setLocation(null);
      setServices([]);
      setError(t("Automatic location access is disabled in Settings."));
    }
  }, [getCurrentLocation, settings.allowNearbyLocation, t]);

  useEffect(() => {
    if (location) {
      fetchServices();
    }
  }, [location, fetchServices]);

  const mapCenter: LatLngExpression = location
    ? [location.latitude, location.longitude]
    : defaultCenter;

  return (
    <div className="space-y-6 p-4 md:p-6">
      <div>
        <h1 className="text-2xl font-bold text-gray-900">
          {t("Nearby Community Services")}
        </h1>
        <p className="mt-1 text-sm text-gray-500">
          {t("Find verified infrastructure and public service providers around your location.")}
        </p>
      </div>

      {/* Location */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border bg-white p-4 shadow-sm">
        <div>
          <h2 className="font-semibold text-gray-800">{t("Your current location")}</h2>
          <p className="mt-1 text-sm text-gray-500">
            {location
              ? `${location.latitude.toFixed(5)}, ${location.longitude.toFixed(5)}`
              : t("Location not available")}
          </p>
        </div>

        <button
          onClick={getCurrentLocation}
          disabled={locationLoading || !settings.allowNearbyLocation}
          className="rounded-lg bg-blue-600 px-4 py-2 text-sm font-medium text-white hover:bg-blue-700 disabled:opacity-60"
        >
          {locationLoading ? t("Getting location...") : t("Refresh Location")}
        </button>
      </div>

      {!settings.allowNearbyLocation && (
        <div className="rounded-lg border border-amber-200 bg-amber-50 p-3 text-sm text-amber-800">
          {t("Automatic location access is disabled in Settings")}{" "}
          <Link to="/settings" className="font-semibold underline">
            {t("Update privacy settings")}
          </Link>
          .
        </div>
      )}

      {/* Filters */}
      <div className="grid grid-cols-1 gap-4 rounded-xl border bg-white p-4 shadow-sm md:grid-cols-3">
        <div>
          <label className="mb-2 block text-sm font-medium text-gray-700">
            {t("Service category")}
          </label>

          <select
            value={category}
            onChange={(e) => setCategory(e.target.value)}
            className="w-full rounded-lg border border-gray-300 p-2.5 outline-none focus:border-blue-500"
          >
            {categories.map((item) => (
              <option key={item.value} value={item.value}>
                {t(item.label)}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label className="mb-2 block text-sm font-medium text-gray-700">
            {t("Search services")}
          </label>

          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder={t("Search name, address...")}
            className="w-full rounded-lg border border-gray-300 p-2.5 outline-none focus:border-blue-500"
          />
        </div>

        <div>
          <label className="mb-2 block text-sm font-medium text-gray-700">
            {t("Search radius")}: {radius} km
          </label>

          <input
            type="range"
            min="1"
            max="50"
            value={radius}
            onChange={(e) => setRadius(Number(e.target.value))}
            className="mt-3 w-full"
          />
        </div>

        <div className="md:col-span-3">
          <button
            onClick={fetchServices}
            disabled={!location || loading}
            className="rounded-lg bg-gray-900 px-5 py-2.5 text-sm font-medium text-white hover:bg-gray-800 disabled:opacity-50"
          >
            {loading ? t("Searching...") : t("Find Nearby Services")}
          </button>
        </div>
      </div>

      {/* Error */}
      {error && (
        <div className="rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-700">
          {error}
        </div>
      )}

      {/* Results summary */}
      <div className="flex items-center justify-between">
        <h2 className="text-lg font-semibold text-gray-800">
          {t("Services near you")}
        </h2>
        <span className="rounded-full bg-blue-100 px-3 py-1 text-sm font-medium text-blue-700">
          {services.length} found
        </span>
      </div>

      {/* Map */}
      <div className="overflow-hidden rounded-xl border bg-white shadow-sm">
        <MapContainer
          center={mapCenter}
          zoom={location ? 14 : 5}
          scrollWheelZoom={true}
          style={{ height: "480px", width: "100%" }}
        >
          <RecenterMap center={mapCenter} />

          <TileLayer
            attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
            url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
          />

          {location && (
            <CircleMarker
              center={[location.latitude, location.longitude]}
              radius={10}
              pathOptions={{
                color: "#1d4ed8",
                fillColor: "#3b82f6",
                fillOpacity: 0.9
              }}
            >
              <Popup>Your current location</Popup>
            </CircleMarker>
          )}

          {services.map((service) => {
            const [longitude, latitude] = service.location.coordinates;

            return (
              <CircleMarker
                key={service._id}
                center={[latitude, longitude]}
                radius={8}
                pathOptions={{
                  color: "#15803d",
                  fillColor: "#22c55e",
                  fillOpacity: 0.85
                }}
              >
                <Popup>
                  <div className="min-w-44 space-y-1">
                    <strong>{service.businessName}</strong>
                    <p className="capitalize">
                      {t(service.category.replaceAll("_", " "))}
                    </p>
                    <p>{service.address}</p>
                    <p>
                      {service.distanceKm !== undefined
                        ? `${service.distanceKm} km away`
                        : ""}
                    </p>
                    <p>
                      {service.isAvailable
                        ? t("Available")
                        : t("Currently unavailable")}
                    </p>
                    <a
                      href={`tel:${service.phone}`}
                      className="font-medium text-blue-600"
                    >
                      {t("Call Provider")} {service.phone}
                    </a>
                  </div>
                </Popup>
              </CircleMarker>
            );
          })}
        </MapContainer>
      </div>

      {/* Service cards */}
      <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
        {services.map((service) => (
          <div
            key={service._id}
            className="rounded-xl border bg-white p-4 shadow-sm transition hover:shadow-md"
          >
            <div className="flex items-start justify-between gap-2">
              <div>
                <h3 className="font-semibold text-gray-900">
                  {service.businessName}
                </h3>
                <p className="mt-1 text-sm capitalize text-blue-600">
                  {t(service.category.replaceAll("_", " "))}
                </p>
              </div>

              <span
                className={`rounded-full px-2 py-1 text-xs ${
                  service.isAvailable
                    ? "bg-green-100 text-green-700"
                    : "bg-gray-100 text-gray-600"
                }`}
              >
                {service.isAvailable ? t("Available") : t("Currently unavailable")}
              </span>
            </div>

            <p className="mt-3 text-sm text-gray-600">
              {service.description || "No description provided."}
            </p>

            <p className="mt-2 text-sm text-gray-500">
              {service.address}
            </p>

            <div className="mt-3 flex items-center justify-between">
              <span className="text-sm font-medium text-gray-700">
                {service.distanceKm !== undefined
                  ? `${service.distanceKm} km away`
                  : ""}
              </span>

              <a
                href={`tel:${service.phone}`}
                className="rounded-lg bg-blue-600 px-3 py-2 text-sm font-medium text-white hover:bg-blue-700"
              >
                Call Provider
              </a>
            </div>
          </div>
        ))}
      </div>

      {!loading && location && services.length === 0 && !error && (
        <div className="rounded-xl border bg-white p-8 text-center">
          <h3 className="font-semibold text-gray-800">
            No verified services found
          </h3>
          <p className="mt-2 text-sm text-gray-500">
            {t("Try increasing the search radius or changing the category.")}
          </p>
        </div>
      )}
    </div>
  );
}

