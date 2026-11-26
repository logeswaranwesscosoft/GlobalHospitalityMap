import axios from "axios";

const isDev = import.meta.env.DEV;

// Base URL: In local development, proxies through /backend/api to avoid CORS issues.
// In production, uses https://globalhospitalitymap.com/backend/api
export const BASE_URL = isDev
  ? "/backend/api"
  : (import.meta.env.VITE_API_BASE_URL || "https://globalhospitalitymap.com/backend/api");

export const api = axios.create({
  baseURL: BASE_URL,
  headers: {
    "Content-Type": "application/json",
    "Accept": "application/json",
  },
});

// Request interceptor
api.interceptors.request.use(
  (config) => {
    const token = localStorage.getItem("token") || localStorage.getItem("ghm-auth-token");
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    if (config.data instanceof FormData && config.headers) {
      delete config.headers["Content-Type"];
    }
    return config;
  },
  (error) => {
    return Promise.reject(error);
  }
);

// Response interceptor
api.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response && error.response.status === 401) {
      localStorage.removeItem("token");
      localStorage.removeItem("ghm-auth-token");
      localStorage.removeItem("user");
      localStorage.removeItem("ghm-auth-user");
      // Optional: Redirect to login or reload to reset auth state
      // window.location.href = '/login';
    }
    return Promise.reject(error);
  }
);

export function setStoredToken(token: string): void {
  localStorage.setItem("token", token);
  localStorage.setItem("ghm-auth-token", token);
}

export function getStoredToken(): string | null {
  return localStorage.getItem("token") || localStorage.getItem("ghm-auth-token");
}

export function removeStoredToken(): void {
  localStorage.removeItem("token");
  localStorage.removeItem("ghm-auth-token");
  localStorage.removeItem("user");
  localStorage.removeItem("ghm-auth-user");
}

export default api;
