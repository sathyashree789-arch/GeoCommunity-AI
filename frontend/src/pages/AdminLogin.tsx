import { type FormEvent, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { ShieldCheck } from "lucide-react";
import api from "../services/api";
import { useAppSettings } from "../context/SettingsContext";

export default function AdminLogin() {
  const navigate = useNavigate();
  const { t } = useAppSettings();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");

    if (!email.trim() || !password) {
      setError(t("Enter your administrator email and password."));
      return;
    }

    try {
      setLoading(true);

      const response = await api.post("/auth/admin/login", {
        email: email.trim(),
        password
      });

      const { token, user } = response.data as {
        token: string;
        user: { id: string; name: string; email: string; role: string };
      };

      localStorage.setItem("geo_token", token);
      localStorage.setItem("geo_user", JSON.stringify(user));
      localStorage.setItem("geocommunity-auth", "authenticated");

      navigate("/admin", { replace: true });
    } catch (err: any) {
      setError(
        err.response?.data?.message ||
          t("Unable to sign in as administrator. Please check your credentials.")
      );
    } finally {
      setLoading(false);
    }
  }

  return (
    <main className="min-h-screen flex items-center justify-center bg-[#10243A] px-4">
      <form
        onSubmit={handleSubmit}
        className="w-full max-w-md rounded-2xl bg-white p-8 shadow-2xl"
      >
        <div className="mb-6 grid grid-cols-2 rounded-xl bg-slate-100 p-1 text-sm font-semibold">
          <Link
            to="/login"
            className="rounded-lg py-2 text-center text-slate-600 hover:text-slate-900"
          >
            {t("User Login")}
          </Link>
          <Link
            to="/admin/login"
            className="rounded-lg bg-slate-900 py-2 text-center text-white shadow-sm"
          >
            {t("Admin Login")}
          </Link>
        </div>

        <div className="flex items-center gap-3">
          <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-slate-900 text-teal-400">
            <ShieldCheck size={24} />
          </div>
          <div>
            <h1 className="text-2xl font-bold text-slate-900">{t("Admin Portal")}</h1>
            <p className="text-sm text-slate-500">
              {t("Authorized administrators only")}
            </p>
          </div>
        </div>

        {error && (
          <p
            role="alert"
            className="mt-4 rounded-lg bg-red-50 p-3 text-sm text-red-600"
          >
            {error}
          </p>
        )}

        <label className="mt-6 block text-sm font-medium text-slate-700">
          {t("Admin Email")}
          <input
            type="email"
            value={email}
            onChange={(event) => setEmail(event.target.value)}
            className="mt-2 w-full rounded-lg border border-slate-300 px-4 py-3 outline-none focus:border-slate-900"
            placeholder={t("admin@example.com")}
            autoComplete="email"
            disabled={loading}
          />
        </label>

        <label className="mt-4 block text-sm font-medium text-slate-700">
          {t("Password")}
          <input
            type="password"
            value={password}
            onChange={(event) => setPassword(event.target.value)}
            className="mt-2 w-full rounded-lg border border-slate-300 px-4 py-3 outline-none focus:border-slate-900"
            placeholder={t("Enter admin password")}
            autoComplete="current-password"
            disabled={loading}
          />
        </label>

        <button
          type="submit"
          disabled={loading}
          className="mt-6 w-full rounded-lg bg-slate-900 px-4 py-3 font-semibold text-white transition hover:bg-slate-800 disabled:opacity-50"
        >
          {loading ? t("Signing in...") : t("Sign in to Admin Portal")}
        </button>

        <p className="mt-4 text-center text-xs text-slate-500">
          {t("Need a regular resident account?")}{" "}
          <Link to="/login" className="font-medium text-blue-600 hover:underline">
            {t("Go to User Login")}
          </Link>
        </p>
      </form>
    </main>
  );
}
