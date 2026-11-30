/// <reference types="vitest" />
import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import { VitePWA } from "vite-plugin-pwa";

export default defineConfig({
  // GitHub Pages serves the app from /kirby/ (set KIRBY_BASE=/kirby/ in the Pages workflow); local, preview and E2E use /.
  base: process.env.KIRBY_BASE ?? "/",
  plugins: [
    react(),
    VitePWA({
      registerType: "autoUpdate",
      includeAssets: ["icon.svg"],
      workbox: { globPatterns: ["**/*.{js,css,html,svg,json,wasm}"], maximumFileSizeToCacheInBytes: 6_000_000 },
      manifest: {
        name: "Kirby",
        short_name: "Kirby",
        description: "The grocery list that does the nutrition math.",
        theme_color: "#1E6B45",
        background_color: "#FFFFFF",
        display: "standalone",
        icons: [{ src: "icon.svg", sizes: "any", type: "image/svg+xml", purpose: "any" }],
      },
    }),
  ],
  worker: { format: "es" },
  test: {
    environment: "node",
    include: ["src/**/*.test.ts", "src/**/*.test.tsx", "ingest/**/*.test.ts", "scripts/**/*.test.ts"],
    testTimeout: 60_000,
  },
});
