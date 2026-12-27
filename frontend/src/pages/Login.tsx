import { type FormEvent, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import api from "../services/api";
import { useAppSettings } from "../context/SettingsContext";

export default function Login() {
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
      setError(t("Enter your email and password."));
      return;
    }

    try {
      setLoading(true);

      const response = await api.post("/auth/login", {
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

      navigate(user.role === "admin" ? "/admin" : "/dashboard", {
        replace: true
      });
    } catch (err: any) {
      setError(
        err.response?.data?.message ||
          t("Unable to sign in. Please check your credentials and try again.")
      );
    } finally {
      setLoading(false);
    }
  }

  return (
    <main className="min-h-screen flex items-center justify-center bg-slate-100 px-4">
      <form
        onSubmit={handleSubmit}
        className="w-full max-w-md rounded-2xl bg-white p-8 shadow-lg"
      >
        <div className="mb-6 grid grid-cols-2 rounded-xl bg-slate-100 p-1 text-sm font-semibold">
          <Link
            to="/login"
            className="rounded-lg bg-white py-2 text-center text-blue-600 shadow-sm"
          >
            {t("User Login")}
          </Link>
          <Link
            to="/admin/login"
            className="rounded-lg py-2 text-center text-slate-600 hover:text-slate-900"
          >
            {t("Admin Login")}
          </Link>
        </div>

        <h1 className="text-3xl font-bold text-slate-900">{t("Sign in")}</h1>
        <p className="mt-2 text-slate-500">
          {t("Welcome back to GeoCommunity AI")}
        </p>

        {error && (
          <p className="mt-4 rounded-lg bg-red-50 p-3 text-sm text-red-600">
            {error}
          </p>
        )}

        <label className="mt-6 block text-sm font-medium text-slate-700">
          {t("Email")}
          <input
            type="email"
            value={email}
            onChange={(event) => setEmail(event.target.value)}
            className="mt-2 w-full rounded-lg border border-slate-300 px-4 py-3 outline-none focus:border-blue-500"
            placeholder={t("you@example.com")}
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
            className="mt-2 w-full rounded-lg border border-slate-300 px-4 py-3 outline-none focus:border-blue-500"
            placeholder={t("Enter your password")}
            autoComplete="current-password"
            disabled={loading}
          />
        </label>

        <button
          type="submit"
          disabled={loading}
          className="mt-6 w-full rounded-lg bg-blue-600 px-4 py-3 font-semibold text-white transition hover:bg-blue-700 disabled:opacity-50"
        >
          {loading ? t("Signing in...") : t("Sign in")}
        </button>

        <p className="mt-4 text-center text-sm text-slate-600">
          {t("Don't have an account?")}{" "}
          <Link to="/register" className="font-medium text-blue-600 hover:underline">
            {t("Create one")}
          </Link>
        </p>
      </form>
    </main>
  );
}
