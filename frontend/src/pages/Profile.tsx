
import { useCallback, useEffect, useState } from "react";
import api from "../services/api";
import { useAppSettings } from "../context/SettingsContext";

type UserProfile = {
  _id: string;
  name: string;
  email: string;
  role: "resident" | "admin" | "service_provider";
  phone?: string;
  createdAt?: string;
};

const formatRole = (role: string) =>
  role.replaceAll("_", " ").replace(/\b\w/g, (letter) =>
    letter.toUpperCase()
  );

export default function Profile() {
  const { t } = useAppSettings();
  const [profile, setProfile] = useState<UserProfile | null>(null);

  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const loadProfile = useCallback(async () => {
    try {
      setLoading(true);
      setError("");

      const response = await api.get("/profile");

      const user: UserProfile = response.data.user;

      setProfile(user);
      setName(user.name || "");
      setPhone(user.phone || "");

      // Keep the existing login data in sync.
      try {
        const savedUser = JSON.parse(
          localStorage.getItem("geo_user") || "{}"
        );

        localStorage.setItem(
          "geo_user",
          JSON.stringify({
            ...savedUser,
            id: user._id,
            name: user.name,
            email: user.email,
            role: user.role,
          })
        );
      } catch {
        console.warn("Could not synchronize saved user information.");
      }
    } catch (err: any) {
      console.error("Profile loading error:", err);

      setError(
        err.response?.data?.message ||
          t("Unable to load your profile. Please try again.")
      );
    } finally {
      setLoading(false);
    }
  }, [t]);

  useEffect(() => {
    loadProfile();
  }, [loadProfile]);

  const handleSave = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();

    setError("");
    setSuccess("");

    if (name.trim().length < 2) {
      setError(t("Name must contain at least 2 characters."));
      return;
    }

    try {
      setSaving(true);

      const response = await api.patch("/profile", {
        name: name.trim(),
        phone: phone.trim(),
      });

      const updatedUser: UserProfile = response.data.user;

      setProfile(updatedUser);
      setName(updatedUser.name);
      setPhone(updatedUser.phone || "");

      // Synchronize the profile with the login information.
      try {
        const savedUser = JSON.parse(
          localStorage.getItem("geo_user") || "{}"
        );

        localStorage.setItem(
          "geo_user",
          JSON.stringify({
            ...savedUser,
            id: updatedUser._id,
            name: updatedUser.name,
            email: updatedUser.email,
            role: updatedUser.role,
          })
        );
      } catch {
        console.warn("Could not synchronize saved user information.");
      }

      setSuccess(t("Your profile has been updated successfully."));
    } catch (err: any) {
      console.error("Profile update error:", err);

      setError(
        err.response?.data?.message ||
          t("Unable to update your profile.")
      );
    } finally {
      setSaving(false);
    }
  };

  const handleLogout = () => {
    const confirmed = window.confirm(
      t("Are you sure you want to log out?")
    );

    if (!confirmed) return;

    localStorage.removeItem("geo_token");
    localStorage.removeItem("geo_user");

    window.location.href = "/login";
  };

  if (loading) {
    return (
      <div className="flex min-h-[60vh] items-center justify-center">
        <div className="text-center">
          <div className="mx-auto h-10 w-10 animate-spin rounded-full border-4 border-blue-100 border-t-blue-600" />
          <p className="mt-4 text-sm text-slate-500">
            {t("Loading your profile...")}
          </p>
        </div>
      </div>
    );
  }

  if (error && !profile) {
    return (
      <div className="p-6">
        <div className="rounded-2xl border border-red-200 bg-red-50 p-5">
          <p className="font-semibold text-red-700">{error}</p>

          <button
            onClick={loadProfile}
            className="mt-4 rounded-xl bg-red-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-red-700"
          >
            {t("Try Again")}
          </button>
        </div>
      </div>
    );
  }

  if (!profile) return null;

  const initial = profile.name?.charAt(0).toUpperCase() || "U";

  return (
    <div className="min-h-screen bg-slate-50 px-4 py-7 md:px-8">
      <div className="mx-auto max-w-5xl">

        {/* Header */}
        <div className="mb-7">
          <h1 className="text-3xl font-bold text-slate-900">
            {t("My Profile")}
          </h1>

          <p className="mt-2 text-sm text-slate-500">
            {t("Manage your personal information and account details.")}
          </p>
        </div>

        {/* Profile Overview */}
        <div className="mb-7 overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">

          <div className="h-32 bg-gradient-to-r from-blue-700 via-blue-600 to-indigo-600" />

          <div className="px-6 pb-6">
            <div className="-mt-12 flex flex-wrap items-end justify-between gap-4">

              <div className="flex items-end gap-4">
                <div className="flex h-24 w-24 items-center justify-center rounded-2xl border-4 border-white bg-blue-100 text-4xl font-bold text-blue-700 shadow-sm">
                  {initial}
                </div>

                <div className="pb-1">
                  <h2 className="text-xl font-bold text-slate-900">
                    {profile.name}
                  </h2>

                  <p className="text-sm text-slate-500">
                    {profile.email}
                  </p>
                </div>
              </div>

              <span className="mb-2 rounded-full bg-green-100 px-4 py-2 text-xs font-bold text-green-700">
                {t("Active Account")}
              </span>
            </div>

            <div className="mt-6 flex flex-wrap gap-3">
              <span className="rounded-lg bg-blue-50 px-3 py-2 text-sm font-semibold text-blue-700">
                {formatRole(profile.role)}
              </span>

              <span className="rounded-lg bg-slate-100 px-3 py-2 text-sm text-slate-600">
                {t("GeoCommunity AI Member")}
              </span>
            </div>
          </div>
        </div>

        {/* Alerts */}
        {error && (
          <div className="mb-5 rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700">
            {error}
          </div>
        )}

        {success && (
          <div className="mb-5 rounded-xl border border-green-200 bg-green-50 p-4 text-sm text-green-700">
            {success}
          </div>
        )}

        {/* Personal Information */}
        <form onSubmit={handleSave} className="space-y-6">

          <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
            <div className="mb-6">
              <h2 className="text-lg font-bold text-slate-900">
                {t("Personal Information")}
              </h2>

              <p className="mt-1 text-sm text-slate-500">
                {t("Update your personal details below.")}
              </p>
            </div>

            <div className="grid grid-cols-1 gap-5 md:grid-cols-2">

              {/* Name */}
              <div>
                <label className="mb-2 block text-sm font-semibold text-slate-700">
                  {t("Full Name")}
                </label>

                <input
                  type="text"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  minLength={2}
                  maxLength={80}
                  required
                  placeholder={t("Enter your full name")}
                  className="w-full rounded-xl border border-slate-200 px-4 py-3 outline-none transition focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
                />
              </div>

              {/* Email */}
              <div>
                <label className="mb-2 block text-sm font-semibold text-slate-700">
                  {t("Email Address")}
                </label>

                <input
                  type="email"
                  value={profile.email}
                  disabled
                  className="w-full cursor-not-allowed rounded-xl border border-slate-200 bg-slate-100 px-4 py-3 text-slate-500"
                />

                <p className="mt-1 text-xs text-slate-400">
                  {t("Email cannot be changed here.")}
                </p>
              </div>

              {/* Phone */}
              <div>
                <label className="mb-2 block text-sm font-semibold text-slate-700">
                  {t("Phone Number")}
                </label>

                <input
                  type="tel"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  maxLength={20}
                  placeholder={t("Enter your phone number")}
                  className="w-full rounded-xl border border-slate-200 px-4 py-3 outline-none transition focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
                />
              </div>

              {/* Role */}
              <div>
                <label className="mb-2 block text-sm font-semibold text-slate-700">
                  {t("Account Role")}
                </label>

                <input
                  type="text"
                  value={formatRole(profile.role)}
                  disabled
                  className="w-full cursor-not-allowed rounded-xl border border-slate-200 bg-slate-100 px-4 py-3 text-slate-500"
                />
              </div>

            </div>

            <div className="mt-7 flex flex-wrap gap-3">
              <button
                type="submit"
                disabled={saving}
                className="rounded-xl bg-blue-600 px-6 py-3 font-semibold text-white shadow-sm transition hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-50"
              >
                {saving ? t("Saving Changes...") : t("Save Changes")}
              </button>

              <button
                type="button"
                onClick={() => {
                  setName(profile.name);
                  setPhone(profile.phone || "");
                  setError("");
                  setSuccess("");
                }}
                className="rounded-xl border border-slate-200 bg-white px-6 py-3 font-semibold text-slate-600 hover:bg-slate-50"
              >
                {t("Reset")}
              </button>
            </div>
          </div>
        </form>

        {/* Account Information */}
        <div className="mt-6 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
          <h2 className="text-lg font-bold text-slate-900">
            {t("Account Information")}
          </h2>

          <div className="mt-5 grid grid-cols-1 gap-5 sm:grid-cols-2">

            <div>
              <p className="text-xs font-semibold uppercase text-slate-400">
                {t("Account ID")}
              </p>

              <p className="mt-2 break-all text-sm font-medium text-slate-700">
                {profile._id}
              </p>
            </div>

            <div>
              <p className="text-xs font-semibold uppercase text-slate-400">
                {t("Account Type")}
              </p>

              <p className="mt-2 text-sm font-medium text-slate-700">
                {formatRole(profile.role)}
              </p>
            </div>

            <div>
              <p className="text-xs font-semibold uppercase text-slate-400">
                {t("Member Since")}
              </p>

              <p className="mt-2 text-sm font-medium text-slate-700">
                {profile.createdAt
                  ? new Date(profile.createdAt).toLocaleDateString(
                      "en-IN",
                      {
                        day: "numeric",
                        month: "long",
                        year: "numeric",
                      }
                    )
                  : t("Not available")}
              </p>
            </div>
          </div>
        </div>

        {/* Security */}
        <div className="mt-6 rounded-2xl border border-red-100 bg-white p-6 shadow-sm">
          <h2 className="text-lg font-bold text-slate-900">
            {t("Account Security")}
          </h2>

          <p className="mt-2 text-sm text-slate-500">
            {t("Log out of your GeoCommunity AI account on this device.")}
          </p>

          <button
            type="button"
            onClick={handleLogout}
            className="mt-5 rounded-xl border border-red-200 bg-red-50 px-6 py-3 font-semibold text-red-700 hover:bg-red-100"
          >
            {t("Log Out")}
          </button>
        </div>

      </div>
    </div>
  );
}
