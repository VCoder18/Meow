import react from "@vitejs/plugin-react";
import { defineConfig } from "vite";

export default defineConfig({
  plugins: [react()],
  server: {
    // Bind IPv4 explicitly so "localhost" and "127.0.0.1" reach the same
    // server. Without this a second dev server can silently bind ::1 and
    // serve a stale bundle while the browser thinks it is on the same port.
    host: "127.0.0.1",
    port: 5173,
    strictPort: true,
  },
});
