const rawBaseUrl = import.meta.env.VITE_API_BASE_URL ?? "https://accompany-ravioli-drapery.ngrok-free.dev";//"http://localhost:8080";

export const config = {
  apiBaseUrl: rawBaseUrl.replace(/\/+$/, ""),
  tokenKey: "nasms_token",
} as const;
