
import { useCallback, useEffect, useState } from "react";
import { Link } from "react-router-dom";
import api from "../services/api";
import { useAppSettings } from "../context/SettingsContext";

type Application = {
  _id: string;
  businessName: string;
  description?: string;
  category: string;
  phone: string;
  address: string;
  verificationStatus: "pending" | "verified" | "rejected" | "suspended";
  rejectionReason?: string;
  experienceYears?: number;
  serviceAreas?: string[];
  createdAt?: string;
  verifiedAt?: string;
  isAvailable?: boolean;
};

export default function ServiceProviderStatus() {
  const { t } = useAppSettings();
  const [application, setApplication] = useState<Application | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const fetchApplication = useCallback(async () => {
    try {
      setLoading(true);
      setError("");

      const response = await api.get("/services/my-application");

      setApplication(response.data.application);
    } catch (err: any) {
      setApplication(null);

      setError(
        err.response?.data?.message ||
        t("Unable to load your application status.")
      );
    } finally {
      setLoading(false);
    }
  }, [t]);

  useEffect(() => {
    fetchApplication();
  }, [fetchApplication]);

  const statusStyles = {
    pending: {
      color: "text-amber-700",
      background: "bg-amber-100",
      icon: "⏳",
      title: t("Application Pending"),
      message: t("Your application is waiting for administrator verification.")
    },
    verified: {
      color: "text-green-700",
      background: "bg-green-100",
      icon: "✓",
      title: t("Application Verified"),
      message: t("Congratulations! Your service provider application has been approved.")
    },
    rejected: {
      color: "text-red-700",
      background: "bg-red-100",
      icon: "✕",
      title: t("Application Rejected"),
      message: t("Your application was not approved.")
    },
    suspended: {
      color: "text-gray-700",
      background: "bg-gray-200",
      icon: "!",
      title: t("Account Suspended"),
      message: t("Your service provider account is currently suspended.")
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-50">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto" />
          <p className="mt-4 text-gray-600">{t("Checking application status...")}</p>
        </div>
      </div>
    );
  }

  if (!application) {
    return (
      <div className="min-h-screen bg-gray-50 p-6 flex items-center justify-center">
        <div className="bg-white rounded-2xl shadow-lg p-8 max-w-lg w-full text-center">
          <div className="text-5xl mb-4">📋</div>

          <h1 className="text-2xl font-bold text-gray-800">
            {t("No Application Found")}
          </h1>

          <p className="text-gray-500 mt-3">
            {error || t("You have not submitted a service provider application yet.")}
          </p>

          <div className="flex flex-col sm:flex-row gap-3 justify-center mt-6">
            <Link
              to="/service-provider-register"
              className="bg-blue-600 hover:bg-blue-700 text-white px-6 py-3 rounded-lg font-semibold"
            >
              {t("Register Now")}
            </Link>

            <button
              onClick={fetchApplication}
              className="border border-gray-300 px-6 py-3 rounded-lg hover:bg-gray-50"
            >
              {t("Try Again")}
            </button>
          </div>
        </div>
      </div>
    );
  }

  const status =
    statusStyles[application.verificationStatus] ||
    statusStyles.pending;

  return (
    <div className="min-h-screen bg-gray-50 p-4 md:p-8">
      <div className="max-w-4xl mx-auto">

        {/* Header */}
        <div className="mb-8">
          <Link
            to="/dashboard"
            className="text-blue-600 hover:underline text-sm"
          >
            ← {t("Back to Dashboard")}
          </Link>

          <h1 className="text-3xl font-bold text-gray-900 mt-4">
            {t("Service Provider Application")}
          </h1>

          <p className="text-gray-500 mt-2">
            {t("Track your registration and verification progress.")}
          </p>
        </div>

        {/* Status card */}
        <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-6 md:p-8 mb-6">
          <div className="flex flex-col sm:flex-row sm:items-center gap-4">
            <div className={`w-16 h-16 rounded-full flex items-center justify-center text-3xl ${status.background} ${status.color}`}>
              {status.icon}
            </div>

            <div>
              <span className={`inline-block px-3 py-1 rounded-full text-sm font-semibold capitalize ${status.background} ${status.color}`}>
                {t(application.verificationStatus)}
              </span>

              <h2 className="text-2xl font-bold text-gray-900 mt-2">
                {status.title}
              </h2>

              <p className="text-gray-500 mt-1">
                {status.message}
              </p>
            </div>
          </div>

          {application.verificationStatus === "rejected" &&
            application.rejectionReason && (
              <div className="mt-6 p-4 bg-red-50 border border-red-200 rounded-xl">
                <h3 className="font-semibold text-red-800">
                  {t("Administrator's Feedback")}
                </h3>

                <p className="text-red-700 mt-2">
                  {application.rejectionReason}
                </p>
              </div>
            )}
        </div>

        {/* Application details */}
        <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-6 md:p-8">
          <h2 className="text-xl font-bold text-gray-900 mb-6">
            {t("Business Details")}
          </h2>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <Detail label={t("Business Name")} value={application.businessName} />
            <Detail label={t("Service Category")} value={t(application.category.replaceAll("_", " "))} />
            <Detail label={t("Phone Number")} value={application.phone} />
            <Detail label={t("Address")} value={application.address} />
            <Detail
              label={t("Experience")}
              value={`${application.experienceYears ?? 0} ${t("years")}`}
            />
            <Detail
              label={t("Application ID")}
              value={application._id}
            />
          </div>

          {application.description && (
            <div className="mt-6">
              <Detail
                label={t("Business Description")}
                value={application.description}
              />
            </div>
          )}

          {application.serviceAreas?.length ? (
            <div className="mt-6">
              <p className="text-sm text-gray-500 mb-2">{t("Service Areas")}</p>

              <div className="flex flex-wrap gap-2">
                {application.serviceAreas.map((area, index) => (
                  <span
                    key={`${area}-${index}`}
                    className="bg-blue-50 text-blue-700 px-3 py-1 rounded-full text-sm"
                  >
                    {area}
                  </span>
                ))}
              </div>
            </div>
          ) : null}

          {application.createdAt && (
            <p className="text-sm text-gray-400 mt-8">
              {t("Submitted on")}:{" "}
              {new Date(application.createdAt).toLocaleDateString()}
            </p>
          )}
        </div>

        {/* Actions */}
        <div className="mt-6 flex flex-wrap gap-3">
          <button
            onClick={fetchApplication}
            className="bg-blue-600 hover:bg-blue-700 text-white px-5 py-3 rounded-lg font-semibold"
          >
            {t("Refresh Status")}
          </button>

          {application.verificationStatus === "verified" && (
            <Link
              to="/services"
              className="bg-green-600 hover:bg-green-700 text-white px-5 py-3 rounded-lg font-semibold"
            >
              {t("View Services")}
            </Link>
          )}

          <Link
            to="/dashboard"
            className="border border-gray-300 hover:bg-gray-100 px-5 py-3 rounded-lg font-semibold"
          >
            {t("Dashboard")}
          </Link>
        </div>

      </div>
    </div>
  );
}

function Detail({ label, value }: { label: string; value: string }) {
  const { t } = useAppSettings();

  return (
    <div>
      <p className="text-sm text-gray-500 mb-1">{t(label)}</p>
      <p className="font-semibold text-gray-800 capitalize break-words">
        {value || t("Not provided")}
      </p>
    </div>
  );
}
