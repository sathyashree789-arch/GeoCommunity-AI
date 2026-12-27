
import axios from "axios";

const api = axios.create({
  // Express backend URL
  baseURL: import.meta.env.VITE_API_URL || "http://localhost:5000/api",

  // Allow authentication cookies
  withCredentials: true,

  // Request timeout (60 seconds for AI detection)
  timeout: 60000,

  // Default response format
  headers: {
    Accept: "application/json"
  }
});

// Request interceptor
api.interceptors.request.use(
  (config) => {
    const token = localStorage.getItem("geo_token");

    if (token) {
      config.headers = config.headers || {};
      config.headers.Authorization = `Bearer ${token}`;
    }

    console.log(
      `[API REQUEST] ${config.method?.toUpperCase()} ${config.baseURL}${config.url}`
    );

    return config;
  },
  (error) => {
    console.error("[API REQUEST ERROR]", error);
    return Promise.reject(error);
  }
);

// Response interceptor
api.interceptors.response.use(
  (response) => {
    console.log(
      `[API RESPONSE] ${response.status}`,
      response.config.url
    );

    return response;
  },
  (error) => {
    if (error.response) {
      console.error("[API ERROR]", {
        status: error.response.status,
        url: error.config?.url,
        data: error.response.data
      });
    } else if (error.request) {
      console.error(
        "[API NETWORK ERROR] Backend is not responding.",
        error.message
      );
    } else {
      console.error("[API ERROR]", error.message);
    }

    return Promise.reject(error);
  }
);

export default api;

