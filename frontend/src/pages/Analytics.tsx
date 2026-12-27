import { useCallback, useEffect, useState } from "react";
import { Link } from "react-router-dom";
import api from "../services/api";

type Overview = {
  totalReports: number;
  resolvedReports: number;
  ongoingReports: number;
  verifiedReports: number;
  pendingReports: number;
  rejectedReports: number;
  resolutionRate: number;
};

type AdminSummary = {
  totalUsers: number;
  totalProviders: number;
  pendingProviders: number;
  verifiedProviders: number;
  totalComments: number;
};

type DistributionItem = {
  status?: string;
  category?: string;
  count: number;
};

type MonthlyItem = {
  month: string;
  label: string;
  count: number;
};

type AnalyticsData = {
  scope: "community" | "personal";
  role: string;
  overview: Overview;
  statusDistribution: DistributionItem[];
  categoryDistribution: DistributionItem[];
  monthlyTrend: MonthlyItem[];
  adminSummary?: AdminSummary;
};

type AnalyticsScope = "community" | "personal";

const formatLabel = (value: string) =>
  value.replaceAll("_", " ").replace(/\b\w/g, (letter) =>
    letter.toUpperCase()
  );

const statusColors: Record<string, string> = {
  reported: "bg-slate-400",
  under_verification: "bg-purple-500",
  verified: "bg-blue-500",
  in_progress: "bg-amber-500",
  resolved: "bg-green-500",
  rejected: "bg-red-500",
};

const categoryColors = [
  "bg-blue-500",
  "bg-indigo-500",
  "bg-purple-500",
  "bg-amber-500",
  "bg-teal-500",
  "bg-cyan-500",
  "bg-pink-500",
  "bg-slate-500",
];

export default function Analytics() {
  const [scope, setScope] = useState<AnalyticsScope>("community");
  const [data, setData] = useState<AnalyticsData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [isAuthenticated, setIsAuthenticated] = useState(() =>
    Boolean(localStorage.getItem("geo_token"))
  );

  let storedRole = "";
  try {
    const user = JSON.parse(localStorage.getItem("geo_user") || "{}");
    storedRole = user?.role || "";
  } catch {
    storedRole = "";
  }

  const loadAnalytics = useCallback(async () => {
    if (!localStorage.getItem("geo_token")) {
      setIsAuthenticated(false);
      setLoading(false);
      return;
    }

    try {
      setLoading(true);
      setError("");

      const endpoint =
  scope === "personal" ? "/analytics/my" : "/analytics";

const response = await api.get(endpoint);
      if (!response.data?.success) {
        throw new Error("Invalid analytics response");
      }

      setData(response.data);
      setIsAuthenticated(true);
    } catch (err: any) {
      console.error("Analytics loading error:", err);

      if (err.response?.status === 401) {
        setIsAuthenticated(false);
        setData(null);
        return;
      }

      setError(
        err.response?.data?.message ||
          err.message ||
          "Unable to load analytics."
      );
    } finally {
      setLoading(false);
    }
  }, [scope]);

  useEffect(() => {
    loadAnalytics();
  }, [loadAnalytics]);

  if (!isAuthenticated) {
    return (
      <div className="mx-auto max-w-2xl p-6">
        <div className="rounded-2xl border border-amber-200 bg-amber-50 p-8 text-center">
          <h2 className="text-2xl font-bold text-slate-900">
            Sign in to view analytics
          </h2>
          <p className="mt-2 text-sm text-slate-600">
            Community and personal report analytics are available to signed-in
            users and administrators.
          </p>
          <div className="mt-6 flex flex-wrap justify-center gap-3">
            <Link
              to="/login"
              className="rounded-xl bg-blue-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-blue-700"
            >
              User Login
            </Link>
            <Link
              to="/admin/login"
              className="rounded-xl bg-slate-900 px-5 py-2.5 text-sm font-semibold text-white hover:bg-slate-800"
            >
              Admin Login
            </Link>
          </div>
        </div>
      </div>
    );
  }

  const isAdmin = (data?.role || storedRole) === "admin";

  if (loading) {
    return (
      <div className="flex min-h-[60vh] flex-col items-center justify-center">
        <div className="h-10 w-10 animate-spin rounded-full border-4 border-blue-100 border-t-blue-600" />
        <p className="mt-4 text-sm text-slate-500">
          Loading {scope === "personal" ? "your" : "community"} analytics...
        </p>
      </div>
    );
  }

  if (error) {
    return (
      <div className="mx-auto max-w-3xl p-6">
        <div className="rounded-2xl border border-red-200 bg-red-50 p-6">
          <h2 className="font-bold text-red-700">
            Analytics could not be loaded
          </h2>

          <p className="mt-2 text-sm text-red-600">{error}</p>

          <button
            onClick={loadAnalytics}
            className="mt-4 rounded-xl bg-red-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-red-700"
          >
            Try Again
          </button>
        </div>
      </div>
    );
  }

  if (!data) return null;

  const overview = data.overview;
  const adminSummary = data.adminSummary;

  const statCards = [
    {
      title: scope === "personal" ? "My Reports" : "Total Reports",
      value: overview.totalReports,
      icon: "📋",
      color: "bg-blue-50 text-blue-700",
    },
    {
      title: "Resolved Reports",
      value: overview.resolvedReports,
      icon: "✅",
      color: "bg-green-50 text-green-700",
    },
    {
      title: "Ongoing Issues",
      value: overview.ongoingReports,
      icon: "🔧",
      color: "bg-amber-50 text-amber-700",
    },
    {
      title: "Pending Reports",
      value: overview.pendingReports,
      icon: "⏳",
      color: "bg-purple-50 text-purple-700",
    },
  ];

  const maxMonthly = Math.max(
    ...data.monthlyTrend.map((item) => item.count),
    1
  );

  const maxCategory = Math.max(
    ...data.categoryDistribution.map((item) => item.count),
    1
  );

  const resolvedPercentage = Math.min(
    Math.max(overview.resolutionRate, 0),
    100
  );

  return (
    <div className="min-h-screen bg-slate-50 px-4 py-6 md:px-8">
      <div className="mx-auto max-w-7xl">

        {/* Header */}
        <div className="mb-6 flex flex-wrap items-center justify-between gap-4">
          <div>
            <div className="flex flex-wrap items-center gap-3">
              <h1 className="text-3xl font-bold text-slate-900">
                {scope === "personal"
                  ? "My Report Analytics"
                  : "Community Analytics"}
              </h1>
              <span
                className={`rounded-full px-3 py-1 text-xs font-semibold ${
                  isAdmin
                    ? "bg-slate-900 text-teal-300"
                    : "bg-teal-100 text-teal-700"
                }`}
              >
                {isAdmin ? "Administrator View" : "User View"}
              </span>
            </div>

            <p className="mt-2 text-sm text-slate-500">
              {scope === "personal"
                ? "Track progress and resolution trends for the issues you reported."
                : "Monitor infrastructure reports and community improvement progress."}
            </p>
          </div>

          <button
            onClick={loadAnalytics}
            className="rounded-xl bg-blue-600 px-5 py-3 text-sm font-semibold text-white shadow-sm hover:bg-blue-700"
          >
            ↻ Refresh Analytics
          </button>
        </div>

        {/* Scope Switcher (visible to both users and administrators) */}
        <div className="mb-8 inline-flex rounded-xl border border-slate-200 bg-white p-1 shadow-sm">
          <button
            onClick={() => setScope("community")}
            className={`rounded-lg px-4 py-2 text-sm font-semibold transition ${
              scope === "community"
                ? "bg-blue-600 text-white"
                : "text-slate-600 hover:text-slate-900"
            }`}
          >
            Community Overview
          </button>
          <button
            onClick={() => setScope("personal")}
            className={`rounded-lg px-4 py-2 text-sm font-semibold transition ${
              scope === "personal"
                ? "bg-blue-600 text-white"
                : "text-slate-600 hover:text-slate-900"
            }`}
          >
            My Reports
          </button>
        </div>

        {/* Administrator-only Platform Summary */}
        {isAdmin && scope === "community" && adminSummary && (
          <div className="mb-8 rounded-2xl border border-slate-800 bg-slate-900 p-6 text-white shadow-sm">
            <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="text-lg font-bold">
                  Administrator Platform Summary
                </h2>
                <p className="text-sm text-slate-300">
                  Only visible to authenticated administrators.
                </p>
              </div>
              <Link
                to="/admin"
                className="rounded-lg bg-teal-500 px-4 py-2 text-sm font-semibold text-white hover:bg-teal-600"
              >
                Open Admin Dashboard
              </Link>
            </div>

            <div className="grid grid-cols-2 gap-4 md:grid-cols-4">
              <div className="rounded-xl bg-white/10 p-4">
                <p className="text-xs text-slate-300">Registered Users</p>
                <p className="mt-2 text-2xl font-bold">
                  {adminSummary.totalUsers.toLocaleString("en-IN")}
                </p>
              </div>
              <div className="rounded-xl bg-white/10 p-4">
                <p className="text-xs text-slate-300">Verified Providers</p>
                <p className="mt-2 text-2xl font-bold text-teal-300">
                  {adminSummary.verifiedProviders.toLocaleString("en-IN")}
                </p>
              </div>
              <div className="rounded-xl bg-white/10 p-4">
                <p className="text-xs text-slate-300">Pending Providers</p>
                <p className="mt-2 text-2xl font-bold text-amber-300">
                  {adminSummary.pendingProviders.toLocaleString("en-IN")}
                </p>
              </div>
              <div className="rounded-xl bg-white/10 p-4">
                <p className="text-xs text-slate-300">Community Comments</p>
                <p className="mt-2 text-2xl font-bold">
                  {adminSummary.totalComments.toLocaleString("en-IN")}
                </p>
              </div>
            </div>
          </div>
        )}

        {/* Overview Cards */}
        <div className="mb-8 grid grid-cols-1 gap-5 sm:grid-cols-2 xl:grid-cols-4">
          {statCards.map((card) => (
            <div
              key={card.title}
              className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm"
            >
              <div className="flex items-center justify-between">
                <p className="text-sm font-medium text-slate-500">
                  {card.title}
                </p>

                <span className={`rounded-xl p-3 text-xl ${card.color}`}>
                  {card.icon}
                </span>
              </div>

              <p className="mt-4 text-3xl font-bold text-slate-900">
                {card.value.toLocaleString("en-IN")}
              </p>
            </div>
          ))}
        </div>

        {/* Resolution Rate */}
        <div className="mb-8 grid grid-cols-1 gap-5 lg:grid-cols-3">

          <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm lg:col-span-2">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="text-lg font-bold text-slate-900">
                  Resolution Progress
                </h2>

                <p className="mt-1 text-sm text-slate-500">
                  Share of {scope === "personal" ? "your" : "all"} reports marked as resolved.
                </p>
              </div>

              <p className="text-3xl font-bold text-green-600">
                {overview.resolutionRate}%
              </p>
            </div>

            <div className="mt-6 h-4 overflow-hidden rounded-full bg-slate-100">
              <div
                className="h-full rounded-full bg-green-500 transition-all duration-700"
                style={{ width: `${resolvedPercentage}%` }}
              />
            </div>

            <div className="mt-3 flex justify-between text-sm text-slate-500">
              <span>{overview.resolvedReports} resolved</span>
              <span>{overview.totalReports} total reports</span>
            </div>
          </div>

          <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
            <h2 className="text-lg font-bold text-slate-900">
              Report Summary
            </h2>

            <div className="mt-5 space-y-4">
              <div className="flex items-center justify-between">
                <span className="text-sm text-slate-500">Verified</span>
                <span className="font-bold text-blue-600">
                  {overview.verifiedReports}
                </span>
              </div>

              <div className="flex items-center justify-between">
                <span className="text-sm text-slate-500">Rejected</span>
                <span className="font-bold text-red-600">
                  {overview.rejectedReports}
                </span>
              </div>

              <div className="flex items-center justify-between">
                <span className="text-sm text-slate-500">Ongoing</span>
                <span className="font-bold text-amber-600">
                  {overview.ongoingReports}
                </span>
              </div>
            </div>
          </div>
        </div>

        {/* Monthly Trend */}
        <div className="mb-8 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
          <div className="mb-7">
            <h2 className="text-lg font-bold text-slate-900">
              Monthly Report Trends
            </h2>

            <p className="mt-1 text-sm text-slate-500">
              {scope === "personal"
                ? "Reports you submitted over the last six months."
                : "Reports submitted over the last six months."}
            </p>
          </div>

          <div className="flex h-64 items-end justify-around gap-3 border-b border-slate-200 px-2">
            {data.monthlyTrend.map((item) => {
              const height =
                item.count === 0
                  ? 2
                  : Math.max((item.count / maxMonthly) * 100, 5);

              return (
                <div
                  key={item.month}
                  className="flex h-full flex-1 flex-col items-center justify-end"
                >
                  <span className="mb-2 text-sm font-bold text-slate-700">
                    {item.count}
                  </span>

                  <div
                    className="w-full max-w-14 rounded-t-lg bg-blue-500 transition-all duration-500 hover:bg-blue-700"
                    style={{
                      height: `${height}%`,
                      minHeight: "2px",
                    }}
                    title={`${item.label}: ${item.count} reports`}
                  />

                  <span className="mt-3 text-center text-xs text-slate-500">
                    {item.label}
                  </span>
                </div>
              );
            })}
          </div>
        </div>

        {/* Status and Category Distribution */}
        <div className="mb-8 grid grid-cols-1 gap-5 lg:grid-cols-2">

          {/* Status Distribution */}
          <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
            <h2 className="text-lg font-bold text-slate-900">
              Report Status Analysis
            </h2>

            <p className="mt-1 text-sm text-slate-500">
              Distribution of {scope === "personal" ? "your" : ""} reports by current status.
            </p>

            <div className="mt-6 space-y-5">
              {data.statusDistribution.map((item) => {
                const key = item.status || "";
                const percentage =
                  overview.totalReports > 0
                    ? (item.count / overview.totalReports) * 100
                    : 0;

                return (
                  <div key={key}>
                    <div className="mb-2 flex items-center justify-between gap-3">
                      <span className="text-sm font-medium text-slate-700">
                        {formatLabel(key)}
                      </span>

                      <span className="text-sm font-bold text-slate-800">
                        {item.count}
                      </span>
                    </div>

                    <div className="h-2.5 overflow-hidden rounded-full bg-slate-100">
                      <div
                        className={`h-full rounded-full ${statusColors[key] || "bg-slate-400"}`}
                        style={{ width: `${percentage}%` }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Category Distribution */}
          <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
            <h2 className="text-lg font-bold text-slate-900">
              Infrastructure Issue Categories
            </h2>

            <p className="mt-1 text-sm text-slate-500">
              Most frequently reported infrastructure problems.
            </p>

            <div className="mt-6 space-y-5">
              {data.categoryDistribution
                .slice()
                .sort((a, b) => b.count - a.count)
                .map((item) => {
                  const key = item.category || "";
                  const percentage = (item.count / maxCategory) * 100;

                  const colorIndex = data.categoryDistribution.findIndex(
                    (category) => category.category === key
                  );

                  return (
                    <div key={key}>
                      <div className="mb-2 flex items-center justify-between gap-3">
                        <span className="text-sm font-medium text-slate-700">
                          {formatLabel(key)}
                        </span>

                        <span className="text-sm font-bold text-slate-800">
                          {item.count}
                        </span>
                      </div>

                      <div className="h-2.5 overflow-hidden rounded-full bg-slate-100">
                        <div
                          className={`h-full rounded-full ${categoryColors[colorIndex % categoryColors.length]}`}
                          style={{ width: `${percentage}%` }}
                        />
                      </div>
                    </div>
                  );
                })}
            </div>
          </div>
        </div>

        {/* Footer */}
        <div className="rounded-2xl border border-blue-100 bg-blue-50 p-5">
          <h3 className="font-bold text-blue-900">
            GeoCommunity AI Insights
          </h3>

          <p className="mt-2 text-sm leading-6 text-blue-800">
            Use these analytics to identify frequently reported infrastructure
            issues, monitor resolution progress, and understand how community
            reporting changes over time.
          </p>
        </div>

      </div>
    </div>
  );
}
