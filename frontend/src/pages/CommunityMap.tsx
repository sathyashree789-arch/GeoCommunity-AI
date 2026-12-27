
import { useState } from "react";

import {
  MapContainer,
  TileLayer,
  Marker,
  Popup,
  useMapEvents
} from "react-leaflet";

import L from "leaflet";
import "leaflet/dist/leaflet.css";
import { useAppSettings } from "../context/SettingsContext";

const issues = [
  {
    id: 1,
    title: "Road damage",
    category: "Road",
    latitude: 13.0827,
    longitude: 80.2707,
    status: "Pending"
  },
  {
    id: 2,
    title: "Streetlight issue",
    category: "Electricity",
    latitude: 13.0500,
    longitude: 80.2121,
    status: "In Progress"
  },
  {
    id: 3,
    title: "Waste accumulation",
    category: "Waste",
    latitude: 13.0067,
    longitude: 80.2206,
    status: "Resolved"
  }
];

const defaultIcon = new L.Icon({
  iconUrl:
    "https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon.png",

  iconRetinaUrl:
    "https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon-2x.png",

  shadowUrl:
    "https://unpkg.com/leaflet@1.9.4/dist/images/marker-shadow.png",

  iconSize: [25, 41],
  iconAnchor: [12, 41]
});

function LocationSelector({
  onSelect
}: {
  onSelect: (lat: number, lng: number) => void
}) {
  useMapEvents({
    click(event) {
      onSelect(
        event.latlng.lat,
        event.latlng.lng
      );
    }
  });

  return null;
}
export function getUserLocation() {

  return new Promise<GeolocationPosition>(
    (resolve, reject) => {

      if (!navigator.geolocation) {
        reject(new Error("Geolocation unavailable"));
        return;
      }

      navigator.geolocation.getCurrentPosition(
        resolve,
        reject,
        {
          enableHighAccuracy: true,
          timeout: 10000
        }
      );

    }
  );
}



export default function CommunityMap() {
  const { t } = useAppSettings();

  const [selectedLocation, setSelectedLocation] =
    useState<[number, number] | null>(null);

  const [category, setCategory] = useState("All");

  const filteredIssues = issues.filter((issue) => {
    return category === "All" ||
      issue.category === category;
  });

  return (
    <div className="space-y-5">

      <div>
        <h2 className="text-2xl font-bold">
          {t("Community Map")}
        </h2>

        <p className="text-slate-500 mt-2">
          {t("Explore infrastructure reports around your community.")}
        </p>
      </div>

      <select
        value={category}
        onChange={(e) => setCategory(e.target.value)}
        className="border border-slate-300 rounded-lg p-3 bg-white"
      >
        <option value="All">{t("All Categories")}</option>
        <option value="Road">{t("Road")}</option>
        <option value="Electricity">{t("Electricity")}</option>
        <option value="Waste">{t("Waste")}</option>
      </select>

      <div className="h-[550px] rounded-2xl overflow-hidden border">

        <MapContainer
          center={[13.0827, 80.2707]}
          zoom={12}
          scrollWheelZoom={true}
          className="h-full w-full"
        >

          <TileLayer
            attribution='&copy; OpenStreetMap contributors'
            url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
          />

          <LocationSelector
            onSelect={(lat, lng) =>
              setSelectedLocation([lat, lng])
            }
          />

          {filteredIssues.map((issue) => (

            <Marker
              key={issue.id}
              position={[
                issue.latitude,
                issue.longitude
              ]}
              icon={defaultIcon}
            >

              <Popup>
                <strong>{issue.title}</strong>
                <p>{t("Category")}: {t(issue.category)}</p>
                <p>{t("Status")}: {t(issue.status)}</p>
              </Popup>

            </Marker>

          ))}

          {selectedLocation && (
            <Marker
              position={selectedLocation}
              icon={defaultIcon}
            >
              <Popup>
                {t("Selected location")}
                <br />
                {selectedLocation[0].toFixed(5)},
                {selectedLocation[1].toFixed(5)}
              </Popup>
            </Marker>
          )}

        </MapContainer>

      </div>

      {selectedLocation && (
        <div className="bg-white rounded-xl border p-4">
          <p className="font-semibold">
            {t("Selected coordinates")}
          </p>

          <p className="text-sm text-slate-500 mt-2">
            {t("Latitude")}: {selectedLocation[0]}
          </p>

          <p className="text-sm text-slate-500">
            {t("Longitude")}: {selectedLocation[1]}
          </p>
        </div>
      )}

    </div>
  );
}

