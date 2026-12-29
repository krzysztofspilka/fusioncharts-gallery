import { defineConfig, devices } from "@playwright/test";
import { NOTICE } from "./src/components/site/notice";

/**
 * The browser suite runs against the static build, served by `astro preview`. Set SITE_BASE, as for the build, to
 * test the site under a sub-path.
 */
const PORT = Number(process.env.PORT ?? 4322);
// CI builds once and hands dist/ to the browser job; SKIP_BUILD=1 serves that build as it is.
const BUILD = process.env.SKIP_BUILD === "1" ? "" : "pnpm build && ";
const BASE = (process.env.SITE_BASE ?? "").replace(/\/+$/, "");
const BASE_URL = `http://127.0.0.1:${PORT}${BASE}`;

export default defineConfig({
  testDir: "./tests",
  // Unit tests in tests/unit run with Vitest (`pnpm test:unit`).
  testIgnore: /unit\//,
  fullyParallel: true,
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 2 : 0,
  workers: process.env.CI ? 2 : undefined,
  timeout: 60_000,
  reporter: [["list"], ["html", { open: "never" }]],
  use: {
    baseURL: BASE_URL,
    // The specs read the pages as a reader does who has closed the notice at the top. notice.spec.ts tests the notice.
    storageState: { cookies: [], origins: [{ origin: new URL(BASE_URL).origin, localStorage: [{ name: "fc-notice", value: NOTICE.version }] }] },
    trace: "on-first-retry",
  },
  webServer: {
    command: `${BUILD}pnpm exec astro preview --host 127.0.0.1 --port ${PORT}`,
    url: BASE_URL,
    reuseExistingServer: !process.env.CI,
    timeout: 600_000,
    // Keeps `astro preview` in the foreground, where Playwright can stop it, even when a coding agent starts the suite.
    env: { ASTRO_PREVIEW_BACKGROUND: "0" },
  },
  projects: [
    {
      name: "chromium",
      use: { ...devices["Desktop Chrome"] },
    },
    {
      name: "mobile",
      use: { ...devices["Pixel 7"] },
      // Whole file names: checks that run in Node, every demo page, the redirects and the security headers need no
      // second, phone-sized run.
      testIgnore: [/unit\//, /\/(csp|demos|discovery|react-snippets|redirects|snippets)\.spec\.ts$/],
    },
  ],
});
