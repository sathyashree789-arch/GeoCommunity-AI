
import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import {
  ArrowUpRight,
  CheckCircle2,
  CircleDot,
  Construction,
  Droplets,
  FileText,
  Lightbulb,
  type LucideIcon,
} from "lucide-react";
import CommunityMap from "./CommunityMap";
import api from "../services/api";
import { useAppSettings } from "../context/SettingsContext";

type Report = {
  _id: string;
  category: string;
  description: string;
  status: string;
};

const categoryIcons: Record<string, LucideIcon> = {
  drainage: Droplets,
  pothole: Construction,
  road_damage: Construction,
  streetlight: Lightbulb,
};

const statusStyles: Record<string, string> = {
  in_progress: "border-amber-200 bg-amber-50 text-amber-700",
  resolved: "border-emerald-200 bg-emerald-50 text-emerald-700",
  rejected: "border-rose-200 bg-rose-50 text-rose-700",
};

const formatLabel = (value: string) =>
  value.replaceAll("_", " ").replace(/\b\w/g, (letter) => letter.toUpperCase());

export default function Dashboard() {
  const { t } = useAppSettings();
  const [reports, setReports] = useState<Report[]>([]);

  useEffect(() => {
    async function loadReports() {
      try {
        const response = await api.get("/reports");
        const data = response.data as {
          reports?: Report[];
          issues?: Report[];
        };
        setReports(Array.isArray(data.reports)
          ? data.reports
          : Array.isArray(data.issues)
            ? data.issues
            : []);
      } catch (error) {
        console.error(error);
        setReports([]);
      }
    }

    loadReports();
  }, []);

  const total = reports.length;

  const pending = reports.filter(
    (r) => !["resolved", "rejected"].includes(r.status)
  ).length;

  const resolved = reports.filter(
    (r) => r.status === "resolved"
  ).length;

  return (
    <main className="page">
      <h1>{t("GeoCommunity AI Dashboard")}</h1>

      <section className="stats">
        <div>{t("Total Reports")}: {total}</div>
        <div>{t("Pending")}: {pending}</div>
        <div>{t("Resolved")}: {resolved}</div>
      </section>

      <h2>{t("Community Infrastructure Map")}</h2>

      <CommunityMap />

      <section className="mt-10 overflow-hidden rounded-3xl border border-slate-200 bg-gradient-to-br from-white via-white to-blue-50/70 p-5 shadow-sm sm:p-7">
        <div className="mb-6 flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-blue-100 text-blue-700">
              <FileText aria-hidden="true" size={23} />
            </div>
            <div>
              <h2 className="text-xl font-bold text-slate-900">
                {t("Recent Reports")}
              </h2>
              <p className="mt-1 text-sm text-slate-500">
                {t("Track the latest updates from your community")}
              </p>
            </div>
          </div>
          <div className="flex items-center gap-3">
            <span className="rounded-full bg-blue-100 px-3 py-1 text-sm font-semibold text-blue-700">
              {reports.length} {t("reports")}
            </span>
            <Link
              to="/my-reports"
              className="inline-flex items-center gap-1 rounded-xl px-3 py-2 text-sm font-semibold text-blue-700 transition hover:bg-blue-100"
            >
              {t("View all")}
              <ArrowUpRight aria-hidden="true" size={16} />
            </Link>
          </div>
        </div>

        {reports.length > 0 ? (
          <div className="grid gap-4 md:grid-cols-2">
            {reports.slice(0, 10).map((report) => {
              const Icon = categoryIcons[report.category] || CircleDot;
              const status = report.status.toLowerCase();
              const statusLabel = formatLabel(status);

              return (
                <article
                  className="group relative overflow-hidden rounded-2xl border border-slate-200 bg-white p-5 transition duration-200 hover:-translate-y-0.5 hover:border-blue-200 hover:shadow-lg hover:shadow-blue-900/5"
                  key={report._id}
                >
                  <div className="absolute -right-8 -top-10 h-28 w-28 rounded-full bg-blue-50 transition group-hover:scale-125" />
                  <div className="relative flex items-start gap-4">
                    <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-blue-50 text-blue-700">
                      <Icon aria-hidden="true" size={21} />
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <h3 className="font-bold text-slate-900">
                          {t(formatLabel(report.category))}
                        </h3>
                        <span
                          className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-xs font-semibold ${
                            statusStyles[status] ||
                            "border-slate-200 bg-slate-50 text-slate-600"
                          }`}
                        >
                          {status === "resolved" ? (
                            <CheckCircle2 aria-hidden="true" size={13} />
                          ) : (
                            <CircleDot aria-hidden="true" size={13} />
                          )}
                          {t(statusLabel)}
                        </span>
                      </div>
                      <p className="mt-3 line-clamp-3 text-sm leading-6 text-slate-600">
                        {report.description}
                      </p>
                      <div className="mt-4 flex items-center gap-2 text-xs font-medium uppercase tracking-wide text-slate-400">
                        <span className="h-1.5 w-1.5 rounded-full bg-blue-500" />
                        {t("Community report")}
                      </div>
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        ) : (
          <div className="rounded-2xl border border-dashed border-slate-300 bg-white/70 px-5 py-10 text-center">
            <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-slate-100 text-slate-500">
              <FileText aria-hidden="true" size={22} />
            </div>
            <h3 className="mt-3 font-semibold text-slate-800">
              {t("No reports yet")}
            </h3>
            <p className="mt-1 text-sm text-slate-500">
              {t("New community reports will appear here.")}
            </p>
          </div>
        )}
      </section>
    </main>
  );
}

