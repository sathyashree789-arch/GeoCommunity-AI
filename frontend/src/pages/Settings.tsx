import { Link } from "react-router-dom";
import { useAppSettings, type AppLanguage, type AppTheme } from "../context/SettingsContext";

const notificationOptions = [
  {
    key: "communityUpdates",
    label: "Community updates"
  },
  {
    key: "serviceUpdates",
    label: "Service provider updates"
  },
  {
    key: "announcements",
    label: "Announcements"
  }
] as const;

export default function Settings() {
  const { settings, setSetting, setNotification, t } = useAppSettings();

  return (
    <div className="mx-auto max-w-4xl space-y-6">
      <header>
        <h1 className="text-3xl font-bold text-slate-900">
          {t("Settings")}
        </h1>
        <p className="mt-2 text-sm text-slate-500">
          {t("Manage your appearance, notifications, language, and privacy preferences.")}
        </p>
      </header>

      <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
        <h2 className="text-lg font-bold text-slate-900">
          {t("Appearance")}
        </h2>
        <p className="mt-1 text-sm text-slate-500">
          {t("Choose how GeoCommunity AI looks on this device.")}
        </p>

        <label className="mt-5 block max-w-sm">
          <span className="mb-2 block text-sm font-medium text-slate-700">
            {t("Theme")}
          </span>
          <select
            value={settings.theme}
            onChange={(event) =>
              setSetting("theme", event.target.value as AppTheme)
            }
            className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2.5 text-slate-900"
          >
            <option value="light">{t("Light")}</option>
            <option value="dark">{t("Dark")}</option>
            <option value="system">{t("System")}</option>
          </select>
        </label>
      </section>

      <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
        <h2 className="text-lg font-bold text-slate-900">
          {t("Notifications")}
        </h2>
        <p className="mt-1 text-sm text-slate-500">
          {t("Choose which updates you want to receive.")}
        </p>

        <div className="mt-4 divide-y divide-slate-100">
          {notificationOptions.map(({ key, label }) => (
            <label
              key={key}
              className="flex cursor-pointer items-center justify-between gap-4 py-3"
            >
              <span className="text-sm font-medium text-slate-700">
                {t(label)}
              </span>
              <input
                type="checkbox"
                checked={settings.notifications[key]}
                onChange={(event) =>
                  setNotification(key, event.target.checked)
                }
                className="h-4 w-4 accent-teal-600"
              />
            </label>
          ))}
        </div>

        <p className="mt-3 text-xs text-slate-500">
          {t("Notification preferences are saved on this device.")}
        </p>
      </section>

      <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
        <h2 className="text-lg font-bold text-slate-900">
          {t("Language")}
        </h2>
        <p className="mt-1 text-sm text-slate-500">
          {t("Choose the language used across the app.")}
        </p>

        <label className="mt-5 block max-w-sm">
          <span className="sr-only">{t("Language")}</span>
          <select
            value={settings.language}
            onChange={(event) =>
              setSetting("language", event.target.value as AppLanguage)
            }
            className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2.5 text-slate-900"
          >
            <option value="en">English</option>
            <option value="ta">தமிழ்</option>
            <option value="hi">हिन्दी</option>
            <option value="te">తెలుగు</option>
          </select>
        </label>
      </section>

      <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
        <h2 className="text-lg font-bold text-slate-900">
          {t("Privacy and location")}
        </h2>
        <p className="mt-1 text-sm text-slate-500">
          {t("Control whether Nearby Services can access your location automatically.")}
        </p>

        <label className="mt-5 flex cursor-pointer items-start justify-between gap-4">
          <span>
            <span className="block text-sm font-medium text-slate-700">
              {t("Allow automatic location in Nearby Services")}
            </span>
            <span className="mt-1 block text-xs text-slate-500">
              {t("When disabled, the app will not request your location on the Nearby Services page.")}
            </span>
          </span>
          <input
            type="checkbox"
            checked={settings.allowNearbyLocation}
            onChange={(event) =>
              setSetting("allowNearbyLocation", event.target.checked)
            }
            className="mt-1 h-4 w-4 accent-teal-600"
          />
        </label>
      </section>

      <section className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
        <div>
          <h2 className="text-lg font-bold text-slate-900">
            {t("Profile and account")}
          </h2>
          <p className="mt-1 text-sm text-slate-500">
            {t("Update your name and contact information.")}
          </p>
        </div>
        <Link
          to="/profile"
          className="rounded-lg bg-teal-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-teal-700"
        >
          {t("Open Profile")}
        </Link>
      </section>

      <p className="text-center text-xs text-slate-500">
        {t("Settings are saved on this device.")}
      </p>
    </div>
  );
}
