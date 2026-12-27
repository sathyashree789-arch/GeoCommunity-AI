
import { useCallback, useEffect, useMemo, useState } from "react";
import api from "../services/api";

type Report = {
  _id: string;
  title?: string;
  category: string;
  description: string;
  imageUrl?: string;
  horizontalAccuracy?: number | null;
  location?: {
    type?: string;
    coordinates?: number[];
  };
  status: string;
  resolutionNote?: string;
  resolvedAt?: string | null;
  createdAt: string;
};

const statusOptions = [
  "all",
  "reported",
  "under_verification",
  "verified",
  "in_progress",
  "resolved",
  "rejected",
];

const statusLabels: Record<string, string> = {
  reported: "Reported",
  under_verification: "Under Verification",
  verified: "Verified",
  in_progress: "In Progress",
  resolved: "Resolved",
  rejected: "Rejected",
};

const statusColors: Record<string, string> = {
  reported: "bg-blue-100 text-blue-700",
  under_verification: "bg-yellow-100 text-yellow-700",
  verified: "bg-indigo-100 text-indigo-700",
  in_progress: "bg-orange-100 text-orange-700",
  resolved: "bg-green-100 text-green-700",
  rejected: "bg-red-100 text-red-700",
};

const categoryLabels: Record<string, string> = {
  pothole: "Pothole",
  road_damage: "Road Damage",
  streetlight: "Streetlight",
  waste: "Waste Management",
  drainage: "Drainage",
  water: "Water Supply",
  footpath: "Footpath",
  other: "Other",
};

const progressSteps = [
  { value: "reported", label: "Reported" },
  { value: "under_verification", label: "Verification" },
  { value: "verified", label: "Verified" },
  { value: "in_progress", label: "Repair Started" },
  { value: "resolved", label: "Resolved" },
];

function formatDate(date?: string) {
  if (!date) return "Date unavailable";

  const parsedDate = new Date(date);

  if (Number.isNaN(parsedDate.getTime())) {
    return "Date unavailable";
  }

  return parsedDate.toLocaleString("en-IN", {
    day: "numeric",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

function getStatusLabel(status: string) {
  return statusLabels[status] || status.replaceAll("_", " ");
}

function Stat({
  title,
  value,
  color,
}: {
  title: string;
  value: number;
  color: string;
}) {
  return (
    <div className="rounded-xl border border-gray-200 bg-white p-5 shadow-sm">
      <p className="text-sm text-gray-500">{title}</p>
      <p className={`mt-2 text-3xl font-bold ${color}`}>{value}</p>
    </div>
  );
}

function ReportProgress({ status }: { status: string }) {
  if (status === "rejected") {
    return (
      <div className="mt-5 rounded-lg border border-red-200 bg-red-50 p-4">
        <p className="font-semibold text-red-700">
          This report was rejected.
        </p>
        <p className="mt-1 text-sm text-red-600">
          Please contact the administrator if you need more information.
        </p>
      </div>
    );
  }

  const currentIndex = progressSteps.findIndex(
    (step) => step.value === status
  );

  return (
    <div className="mt-6">
      <h4 className="mb-4 text-sm font-semibold text-gray-700">
        Report Progress
      </h4>

      <div className="space-y-4">
        {progressSteps.map((step, index) => {
          const completed = currentIndex >= index;
          const current = currentIndex === index;

          return (
            <div key={step.value} className="flex items-start gap-3">
              <div className="flex flex-col items-center">
                <div
                  className={`flex h-7 w-7 items-center justify-center rounded-full text-xs font-bold ${
                    completed
                      ? "bg-green-600 text-white"
                      : "bg-gray-200 text-gray-500"
                  }`}
                >
                  {completed ? "✓" : index + 1}
                </div>

                {index !== progressSteps.length - 1 && (
                  <div
                    className={`h-6 w-0.5 ${
                      completed ? "bg-green-500" : "bg-gray-200"
                    }`}
                  />
                )}
              </div>

              <div className="-mt-0.5">
                <p
                  className={`text-sm font-medium ${
                    completed ? "text-green-700" : "text-gray-400"
                  }`}
                >
                  {step.label}
                </p>

                {current && (
                  <p className="text-xs text-gray-500">
                    Current status
                  </p>
                )}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}

export default function MyReports() {
  const [reports, setReports] = useState<Report[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState("");

  const [search, setSearch] = useState("");
  const [selectedStatus, setSelectedStatus] = useState("all");

  const fetchReports = useCallback(async (showRefresh = false) => {
    try {
      if (showRefresh) {
        setRefreshing(true);
      } else {
        setLoading(true);
      }

      setError("");

      const response = await api.get("/reports/my");

      if (response.data?.success === false) {
        throw new Error(
          response.data.message || "Unable to fetch your reports."
        );
      }

      setReports(
        Array.isArray(response.data?.reports)
          ? response.data.reports
          : []
      );
    } catch (err: any) {
      console.error("Fetch reports error:", err);

      setError(
        err.response?.data?.message ||
          err.message ||
          "Unable to load your reports. Please try again."
      );
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    fetchReports();
  }, [fetchReports]);

  const filteredReports = useMemo(() => {
    return reports.filter((report) => {
      const matchesStatus =
        selectedStatus === "all" ||
        report.status === selectedStatus;

      const searchText = search.toLowerCase().trim();

      const matchesSearch =
        !searchText ||
        (report.title || "").toLowerCase().includes(searchText) ||
        report.description.toLowerCase().includes(searchText) ||
        report.category.toLowerCase().includes(searchText) ||
        report._id.toLowerCase().includes(searchText);

      return matchesStatus && matchesSearch;
    });
  }, [reports, search, selectedStatus]);

  const stats = useMemo(() => {
    return {
      total: reports.length,
      reported: reports.filter(
        (r) => r.status === "reported"
      ).length,
      inProgress: reports.filter(
        (r) =>
          r.status === "in_progress" ||
          r.status === "under_verification" ||
          r.status === "verified"
      ).length,
      resolved: reports.filter(
        (r) => r.status === "resolved"
      ).length,
      rejected: reports.filter(
        (r) => r.status === "rejected"
      ).length,
    };
  }, [reports]);

  if (loading) {
    return (
      <div className="flex min-h-[60vh] items-center justify-center">
        <div className="text-center">
          <div className="mx-auto h-10 w-10 animate-spin rounded-full border-4 border-blue-600 border-t-transparent" />
          <p className="mt-4 text-gray-600">
            Loading your reports...
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50 p-4 sm:p-6 lg:p-8">
      <div className="mx-auto max-w-7xl">

        {/* Header */}
        <div className="mb-8 flex flex-wrap items-center justify-between gap-4">
          <div>
            <h1 className="text-2xl font-bold text-gray-900 sm:text-3xl">
              My Reports
            </h1>

            <p className="mt-2 text-sm text-gray-500">
              Track the progress of problems you have reported
              in your community.
            </p>
          </div>

          <button
            onClick={() => fetchReports(true)}
            disabled={refreshing}
            className="rounded-lg bg-blue-600 px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-60"
          >
            {refreshing ? "Refreshing..." : "↻ Refresh"}
          </button>
        </div>

        {/* Error */}
        {error && (
          <div className="mb-6 flex flex-wrap items-center justify-between gap-3 rounded-lg border border-red-200 bg-red-50 p-4">
            <p className="text-sm text-red-700">{error}</p>

            <button
              onClick={() => fetchReports()}
              className="text-sm font-semibold text-red-700 underline"
            >
              Try again
            </button>
          </div>
        )}

        {/* Statistics */}
        <div className="mb-8 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-5">
          <Stat
            title="Total Reports"
            value={stats.total}
            color="text-gray-900"
          />

          <Stat
            title="New Reports"
            value={stats.reported}
            color="text-blue-600"
          />

          <Stat
            title="Under Processing"
            value={stats.inProgress}
            color="text-orange-600"
          />

          <Stat
            title="Resolved"
            value={stats.resolved}
            color="text-green-600"
          />

          <Stat
            title="Rejected"
            value={stats.rejected}
            color="text-red-600"
          />
        </div>

        {/* Search and Filter */}
        <div className="mb-6 rounded-xl border border-gray-200 bg-white p-4 shadow-sm">
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            <div>
              <label className="mb-2 block text-sm font-medium text-gray-700">
                Search Reports
              </label>

              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search by title, category or description..."
                className="w-full rounded-lg border border-gray-300 px-4 py-3 text-sm outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
              />
            </div>

            <div>
              <label className="mb-2 block text-sm font-medium text-gray-700">
                Filter by Status
              </label>

              <select
                value={selectedStatus}
                onChange={(e) => setSelectedStatus(e.target.value)}
                className="w-full rounded-lg border border-gray-300 bg-white px-4 py-3 text-sm outline-none focus:border-blue-500"
              >
                {statusOptions.map((status) => (
                  <option key={status} value={status}>
                    {status === "all"
                      ? "All Reports"
                      : getStatusLabel(status)}
                  </option>
                ))}
              </select>
            </div>
          </div>
        </div>

        {/* Reports */}
        <div className="space-y-6">
          {filteredReports.length === 0 ? (
            <div className="rounded-xl border border-gray-200 bg-white p-10 text-center">
              <div className="mb-4 text-5xl">📋</div>

              <h3 className="text-lg font-semibold text-gray-800">
                {reports.length === 0
                  ? "No Reports Yet"
                  : "No Matching Reports"}
              </h3>

              <p className="mt-2 text-sm text-gray-500">
                {reports.length === 0
                  ? "You have not submitted any community reports yet."
                  : "Try changing your search or status filter."}
              </p>

              {(search || selectedStatus !== "all") && (
                <button
                  onClick={() => {
                    setSearch("");
                    setSelectedStatus("all");
                  }}
                  className="mt-4 text-sm font-semibold text-blue-600 hover:underline"
                >
                  Clear Filters
                </button>
              )}
            </div>
          ) : (
            filteredReports.map((report) => {
              const coordinates = report.location?.coordinates;
              const hasCoordinates =
                Array.isArray(coordinates) &&
                coordinates.length >= 2 &&
                Number.isFinite(coordinates[0]) &&
                Number.isFinite(coordinates[1]);

              const longitude = hasCoordinates
                ? coordinates![0]
                : null;

              const latitude = hasCoordinates
                ? coordinates![1]
                : null;

              const mapUrl =
                hasCoordinates
                  ? `https://www.openstreetmap.org/?mlat=${latitude}&mlon=${longitude}#map=17/${latitude}/${longitude}`
                  : null;

              return (
                <article
                  key={report._id}
                  className="overflow-hidden rounded-xl border border-gray-200 bg-white shadow-sm transition hover:shadow-md"
                >
                  <div className="p-5 sm:p-6">

                    {/* Report Header */}
                    <div className="flex flex-wrap items-start justify-between gap-3">
                      <div>
                        <p className="text-xs font-medium uppercase tracking-wide text-gray-400">
                          Report ID: {report._id}
                        </p>

                        <h2 className="mt-2 text-lg font-bold text-gray-900">
                          {report.title ||
                            categoryLabels[report.category] ||
                            report.category}
                        </h2>

                        <p className="mt-1 text-sm text-gray-500">
                          {categoryLabels[report.category] ||
                            report.category}
                        </p>
                      </div>

                      <span
                        className={`rounded-full px-3 py-1.5 text-xs font-semibold ${
                          statusColors[report.status] ||
                          "bg-gray-100 text-gray-700"
                        }`}
                      >
                        {getStatusLabel(report.status)}
                      </span>
                    </div>

                    {/* Report Image and Description */}
                    <div className="mt-5 grid grid-cols-1 gap-5 md:grid-cols-3">
                      {report.imageUrl && (
                        <div className="md:col-span-1">
                          <img
                            src={report.imageUrl}
                            alt="Reported problem"
                            className="h-52 w-full rounded-lg border border-gray-200 object-cover"
                          />
                        </div>
                      )}

                      <div
                        className={
                          report.imageUrl
                            ? "md:col-span-2"
                            : "md:col-span-3"
                        }
                      >
                        <h3 className="text-sm font-semibold text-gray-700">
                          Problem Description
                        </h3>

                        <p className="mt-2 whitespace-pre-wrap text-sm leading-6 text-gray-600">
                          {report.description}
                        </p>

                        <div className="mt-4 space-y-2 text-sm text-gray-500">
                          <p>
                            <span className="font-medium text-gray-700">
                              Submitted:
                            </span>{" "}
                            {formatDate(report.createdAt)}
                          </p>

                          {report.horizontalAccuracy != null && (
                            <p>
                              <span className="font-medium text-gray-700">
                                GPS Accuracy:
                              </span>{" "}
                              ±{report.horizontalAccuracy} metres
                            </p>
                          )}

                          {hasCoordinates && (
                            <p>
                              <span className="font-medium text-gray-700">
                                Location:
                              </span>{" "}
                              {latitude?.toFixed(5)},{" "}
                              {longitude?.toFixed(5)}
                            </p>
                          )}

                          {mapUrl && (
                            <a
                              href={mapUrl}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="inline-block font-semibold text-blue-600 hover:underline"
                            >
                              View Report Location ↗
                            </a>
                          )}
                        </div>
                      </div>
                    </div>

                    {/* Resolved Notification */}
                    {report.status === "resolved" && (
                      <div className="mt-6 rounded-xl border border-green-200 bg-green-50 p-5">
                        <div className="flex items-start gap-3">
                          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-green-600 text-lg text-white">
                            ✓
                          </div>

                          <div>
                            <h3 className="font-bold text-green-800">
                              Your Report Has Been Resolved!
                            </h3>

                            <p className="mt-1 text-sm text-green-700">
                              The administrator has marked this
                              reported problem as resolved.
                            </p>

                            {report.resolvedAt && (
                              <p className="mt-2 text-xs text-green-700">
                                Resolved on:{" "}
                                {formatDate(report.resolvedAt)}
                              </p>
                            )}
                          </div>
                        </div>

                        {report.resolutionNote && (
                          <div className="mt-4 rounded-lg border border-green-200 bg-white p-4">
                            <p className="text-xs font-bold uppercase tracking-wide text-green-800">
                              Administrator's Resolution Note
                            </p>

                            <p className="mt-2 whitespace-pre-wrap text-sm leading-6 text-gray-700">
                              {report.resolutionNote}
                            </p>
                          </div>
                        )}
                      </div>
                    )}

                    {/* Progress */}
                    <ReportProgress status={report.status} />

                  </div>
                </article>
              );
            })
          )}
        </div>

        {/* Footer */}
        {filteredReports.length > 0 && (
          <p className="mt-6 text-center text-sm text-gray-500">
            Showing {filteredReports.length} of {reports.length} reports
          </p>
        )}
      </div>
    </div>
  );
}

