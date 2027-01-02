import { defineConfig, devices } from "@playwright/test";

const port = Number(process.env.PORT ?? 4173);
const url = `http://127.0.0.1:${port}`;

export default defineConfig({
  testDir: ".",
  testMatch: "*.spec.js",
  fullyParallel: true,
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 1 : 0,
  reporter: process.env.CI ? [["github"], ["html", { open: "never" }]] : "list",
  use: { baseURL: url, colorScheme: "light", trace: "retain-on-failure" },
  // One file per screenshot, whatever the system. See visual.spec.js.
  snapshotPathTemplate: "screenshots/{arg}{ext}",
  // Enough for a stray pixel in the edge of a letter.
  expect: { toHaveScreenshot: { maxDiffPixels: 20 } },
  projects: [{ name: "chromium", use: { ...devices["Desktop Chrome"] } }],
  webServer: {
    command: "node server.mjs",
    url,
    env: { PORT: String(port) },
    reuseExistingServer: !process.env.CI,
  },
});
