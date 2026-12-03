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
      includeAssets: ["icon.svg", "apple-touch-icon.png"],
      workbox: {
        // Everything the app needs is precached, so a plan, the list and the kitchen all work with no connection.
        globPatterns: ["**/*.{js,css,html,svg,png,json,wasm}"],
        maximumFileSizeToCacheInBytes: 6_000_000,
        navigateFallback: "index.html",
        cleanupOutdatedCaches: true,
      },
      manifest: {
        id: "./",
        name: "Kirby",
        short_name: "Kirby",
        description: "The grocery list that does the nutrition math.",
        lang: "en",
        start_url: "./",
        scope: "./",
        display: "standalone",
        orientation: "portrait",
        theme_color: "#1E6B45",
        background_color: "#FFFFFF",
        categories: ["food", "health", "shopping"],
        icons: [
          { src: "icon-192.png", sizes: "192x192", type: "image/png", purpose: "any" },
          { src: "icon-512.png", sizes: "512x512", type: "image/png", purpose: "any" },
          { src: "icon-maskable-512.png", sizes: "512x512", type: "image/png", purpose: "maskable" },
          { src: "icon.svg", sizes: "any", type: "image/svg+xml", purpose: "any" },
        ],
        shortcuts: [
          { name: "Shopping list", short_name: "List", url: "./#/list", icons: [{ src: "icon-192.png", sizes: "192x192", type: "image/png" }] },
          { name: "Scan a package", short_name: "Scan", url: "./#/scan", icons: [{ src: "icon-192.png", sizes: "192x192", type: "image/png" }] },
        ],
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
