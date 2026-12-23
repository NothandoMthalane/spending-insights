import { defineConfig, devices } from "@playwright/test";

const BASE_URL = process.env.E2E_BASE_URL ?? "http://localhost:3000";

const BYPASS_SECRET = process.env.VERCEL_AUTOMATION_BYPASS_SECRET;

const PHONE = { width: 360, height: 800 };

export default defineConfig({
  testDir: "./e2e",
  fullyParallel: true,
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 1 : 0,
  reporter: process.env.CI
    ? [["github"], ["html", { open: "never" }]]
    : [["list"], ["html", { open: "never" }]],
  use: {
    baseURL: BASE_URL,
    trace: BYPASS_SECRET ? "off" : "retain-on-failure",
    extraHTTPHeaders: BYPASS_SECRET
      ? {
          "x-vercel-protection-bypass": BYPASS_SECRET,
          "x-vercel-set-bypass-cookie": "true",
        }
      : undefined,
  },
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
