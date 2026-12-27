import { useState, type FormEvent } from "react";
import { Link, useNavigate } from "react-router-dom";
import api from "../services/api";
import { useAppSettings } from "../context/SettingsContext";

export default function Register() {
  const navigate = useNavigate();
  const { t } = useAppSettings();
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  async function handleRegister(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setMessage("");
    setError("");

    try {
      setLoading(true);
      const response = await api.post("/auth/register", {
        name: name.trim(),
        email: email.trim(),
        password
      });

      const data = response.data as { message: string };
      setMessage(data.message || t("Registration successful"));
      navigate("/login");
    } catch (err: any) {
      setError(err.response?.data?.message || t("Registration failed"));
    } finally {
      setLoading(false);
    }
  }

  return (
    <main className="min-h-screen flex items-center justify-center bg-slate-100 px-4">
      <form
        onSubmit={handleRegister}
        className="w-full max-w-md rounded-2xl bg-white p-8 shadow-lg"
      >
        <h1 className="text-3xl font-bold text-slate-900">{t("Create an account")}</h1>
        <p className="mt-2 text-slate-500">
          {t("Join GeoCommunity AI to report and track local issues")}
        </p>

        {error && (
          <p className="mt-4 rounded-lg bg-red-50 p-3 text-sm text-red-600">
            {error}
          </p>
        )}

        {message && (
          <p className="mt-4 rounded-lg bg-green-50 p-3 text-sm text-green-700">
            {message}
          </p>
        )}

        <label className="mt-6 block text-sm font-medium text-slate-700">
          {t("Full name")}
          <input
            placeholder={t("Full name")}
            value={name}
            onChange={(e) => setName(e.target.value)}
            required
            disabled={loading}
            className="mt-2 w-full rounded-lg border border-slate-300 px-4 py-3 outline-none focus:border-blue-500"
          />
        </label>

        <label className="mt-4 block text-sm font-medium text-slate-700">
          {t("Email")}
          <input
            type="email"
            placeholder={t("you@example.com")}
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            required
            disabled={loading}
            autoComplete="email"
            className="mt-2 w-full rounded-lg border border-slate-300 px-4 py-3 outline-none focus:border-blue-500"
          />
        </label>

        <label className="mt-4 block text-sm font-medium text-slate-700">
          {t("Password")}
          <input
            type="password"
            placeholder={t("Minimum 8 characters")}
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            minLength={8}
            required
            disabled={loading}
            autoComplete="new-password"
            className="mt-2 w-full rounded-lg border border-slate-300 px-4 py-3 outline-none focus:border-blue-500"
          />
        </label>

        <button
          type="submit"
          disabled={loading}
          className="mt-6 w-full rounded-lg bg-blue-600 px-4 py-3 font-semibold text-white transition hover:bg-blue-700 disabled:opacity-50"
        >
          {loading ? t("Creating account...") : t("Register")}
        </button>

        <p className="mt-4 text-center text-sm text-slate-600">
          {t("Already have an account?")}{" "}
          <Link to="/login" className="font-medium text-blue-600 hover:underline">
            {t("Sign in")}
          </Link>
        </p>
      </form>
    </main>
  );
}
