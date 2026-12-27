
import { useCallback, useEffect, useState } from "react";
import api from "../services/api";

type Provider = {
  _id: string;
  businessName: string;
  category: string;
  description?: string;
  phone: string;
  address: string;
  location?: {
    coordinates: [number, number];
  };
  createdAt?: string;
};

type Resident = {
  _id: string;
  name: string;
  email: string;
};

type Report = {
  _id: string;
  title?: string;
  category: string;
  description: string;
  imageUrl?: string;
  horizontalAccuracy?: number | null;

  location: {
    type: string;
    coordinates: number[];
  };

  status: string;
  reportedBy?: {
    name?: string;
    email?: string;
  };
  resolutionNote?: string;
  resolvedAt?: string | null;
  createdAt: string;
};

const statuses = [
  "reported",
  "under_verification",
  "verified",
  "in_progress",
  "resolved",
  "rejected"
];

const statusLabels: Record<string, string> = {
  reported: "Reported",
  under_verification: "Under Verification",
  verified: "Verified",
  in_progress: "In Progress",
  resolved: "Resolved",
  rejected: "Rejected"
};

function statusColor(status: string) {
  switch (status) {
    case "resolved":
      return "bg-green-100 text-green-700";
    case "in_progress":
      return "bg-blue-100 text-blue-700";
    case "verified":
      return "bg-purple-100 text-purple-700";
    case "rejected":
      return "bg-red-100 text-red-700";
    default:
      return "bg-yellow-100 text-yellow-700";
  }
}

export default function AdminDashboard() {
  const [providers, setProviders] = useState<Provider[]>([]);
  const [serviceProviders, setServiceProviders] = useState<Provider[]>([]);
  const [residents, setResidents] = useState<Resident[]>([]);
  const [reports, setReports] = useState<Report[]>([]);

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");

  const [selectedStatuses, setSelectedStatuses] =
    useState<Record<string, string>>({});

  const [resolutionNotes, setResolutionNotes] =
    useState<Record<string, string>>({});

  const [savingReport, setSavingReport] = useState("");
  const [deletingProvider, setDeletingProvider] = useState("");
  const [promotingResident, setPromotingResident] = useState("");

  const fetchDashboard = useCallback(async () => {
    try {
      setLoading(true);
      setError("");

      const [
        providerResponse,
        reportResponse,
        serviceProviderResponse,
        residentResponse
      ] =
        await Promise.all([
          api.get("/services/pending"),
          api.get("/reports"),
          api.get("/service-providers"),
          api.get("/auth/residents")
        ]);

      setProviders(providerResponse.data.services || []);
      setServiceProviders(serviceProviderResponse.data.providers || []);
      setResidents(residentResponse.data.residents || []);
      setReports(reportResponse.data.reports || []);

    } catch (err: any) {
      setError(
        err.response?.data?.message ||
        "Unable to load administrator dashboard."
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchDashboard();
  }, [fetchDashboard]);

  async function handleDecision(
    id: string,
    decision: "verify" | "reject"
  ) {
    const confirmed = window.confirm(
      decision === "verify"
        ? "Approve this service provider?"
        : "Reject this pending registration?"
    );

    if (!confirmed) return;

    try {
      setError("");
      setMessage("");

      const response = await api.patch(
        `/services/${id}/${decision}`
      );

      setMessage(response.data.message);
      await fetchDashboard();

    } catch (err: any) {
      setError(
        err.response?.data?.message ||
        "Unable to process registration."
      );
    }
  }

  async function handleRemoveProvider(provider: Provider) {
    const confirmed = window.confirm(
      `Permanently remove "${provider.businessName}" from the service directory? This cannot be undone.`
    );

    if (!confirmed) return;

    try {
      setDeletingProvider(provider._id);
      setError("");
      setMessage("");

      const response = await api.delete(
        `/service-providers/${provider._id}`
      );

      setMessage(response.data.message);
      await fetchDashboard();
    } catch (err: any) {
      setError(
        err.response?.data?.message ||
        "Unable to remove service provider."
      );
    } finally {
      setDeletingProvider("");
    }
  }

  async function handlePromoteResident(resident: Resident) {
    const confirmed = window.confirm(
      `Grant administrator access to ${resident.name} (${resident.email})?`
    );

    if (!confirmed) return;

    try {
      setPromotingResident(resident._id);
      setError("");
      setMessage("");

      const response = await api.patch(
        `/auth/residents/${resident._id}/promote`
      );

      setMessage(response.data.message);
      await fetchDashboard();
    } catch (err: any) {
      setError(
        err.response?.data?.message ||
        "Unable to grant administrator access."
      );
    } finally {
      setPromotingResident("");
    }
  }

  async function handleReportUpdate(report: Report) {
    const newStatus =
      selectedStatuses[report._id] || report.status;

    const resolutionNote =
      resolutionNotes[report._id] || "";

    if (
      newStatus === "resolved" &&
      !resolutionNote.trim()
    ) {
      setError(
        "Please enter a resolution note before marking the report as resolved."
      );
      return;
    }

    const confirmed = window.confirm(
      `Update this report to "${statusLabels[newStatus]}"?`
    );

    if (!confirmed) return;

    try {
      setSavingReport(report._id);
      setError("");
      setMessage("");

      const response = await api.patch(
        `/reports/${report._id}/status`,
        {
          status: newStatus,
          resolutionNote
        }
      );

      setMessage(response.data.message);

      await fetchDashboard();

    } catch (err: any) {
      setError(
        err.response?.data?.message ||
        "Unable to update report."
      );
    } finally {
      setSavingReport("");
    }
  }

  const totalReports = reports.length;
  const pendingReports = reports.filter(
    (report) =>
      ["reported", "under_verification", "verified"].includes(
        report.status
      )
  ).length;

  const progressReports = reports.filter(
    (report) => report.status === "in_progress"
  ).length;

  const resolvedReports = reports.filter(
    (report) => report.status === "resolved"
  ).length;

  if (loading) {
    return (
      <div className="p-8 text-center text-gray-600">
        Loading administrator dashboard...
      </div>
    );
  }

  return (
    <div className="space-y-8 p-4 md:p-6">
      <div>
        <h1 className="text-2xl font-bold text-gray-900">
          Administrator Dashboard
        </h1>
        <p className="mt-2 text-gray-500">
          Manage community reports and verify service providers.
        </p>
      </div>

      {message && (
        <div className="rounded-lg bg-green-50 p-3 text-green-700">
          {message}
        </div>
      )}

      {error && (
        <div className="rounded-lg bg-red-50 p-3 text-red-700">
          {error}
        </div>
      )}

      {/* REPORT STATISTICS */}
      <section>
        <h2 className="mb-4 text-xl font-bold">
          Community Report Statistics
        </h2>

        <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
          {[
            { label: "Total Reports", value: totalReports },
            { label: "Pending", value: pendingReports },
            { label: "In Progress", value: progressReports },
            { label: "Resolved", value: resolvedReports }
          ].map((item) => (
            <div
              key={item.label}
              className="rounded-xl border bg-white p-5 shadow-sm"
            >
              <p className="text-sm text-gray-500">
                {item.label}
              </p>
              <p className="mt-2 text-3xl font-bold text-blue-600">
                {item.value}
              </p>
            </div>
          ))}
        </div>
      </section>

      {/* COMMUNITY REPORTS */}
      <section className="space-y-4">
        <div>
          <h2 className="text-xl font-bold text-gray-900">
            Resident Reports
          </h2>
          <p className="text-sm text-gray-500">
            Review reported infrastructure problems and update
            their resolution status.
          </p>
        </div>

        {reports.length === 0 ? (
          <div className="rounded-xl border bg-white p-8 text-center">
            No community reports have been submitted yet.
          </div>
        ) : (
          <div className="grid gap-5 lg:grid-cols-2">
            {reports.map((report) => (
              <div
                key={report._id}
                className="space-y-4 rounded-xl border bg-white p-5 shadow-sm"
              >
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div>
                    <h3 className="text-lg font-bold text-gray-900">
                      {report.title || report.category}
                    </h3>
                    <p className="text-sm capitalize text-blue-600">
                      {report.category?.replaceAll("_", " ")}
                    </p>
                  </div>

                  <span
                    className={`rounded-full px-3 py-1 text-xs font-semibold ${statusColor(report.status)}`}
                  >
                    {statusLabels[report.status] || report.status}
                  </span>
                </div>

                <p className="text-sm leading-relaxed text-gray-600">
                  {report.description}
                </p>

                {report.imageUrl && (
                  <img
                    src={report.imageUrl}
                    alt="Resident's reported problem"
                    className="h-52 w-full rounded-lg object-cover"
                  />
                )}

                <div className="space-y-1 rounded-lg bg-gray-50 p-3 text-sm">
                  <p>
                    <strong>Resident:</strong>{" "}
                    {report.reportedBy?.name || "Unknown"}
                  </p>

                  <p>
                    <strong>Email:</strong>{" "}
                    {report.reportedBy?.email || "Not available"}
                  </p>

                  <p>
                    <strong>Submitted:</strong>{" "}
                    {new Date(report.createdAt).toLocaleString()}
                  </p>

                  <p>
                    <strong>Latitude:</strong>{" "}
                    {report.location?.coordinates?.[1] ?? "N/A"}
                  </p>

                  <p>
                    <strong>Longitude:</strong>{" "}
                    {report.location?.coordinates?.[0] ?? "N/A"}
                  </p>

                  {report.resolvedAt && (
                    <p className="text-green-700">
                      <strong>Resolved on:</strong>{" "}
                      {new Date(report.resolvedAt).toLocaleString()}
                    </p>
                  )}

                  {report.resolutionNote && (
                    <p>
                      <strong>Resolution note:</strong>{" "}
                      {report.resolutionNote}
                    </p>
                  )}
                </div>

                <div className="space-y-3 border-t pt-4">
                  <label className="block text-sm font-semibold text-gray-700">
                    Update report status
                  </label>

                  <select
                    value={
                      selectedStatuses[report._id] ||
                      report.status
                    }
                    onChange={(e) =>
                      setSelectedStatuses((previous) => ({
                        ...previous,
                        [report._id]: e.target.value
                      }))
                    }
                    className="w-full rounded-lg border p-3 text-sm"
                  >
                    {statuses.map((status) => (
                      <option key={status} value={status}>
                        {statusLabels[status]}
                      </option>
                    ))}
                  </select>

                  {(selectedStatuses[report._id] ||
                    report.status) === "resolved" && (
                    <textarea
                      value={
                        resolutionNotes[report._id] ??
                        report.resolutionNote ??
                        ""
                      }
                      onChange={(e) =>
                        setResolutionNotes((previous) => ({
                          ...previous,
                          [report._id]: e.target.value
                        }))
                      }
                      placeholder="Explain what repair or action was completed..."
                      rows={3}
                      maxLength={1000}
                      className="w-full rounded-lg border p-3 text-sm"
                    />
                  )}

                  <button
                    onClick={() => handleReportUpdate(report)}
                    disabled={savingReport === report._id}
                    className="w-full rounded-lg bg-blue-600 px-4 py-3 text-sm font-semibold text-white hover:bg-blue-700 disabled:opacity-50"
                  >
                    {savingReport === report._id
                      ? "Updating..."
                      : "Save Report Status"}
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* SERVICE PROVIDER VERIFICATION */}
      <section className="space-y-4">
        <div>
          <h2 className="text-xl font-bold text-gray-900">
            Service Provider Verification
          </h2>
          <p className="text-sm text-gray-500">
            Review and approve pending service provider registrations.
          </p>
        </div>

        <div className="rounded-xl border bg-white p-5">
          <p className="text-sm text-gray-500">
            Pending registrations
          </p>
          <h3 className="mt-2 text-3xl font-bold text-blue-600">
            {providers.length}
          </h3>
        </div>

        {providers.length === 0 ? (
          <div className="rounded-xl border bg-white p-6 text-center">
            No pending registrations.
          </div>
        ) : (
          <div className="grid gap-4 md:grid-cols-2">
            {providers.map((provider) => (
              <div
                key={provider._id}
                className="space-y-3 rounded-xl border bg-white p-5"
              >
                <h3 className="text-lg font-bold">
                  {provider.businessName}
                </h3>

                <p className="text-sm text-blue-600">
                  {provider.category}
                </p>

                <p className="text-sm text-gray-600">
                  {provider.description || "No description"}
                </p>

                <p className="text-sm text-gray-600">
                  Phone: {provider.phone}
                </p>

                <p className="text-sm text-gray-600">
                  Address: {provider.address}
                </p>

                <div className="flex gap-3">
                  <button
                    onClick={() =>
                      handleDecision(provider._id, "verify")
                    }
                    className="flex-1 rounded-lg bg-green-600 px-4 py-2 text-sm text-white hover:bg-green-700"
                  >
                    Approve
                  </button>

                  <button
                    onClick={() =>
                      handleDecision(provider._id, "reject")
                    }
                    className="flex-1 rounded-lg bg-red-600 px-4 py-2 text-sm text-white hover:bg-red-700"
                  >
                    Reject
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* PUBLIC SERVICE DIRECTORY */}
      <section className="space-y-4">
        <div>
          <h2 className="text-xl font-bold text-gray-900">
            Public Service Directory
          </h2>
          <p className="text-sm text-gray-500">
            Permanently remove active service provider listings.
          </p>
        </div>

        {serviceProviders.length === 0 ? (
          <div className="rounded-xl border bg-white p-6 text-center">
            No active service provider listings.
          </div>
        ) : (
          <div className="grid gap-4 md:grid-cols-2">
            {serviceProviders.map((provider) => (
              <div
                key={provider._id}
                className="space-y-3 rounded-xl border bg-white p-5"
              >
                <h3 className="text-lg font-bold text-gray-900">
                  {provider.businessName}
                </h3>

                <p className="text-sm capitalize text-blue-600">
                  {provider.category.replaceAll("_", " ")}
                </p>

                <p className="text-sm text-gray-600">
                  {provider.description || "No description"}
                </p>

                <p className="text-sm text-gray-600">
                  Phone: {provider.phone}
                </p>

                <p className="text-sm text-gray-600">
                  Address: {provider.address}
                </p>

                <button
                  onClick={() => handleRemoveProvider(provider)}
                  disabled={deletingProvider === provider._id}
                  className="rounded-lg bg-red-600 px-4 py-2 text-sm font-semibold text-white hover:bg-red-700 disabled:cursor-not-allowed disabled:opacity-50"
                >
                  {deletingProvider === provider._id
                    ? "Removing..."
                    : "Remove Service"}
                </button>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* RESIDENT ADMIN ACCESS */}
      <section className="space-y-4">
        <div>
          <h2 className="text-xl font-bold text-gray-900">
            Resident Administrator Access
          </h2>
          <p className="text-sm text-gray-500">
            Grant admin access while keeping the resident role.
          </p>
        </div>

        {residents.length === 0 ? (
          <div className="rounded-xl border bg-white p-6 text-center">
            No residents are available to promote.
          </div>
        ) : (
          <div className="grid gap-4 md:grid-cols-2">
            {residents.map((resident) => (
              <div
                key={resident._id}
                className="flex flex-wrap items-center justify-between gap-4 rounded-xl border bg-white p-5"
              >
                <div>
                  <h3 className="font-bold text-gray-900">
                    {resident.name}
                  </h3>
                  <p className="text-sm text-gray-600">
                    {resident.email}
                  </p>
                </div>

                <button
                  onClick={() => handlePromoteResident(resident)}
                  disabled={promotingResident === resident._id}
                  className="rounded-lg bg-slate-900 px-4 py-2 text-sm font-semibold text-white hover:bg-slate-800 disabled:cursor-not-allowed disabled:opacity-50"
                >
                  {promotingResident === resident._id
                    ? "Granting Access..."
                    : "Make Admin"}
                </button>
              </div>
            ))}
          </div>
        )}
      </section>

      <button
        onClick={fetchDashboard}
        className="rounded-lg border px-5 py-2 text-sm font-medium hover:bg-gray-50"
      >
        Refresh Dashboard
      </button>
    </div>
  );
}

