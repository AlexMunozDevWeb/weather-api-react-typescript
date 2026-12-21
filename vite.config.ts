/// <reference types="vitest/config" />
import { defineConfig } from "vite";
import react from "@vitejs/plugin-react-swc";

// Headers shared by the dev server and the preview of the production build.
// X-XSS-Protection is intentionally omitted: it is deprecated and can introduce
// issues in old browsers; the CSP below is the modern replacement.
const baseHeaders = {
  "X-Content-Type-Options": "nosniff",
  "X-Frame-Options": "DENY",
  "Referrer-Policy": "strict-origin-when-cross-origin",
  "Permissions-Policy": "geolocation=(self), camera=(), microphone=()",
};

// Only the origins the app really uses. Not applied to `vite dev`, whose
// hot reload injects inline scripts. Copy it to your host for production
// (see docs/deployment.md).
export const contentSecurityPolicy = [
  "default-src 'self'",
  "script-src 'self'",
  "style-src 'self' https://fonts.googleapis.com",
  "font-src 'self' https://fonts.gstatic.com",
  "img-src 'self' data: https://tile.openstreetmap.org https://tile.openweathermap.org",
  "connect-src 'self' https://api.openweathermap.org",
  "object-src 'none'",
  "base-uri 'self'",
  "form-action 'self'",
  "frame-ancestors 'none'",
].join("; ");

// https://vite.dev/config/
export default defineConfig({
  plugins: [react()],
  server: {
    headers: baseHeaders,
  },
  preview: {
    headers: {
      ...baseHeaders,
      "Content-Security-Policy": contentSecurityPolicy,
    },
  },
  test: {
    environment: "node",
    include: ["src/**/*.test.ts"],
  },
});
