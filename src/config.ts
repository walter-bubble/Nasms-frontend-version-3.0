const rawBaseUrl = import.meta.env.VITE_API_BASE_URL?.trim() || "https://nasms-backend.onrender.com";

export const config = {
  apiBaseUrl: rawBaseUrl.replace(/\/+$/, ""),
  tokenKey: "nasms_token",
} as const;
