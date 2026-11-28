import { defineConfig, devices } from "@playwright/test";

/** Pre-installed Chromium (this project pins its own @playwright/test). */
const CHROME = process.env.PW_CHROMIUM ?? "/opt/pw-browsers/chromium";

export default defineConfig({
  testDir: "e2e",
  timeout: 90_000,
  expect: { timeout: 30_000 },
  fullyParallel: false,
  workers: 2,
  reporter: [["list"]],
  use: {
    baseURL: "http://localhost:4173",
    trace: "off",
    serviceWorkers: "block",
  },
  projects: [
    { name: "phone", use: { ...devices["Pixel 5"], launchOptions: { executablePath: CHROME } } },
    { name: "narrow-360", use: { viewport: { width: 360, height: 740 }, isMobile: true, hasTouch: true, launchOptions: { executablePath: CHROME } } },
  ],
  webServer: {
    command: "npx vite preview --port 4173 --strictPort",
    url: "http://localhost:4173",
    reuseExistingServer: true,
    timeout: 60_000,
  },
});
