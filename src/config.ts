const rawBaseUrl = import.meta.env.VITE_API_BASE_URL?.trim() || "http://localhost:8080";

export const config = {
  apiBaseUrl: rawBaseUrl.replace(/\/+$/, ""),
  tokenKey: "nasms_token",
} as const;
