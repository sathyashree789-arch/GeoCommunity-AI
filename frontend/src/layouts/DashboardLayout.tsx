import { useState } from "react";
import { Link, Outlet, useNavigate } from "react-router-dom";
import Sidebar from "../components/Sidebar";
import api from "../services/api";
import { useAppSettings } from "../context/SettingsContext";

export default function DashboardLayout() {
  const navigate = useNavigate();
  const { t } = useAppSettings();
  const [switching, setSwitching] = useState(false);

  const token = localStorage.getItem("geo_token");

  let user: { name?: string; role?: string; roles?: string[] } = {};
  try {
    user = JSON.parse(localStorage.getItem("geo_user") || "{}");
  } catch {
    user = {};
  }

  const isSignedIn = Boolean(token);
  const roles = Array.isArray(user.roles) && user.roles.length > 0
    ? user.roles
    : user.role
      ? [user.role]
      : [];
  const isAdmin = isSignedIn && user.role === "admin";
  const hasBothRoles =
    isSignedIn && roles.includes("admin") && roles.includes("resident");

  const displayName = user.name || (isAdmin ? "Administrator" : "User");
  const initials = displayName
    .split(" ")
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part.charAt(0).toUpperCase())
    .join("") || "GC";

  async function handleSwitchRole() {
    const nextRole = isAdmin ? "resident" : "admin";

    try {
      setSwitching(true);
      const response = await api.post("/auth/switch-role", {
        role: nextRole
      });

      const { token: newToken, user: updatedUser } = response.data as {
        token: string;
        user: { id: string; name: string; email: string; role: string; roles: string[] };
      };

      localStorage.setItem("geo_token", newToken);
      localStorage.setItem("geo_user", JSON.stringify(updatedUser));
      localStorage.setItem("geocommunity-auth", "authenticated");

      navigate(nextRole === "admin" ? "/admin" : "/dashboard", {
        replace: true
      });
      window.location.reload();
    } catch (error) {
      console.error("Role switch error:", error);
    } finally {
      setSwitching(false);
    }
  }

  return (
    <div className="min-h-screen flex bg-[#F5F7FA]">

      <Sidebar />

      <main className="flex-1 min-w-0 p-6 lg:p-8">

        <header className="flex flex-wrap justify-between items-center mb-8 gap-4">

          <div>
            <h2 className="text-2xl font-bold text-slate-800">
              {t(isAdmin ? "Admin Dashboard" : "Community Dashboard")}
            </h2>

            <p className="text-sm text-slate-500 mt-1">
              {isAdmin
                ? t("Manage community reports and service verifications.")
                : t("Monitor and improve your neighbourhood.")}
            </p>
          </div>

          <div className="flex items-center gap-3">
            {isSignedIn ? (
              <>
                {hasBothRoles && (
                  <button
                    type="button"
                    onClick={handleSwitchRole}
                    disabled={switching}
                    className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition disabled:opacity-50 ${
                      isAdmin
                        ? "border border-slate-300 bg-white text-slate-700 hover:bg-slate-50"
                        : "bg-slate-900 text-teal-300 hover:bg-slate-800"
                    }`}
                  >
                    {switching
                      ? t("Switching...")
                      : isAdmin
                        ? t("Switch to Resident")
                        : t("Switch to Admin")}
                  </button>
                )}

                <div className="text-right hidden sm:block">
                  <p className="text-sm font-semibold text-slate-800">
                    {displayName}
                  </p>
                  <span
                    className={`inline-block rounded-full px-2 py-0.5 text-[11px] font-semibold ${
                      isAdmin
                        ? "bg-slate-900 text-teal-300"
                        : "bg-teal-100 text-teal-700"
                    }`}
                  >
                    {isAdmin
                      ? t("Admin")
                      : user.role === "service_provider"
                        ? t("Provider")
                        : t("Resident")}
                  </span>
                </div>
                <div
                  className={`w-10 h-10 rounded-full flex items-center justify-center font-bold ${
                    isAdmin
                      ? "bg-slate-900 text-teal-300"
                      : "bg-teal-100 text-teal-700"
                  }`}
                >
                  {initials}
                </div>
              </>
            ) : (
              <div className="flex items-center gap-2">
                <Link
                  to="/login"
                  className="rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-sm font-medium text-slate-700 hover:bg-slate-50"
                >
                  {t("User Login")}
                </Link>
                <Link
                  to="/admin/login"
                  className="rounded-lg bg-slate-900 px-3 py-1.5 text-sm font-medium text-white hover:bg-slate-800"
                >
                  {t("Admin Login")}
                </Link>
              </div>
            )}
          </div>

        </header>

        <Outlet />

      </main>

    </div>
  );
}
