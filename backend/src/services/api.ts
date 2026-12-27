import axios from "axios";

const viteEnv = (import.meta as unknown as {
  env?: Record<string, string | undefined>;
}).env;

const api = axios.create({
  baseURL: viteEnv?.VITE_API_URL || "http://localhost:5000/api",
  withCredentials: true,
  timeout: 120000,
  headers: {
    Accept: "application/json"
  }
});

api.interceptors.request.use((config) => {
  const token = localStorage.getItem("geo_token");

  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }

  console.log(
    "API REQUEST:",
    config.method?.toUpperCase(),
    config.baseURL,
    config.url
  );

  return config;
});

export default api;

