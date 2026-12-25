import react from "@vitejs/plugin-react";
import { defineConfig } from "vite";

// While you work, Vite serves the page and passes every call to /api on to the server.
export default defineConfig({
  root: import.meta.dirname,
  plugins: [react()],
  server: { proxy: { "/api": "http://localhost:3001" } },
});
