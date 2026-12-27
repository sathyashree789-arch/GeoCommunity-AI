
import { Link, NavLink } from "react-router-dom";

import {
  BriefcaseBusiness,
  ClipboardCheck,
  LayoutDashboard,
  Map,
  PlusCircle,
  Sparkles,
  MapPin,
  FileText,
  Users,
  BarChart3,
  Wallet,
  User,
  ShieldCheck,
  Settings,
  LogOut
} from "lucide-react";
import { useAppSettings } from "../context/SettingsContext";

const navigation = [
  {
    name: "Dashboard",
    path: "/dashboard",
    icon: LayoutDashboard
  },
  {
    name: "Community Map",
    path: "/map",
    icon: Map
  },
  {
    name: "Report Issue",
    path: "/report",
    icon: PlusCircle
  },
  {
    name: "AI Road Analysis",
    path: "/ai-classify",
    icon: Sparkles
  },
  {
    name: "Nearby Services",
    path: "/services",
    icon: MapPin
  },
  {
    name: "My Reports",
    path: "/my-reports",
    icon: FileText
  },
  {
    name: "Community Feed",
    path: "/community",
    icon: Users
  },
  {
    name: "Analytics",
    path: "/analytics",
    icon: BarChart3
  },

  {
    name: "Maintenance Finance",
    path: "/maintenance-finance",
    icon: Wallet
  },
  {
    name: "Profile",
    path: "/profile",
    icon: User
  }
];

export default function Sidebar() {
  const { t } = useAppSettings();
  let isAdmin = false;
  try {
    const user = JSON.parse(localStorage.getItem("geo_user") || "{}");
    isAdmin = user?.role === "admin";
  } catch {
    isAdmin = false;
  }

  const navItems = isAdmin
    ? [
        ...navigation,
        {
          name: "Admin Dashboard",
          path: "/admin",
          icon: ShieldCheck
        }
      ]
    : navigation;

  return (
    <aside className="w-64 min-h-screen bg-[#10243A] text-white p-5 flex flex-col">

      <div className="mb-10">
        <h1 className="text-xl font-bold">
          GeoCommunity<span className="text-teal-400"> AI</span>
        </h1>

        <p className="text-xs text-slate-400 mt-2">
          Smart Community Intelligence
        </p>
      </div>

      <nav className="flex-1 space-y-2">

        {navItems.map((item) => {
          const Icon = item.icon;

          return (
            <NavLink
              key={item.path}
              to={item.path}
              className={({ isActive }) =>
                `flex items-center gap-3 px-4 py-3 rounded-xl
                transition-all duration-200
                ${
                  isActive
                    ? "bg-teal-500 text-white shadow-lg"
                    : "text-slate-300 hover:bg-slate-700"
                }`
              }
            >
              <Icon size={19} />

              <span className="text-sm font-medium">
                {t(item.name)}
              </span>

            </NavLink>
          );
        })}

        <Link
          to="/service-provider-register"
          className="flex items-center gap-3 rounded-xl px-4 py-3 text-sm font-medium text-slate-300 transition-colors hover:bg-slate-700"
        >
          <BriefcaseBusiness size={19} />
          {t("Become a Service Provider")}
        </Link>

        <Link
          to="/service-provider-status"
          className="flex items-center gap-3 rounded-xl px-4 py-3 text-sm font-medium text-slate-300 transition-colors hover:bg-slate-700"
        >
          <ClipboardCheck size={19} />
          {t("Application Status")}
        </Link>

      </nav>

      <div className="border-t border-slate-700 pt-4 space-y-3">

        <Link
          to="/settings"
          className="flex gap-3 items-center text-slate-300 hover:text-white"
        >
          <Settings size={18} />
          {t("Settings")}
        </Link>

        <button
          onClick={() => {
            localStorage.removeItem("geo_token");
            localStorage.removeItem("geo_user");
            localStorage.removeItem("geocommunity-auth");
            localStorage.removeItem("token");
            window.location.href = "/login";
          }}
          className="flex gap-3 items-center text-red-300"
        >
          <LogOut size={18} />
          {t("Logout")}
        </button>

      </div>

    </aside>
  );
}
