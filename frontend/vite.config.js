import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

// The built site is written into Django's static folder so one Vercel project serves everything.
export default defineConfig(({ command }) => ({
  plugins: [react()],
  base: command === "build" ? "/static/app/" : "/",
  build: { outDir: "../shop/static/app", emptyOutDir: true, chunkSizeWarningLimit: 700 },
  server: { proxy: { "/api": "http://127.0.0.1:8000", "/photo": "http://127.0.0.1:8000", "/static/catalog": "http://127.0.0.1:8000" } },
}));
