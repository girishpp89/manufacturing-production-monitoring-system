import { defineConfig, devices } from "@playwright/test";
import { SESSION_COOKIE, SESSION_VALUE } from "./src/lib/auth";
import { ONBOARDING_SEEN } from "./tests/e2e/support/storage";

const PORT = 3100;
const baseURL = `http://localhost:${PORT}`;

// Browser flows run against the production build so results reflect what is submitted.
// The three target viewports from the brief are separate projects; 320px and
// intermediate widths are set per test where needed.
export default defineConfig({
  testDir: "./tests/e2e",
  fullyParallel: true,
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 1 : 0,
  reporter: [["list"], ["html", { open: "never" }]],
  use: {
    baseURL,
    trace: "retain-on-failure",
    timezoneId: "Asia/Kolkata",
    locale: "en-IN",
    // Every test starts signed in to the demo (tests/e2e/auth.spec.ts clears this to cover
    // the sign-in and Log out flows).
    storageState: {
      cookies: [
        { name: SESSION_COOKIE, value: SESSION_VALUE, domain: "localhost", path: "/", expires: -1, httpOnly: false, secure: false, sameSite: "Lax" },
      ],
      // The first-run tour counts as seen, so its welcome dialog doesn't cover the pages under
      // test; tests/e2e/onboarding.spec.ts starts without this entry.
      origins: [{ origin: baseURL, localStorage: [ONBOARDING_SEEN] }],
    },
  },
  projects: [
    {
      name: "desktop-1440",
      use: { ...devices["Desktop Chrome"], viewport: { width: 1440, height: 1024 } },
    },
    {
      name: "tablet-768",
      use: { ...devices["Desktop Chrome"], viewport: { width: 768, height: 1024 }, hasTouch: true },
    },
    {
      name: "mobile-390",
      use: { ...devices["Desktop Chrome"], viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true },
    },
  ],
  webServer: {
    command: `npm run start -- --port ${PORT}`,
    url: baseURL,
    reuseExistingServer: !process.env.CI,
    timeout: 120_000,
  },
});
