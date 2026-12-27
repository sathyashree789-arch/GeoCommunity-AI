
import {
  BrowserRouter,
  Routes,
  Route,
  Navigate
} from "react-router-dom";

import DashboardLayout from "./layouts/DashboardLayout";
import Dashboard from "./pages/Dashboard";
import CommunityMap from "./pages/CommunityMap";
import NearbyServices from "./pages/NearbyServices";
import AIAnalysis from "./components/AIAnalysis";
import RegisterService from "./pages/RegisterService";
import AdminDashboard from "./pages/AdminDashboard";
import Login from "./pages/Login";
import AdminLogin from "./pages/AdminLogin";
import Register from "./pages/Register";
import MyReports from "./pages/MyReports";
import ReportIssue from "./pages/ReportIssue";
import CommunityFeed from "./pages/CommunityFeed";
import Analytics from "./pages/Analytics";
import ProtectedRoute from "./components/ProtectedRoute";
import AdminRoute from "./components/AdminRoute";
import MaintenanceFinance from "./pages/MaintenanceFinance";
import ServiceProviderRegister from "./pages/ServiceProviderRegister";
import ServiceProviderStatus from "./pages/ServiceProviderStatus";
import Profile from "./pages/Profile";
import Settings from "./pages/Settings";


export default function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/" element={<Navigate to="/login" replace />} />
        <Route path="/login" element={<Login />} />
        <Route path="/admin/login" element={<AdminLogin />} />
        <Route path="/register" element={<Register />} />

        <Route element={<DashboardLayout />}>
          <Route path="/dashboard" element={<Dashboard />} />
          <Route path="/map" element={<CommunityMap />} />
          <Route path="/report" element={<ReportIssue />} />
          <Route path="/services" element={<NearbyServices />} />
          <Route path="/my-reports" element={<MyReports />} />
          <Route path="/ai-classify" element={<AIAnalysis />} />
          <Route path="/register-service" element={<RegisterService />} />
          <Route element={<AdminRoute />}>
            <Route path="/admin" element={<AdminDashboard />} />
          </Route>
          <Route element={<ProtectedRoute />}>
            <Route path="/community" element={<CommunityFeed />} />
          </Route>
          <Route path="/analytics" element={<Analytics />} />
          <Route path="/profile" element={<Profile />} />
          <Route path="/settings" element={<Settings />} />
          <Route path="/maintenance-finance" element={<MaintenanceFinance />} />
          <Route path="/service-provider-register" element={<ServiceProviderRegister />} />
          <Route path="/service-provider-status" element={<ServiceProviderStatus />} />
        </Route>

        <Route path="*" element={<Navigate to="/login" replace />} />
      </Routes>
    </BrowserRouter>
  );
}










