/// <reference types="vitest" />
import { createReadStream, readFileSync } from "node:fs";
import { createRequire } from "node:module";
import { dirname, join } from "node:path";
import { defineConfig, type Plugin } from "vite";
import react from "@vitejs/plugin-react";
import { VitePWA } from "vite-plugin-pwa";

/**
 * The label reader's files (Tesseract worker, WebAssembly cores and English data), served from Kirby's own ocr/
 * folder under fixed names. The library would otherwise download them from a CDN; Kirby makes no third-party
 * requests for code. They are large, so they are fetched on first use and cached then, not precached.
 */
function ocrAssets(): Plugin {
  const require = createRequire(import.meta.url);
  const core = dirname(require.resolve("tesseract.js-core/package.json"));
  const files: Record<string, string> = {
    "worker.min.js": join(dirname(require.resolve("tesseract.js/package.json")), "dist/worker.min.js"),
    "tesseract-core-lstm.wasm.js": join(core, "tesseract-core-lstm.wasm.js"),
    "tesseract-core-simd-lstm.wasm.js": join(core, "tesseract-core-simd-lstm.wasm.js"),
    "tesseract-core-relaxedsimd-lstm.wasm.js": join(core, "tesseract-core-relaxedsimd-lstm.wasm.js"),
    "eng.traineddata.gz": join(dirname(require.resolve("@tesseract.js-data/eng/package.json")), "4.0.0_best_int/eng.traineddata.gz"),
  };
  return {
    name: "kirby-ocr-assets",
    generateBundle() {
      for (const [name, path] of Object.entries(files)) this.emitFile({ type: "asset", fileName: `ocr/${name}`, source: readFileSync(path) });
    },
    configureServer(server) {
      server.middlewares.use((req, res, next) => {
        const m = /\/ocr\/([\w.-]+)(?:\?.*)?$/.exec(req.url ?? "");
        const path = m ? files[m[1]!] : undefined;
        if (!path) return next();
        res.setHeader("Content-Type", path.endsWith(".js") ? "text/javascript" : "application/octet-stream");
        createReadStream(path).pipe(res);
      });
    },
  };
}

export default defineConfig({
  // GitHub Pages serves the app from /kirby/ (set KIRBY_BASE=/kirby/ in the Pages workflow); local, preview and E2E use /.
  base: process.env.KIRBY_BASE ?? "/",
  plugins: [
    react(),
    ocrAssets(),
    VitePWA({
      registerType: "autoUpdate",
      includeAssets: ["icon.svg", "apple-touch-icon.png"],
      workbox: {
        // Everything the app needs is precached, so a plan, the list and the kitchen all work with no connection.
        globPatterns: ["**/*.{js,css,html,svg,png,json,wasm}"],
        // The label reader (about 7 MB in use) is downloaded the first time a label is photographed, then kept.
        globIgnores: ["ocr/**"],
        runtimeCaching: [{ urlPattern: /\/ocr\//, handler: "CacheFirst", options: { cacheName: "kirby-ocr", expiration: { maxEntries: 8 } } }],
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
