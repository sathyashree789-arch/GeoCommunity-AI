import { useState } from "react";
import { Link, Navigate, Outlet, useNavigate } from "react-router-dom";
import api from "../services/api";

export default function AdminRoute() {
  const navigate = useNavigate();
  const [switching, setSwitching] = useState(false);

  const token = localStorage.getItem("geo_token");

  let role = "";
  let roles: string[] = [];
  try {
    const user = JSON.parse(localStorage.getItem("geo_user") || "{}");
    role = user?.role || "";
    roles = Array.isArray(user?.roles) ? user.roles : role ? [role] : [];
  } catch {
    role = "";
    roles = [];
  }

  if (!token) {
    return <Navigate to="/admin/login" replace />;
  }

  if (role !== "admin") {
    const canSwitchToAdmin = roles.includes("admin");

    async function switchToAdmin() {
      try {
        setSwitching(true);
        const response = await api.post("/auth/switch-role", {
          role: "admin"
        });
        localStorage.setItem("geo_token", response.data.token);
        localStorage.setItem("geo_user", JSON.stringify(response.data.user));
        navigate("/admin", { replace: true });
        window.location.reload();
      } catch (error) {
        console.error("Switch to admin error:", error);
      } finally {
        setSwitching(false);
      }
    }

    return (
      <div className="mx-auto max-w-lg rounded-2xl border border-red-200 bg-white p-8 text-center shadow-sm">
        <h2 className="text-2xl font-bold text-slate-900">
          Administrator Access Required
        </h2>
        <p className="mt-2 text-sm text-slate-600">
          {canSwitchToAdmin
            ? "You are currently in Resident mode. Switch to Admin mode to view this page."
            : "Your current account does not have admin privileges to view this page."}
        </p>
        <div className="mt-6 flex flex-wrap justify-center gap-3">
          {canSwitchToAdmin && (
            <button
              type="button"
              onClick={switchToAdmin}
              disabled={switching}
              className="rounded-lg bg-slate-900 px-4 py-2 text-sm font-medium text-white hover:bg-slate-800 disabled:opacity-50"
            >
              {switching ? "Switching..." : "Switch to Admin Mode"}
            </button>
          )}
          <Link
            to="/dashboard"
            className="rounded-lg border border-slate-300 px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
          >
            Go to Dashboard
          </Link>
          {!canSwitchToAdmin && (
            <Link
              to="/admin/login"
              className="rounded-lg bg-slate-900 px-4 py-2 text-sm font-medium text-white hover:bg-slate-800"
            >
              Sign in as Admin
            </Link>
          )}
        </div>
      </div>
    );
  }

  return <Outlet />;
}
