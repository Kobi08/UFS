import process from "node:process";
import { defineConfig, loadEnv } from "vite";
import react from "@vitejs/plugin-react";
export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), "VITE_");
  return {
    plugins: [react()],
    resolve: { dedupe: ["react", "react-dom"] },
    define: {
      "import.meta.env.VITE_APP_MODE": JSON.stringify(
        env.VITE_APP_MODE || (mode === "demo" ? "demo" : "live"),
      ),
    },
    server: {
      proxy: {
        "/api": { target: "http://localhost:3000", changeOrigin: true },
      },
    },
  };
});
