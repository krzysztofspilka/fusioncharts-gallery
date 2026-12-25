import { defineConfig } from "@playwright/test";

export default defineConfig({
  testDir: "tests",
  use: {
    baseURL: "http://localhost:4350",
    // The page listens to this setting and draws its charts without animation.
    reducedMotion: "reduce",
  },
  webServer: {
    command: "pnpm build && pnpm preview --port 4350 --strictPort",
    url: "http://localhost:4350",
  },
});
