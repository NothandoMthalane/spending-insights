import { defineConfig, devices } from "@playwright/test";

// The tests run against an app that is already up: the Docker container in CI
// and locally, or the private deployment in the release pipeline.
const BASE_URL = process.env.E2E_BASE_URL ?? "http://localhost:3000";

// Vercel's deployment protection blocks the private URL; this header lets the
// release pipeline through. It is empty everywhere else.
const BYPASS_SECRET = process.env.VERCEL_AUTOMATION_BYPASS_SECRET;

const PHONE = { width: 360, height: 800 };

export default defineConfig({
  testDir: "./e2e",
  fullyParallel: true,
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 1 : 0,
  // GitHub's ubuntu-latest runners have 4 cores; Playwright's CI default would use only 2.
  workers: process.env.CI ? 4 : undefined,
  reporter: process.env.CI
    ? [["github"], ["html", { open: "never" }]]
    : [["list"], ["html", { open: "never" }]],
  use: {
    baseURL: BASE_URL,
    // A trace records request headers, so none is kept when the bypass secret
    // is in use; the report would otherwise carry it.
    trace: BYPASS_SECRET ? "off" : "retain-on-failure",
    extraHTTPHeaders: BYPASS_SECRET
      ? {
          "x-vercel-protection-bypass": BYPASS_SECRET,
          "x-vercel-set-bypass-cookie": "true",
        }
      : undefined,
  },
  // Phone and desktop show different menus, so every journey runs at both.
  projects: [
    { name: "chromium-desktop", use: { ...devices["Desktop Chrome"] } },
    {
      name: "chromium-phone",
      use: { ...devices["Desktop Chrome"], viewport: PHONE },
    },
    { name: "webkit-desktop", use: { ...devices["Desktop Safari"] } },
    {
      name: "webkit-phone",
      use: { ...devices["Desktop Safari"], viewport: PHONE },
    },
  ],
});
