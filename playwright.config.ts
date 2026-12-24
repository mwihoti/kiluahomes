import { defineConfig } from "@playwright/test";
import { existsSync } from "node:fs";
if (!process.env.DATABASE_URL) process.loadEnvFile(".env.local");
if (process.env.KH_SANDBOX !== "true")
  throw Error("Browser tests require the sandbox");
export default defineConfig({
  testDir: "tests/browser",
  timeout: 60000,
  workers: 1,
  use: {
    baseURL: process.env.APP_URL,
    launchOptions: {
      executablePath: existsSync("/usr/bin/chromium")
        ? "/usr/bin/chromium"
        : undefined,
      args: ["--enable-unsafe-swiftshader"],
    },
  },
  webServer: {
    command: "npm start",
    url: "http://127.0.0.1:3000",
    reuseExistingServer: !process.env.CI,
  },
});
