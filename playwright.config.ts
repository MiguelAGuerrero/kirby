import { existsSync } from "node:fs";
import { defineConfig, devices } from "@playwright/test";

/**
 * Pre-installed Chromium in the cloud dev container (this project pins its own @playwright/test). Elsewhere, e.g. on CI
 * after `npx playwright install chromium`, the path doesn't exist and Playwright's own browser is used.
 */
const PREINSTALLED = process.env.PW_CHROMIUM ?? "/opt/pw-browsers/chromium";
const launchOptions = existsSync(PREINSTALLED) ? { executablePath: PREINSTALLED } : {};
/** `PW_PORT` lets parallel checkouts run their own preview server without reusing another's. */
const PORT = Number(process.env.PW_PORT ?? 4173);

export default defineConfig({
  testDir: "e2e",
  timeout: 90_000,
  expect: { timeout: 30_000 },
  fullyParallel: false,
  workers: 2,
  reporter: [["list"]],
  use: {
    baseURL: `http://localhost:${PORT}`,
    trace: "off",
    serviceWorkers: "block",
  },
  projects: [
    { name: "phone", use: { ...devices["Pixel 5"], launchOptions } },
    { name: "narrow-360", use: { viewport: { width: 360, height: 740 }, isMobile: true, hasTouch: true, launchOptions } },
  ],
  webServer: {
    command: `npx vite preview --port ${PORT} --strictPort`,
    url: `http://localhost:${PORT}`,
    reuseExistingServer: true,
    timeout: 60_000,
  },
});
