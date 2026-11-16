export const isDemo = import.meta.env.VITE_APP_MODE === "demo";
export const apiBase = (import.meta.env.VITE_API_BASE_URL || "").replace(
  /\/$/,
  "",
);
