
import axios from "axios";

// ========================================
// API BASE URL CONFIGURATION
// ========================================

const API_BASE_URL = import.meta.env.VITE_API_URL;

if (!API_BASE_URL) {
  throw new Error(
    "VITE_API_URL is not configured. Check your frontend environment variables."
  );
}

// ========================================
// AXIOS INSTANCE
// ========================================

const api = axios.create({
  baseURL: API_BASE_URL.replace(/\/+$/, ""),
  withCredentials: true,
  timeout: 60000,

  headers: {
    Accept: "application/json",
  },
});

// ========================================
// REQUEST INTERCEPTOR
// ========================================

api.interceptors.request.use(
  (config) => {
    const token = localStorage.getItem("geo_token");

    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }

    return config;
  },
  (error) => {
    return Promise.reject(error);
  }
);

// ========================================
// RESPONSE INTERCEPTOR
// ========================================

api.interceptors.response.use(
  (response) => {
    return response;
  },

  (error) => {
    if (error.response) {
      console.error(
        "API Error:",
        error.response.status,
        error.response.data
      );

      // Handle expired authentication sessions.
      if (
        error.response.status === 401 &&
        !error.config?.url?.includes("/auth/login") &&
        !error.config?.url?.includes("/auth/register") &&
        !error.config?.url?.includes("/auth/admin/login")
      ) {
        localStorage.removeItem("geo_token");
        localStorage.removeItem("geo_user");
      }
    } else if (error.request) {
      console.error(
        "Network Error: Backend server is not responding.",
        error.message
      );
    } else {
      console.error("Request Error:", error.message);
    }

    return Promise.reject(error);
  }
);

export default api;
