import { defineConfig } from "@playwright/test";
/** Uses the Chrome that is already installed. Start the site first, or let this start it after `pnpm build`. */
export default defineConfig({
  testDir: "e2e", timeout: 60_000, fullyParallel: true, workers: 4, reporter: "list", outputDir: "test-results",
  use: { baseURL: process.env.BASE_URL ?? "http://localhost:3112", channel: "chrome", trace: "retain-on-failure" },
  projects: [{ name: "phone", use: { viewport: { width: 390, height: 844 }, hasTouch: true } }, { name: "desktop", use: { viewport: { width: 1440, height: 900 } } }],
  webServer: { command: "pnpm start --port 3112", url: "http://localhost:3112", reuseExistingServer: true },
});
