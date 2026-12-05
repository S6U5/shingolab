import path from "node:path";
import { defineConfig, devices } from "@playwright/test";

const isCI = !!process.env.CI;
const isDev = process.env.E2E_MODE === "dev";
const PORT = isDev ? 4321 : 4322;
const baseURL = `http://localhost:${PORT}`;

export default defineConfig({
  testDir: "./tests",
  fullyParallel: true,
  forbidOnly: isCI,
  retries: isCI ? 2 : 0,
  workers: isCI ? "50%" : undefined,
  reporter: isCI ? [["list"], ["html", { open: "never" }]] : "html",
  expect: { timeout: 10_000 },
  use: {
    baseURL,
    trace: "on-first-retry",
    screenshot: "only-on-failure",
    video: "retain-on-failure",
  },
  projects: [
    { name: "chromium", use: { ...devices["Desktop Chrome"] } },
    { name: "webkit", use: { ...devices["Desktop Safari"] } },
    { name: "mobile-chrome", use: { ...devices["Pixel 7"] } },
  ],
  // 既定は production build を preview して検証する (dist 含めた CI 通り)。
  // ローカルで draft 等を見たい場合は E2E_MODE=dev で dev サーバに切替可能。
  webServer: {
    command: isDev
      ? "pnpm --filter @shingolab/web dev --port 4321 --host"
      : "pnpm --filter @shingolab/web build && pnpm --filter @shingolab/web preview --port 4322 --host",
    url: baseURL,
    reuseExistingServer: !isCI,
    // ビルドは回廊用の画像の圧縮 (AVIF。1 枚 5〜20 秒) に時間がかかり、制作物の画像が増えるほど延びる。
    // CI で 2 分 20 秒かかった時点で 120 秒の上限を超えたので、余裕を持たせる
    timeout: 300_000,
    cwd: path.resolve(import.meta.dirname, "../../"),
  },
});
