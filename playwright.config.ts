import { defineConfig, devices } from "@playwright/test";

const PORT = 4173;
const LOCAL_URL = `http://localhost:${PORT}/tuner-metronome/`;

// テストの対象。既定は、本番と同じ設定でビルドしたものを vite preview で配信したもの。
// BASE_URL を指定すると、サーバーを起動せずにその URL（公開中のサイトなど）に向ける。
// サブパス（/tuner-metronome/ など）で動くものにも向けられるように、末尾を / にそろえ、
// テストでは page.goto("./") のように相対パスで開く。
const target = process.env.BASE_URL ?? LOCAL_URL;
const baseURL = target.endsWith("/") ? target : `${target}/`;

export default defineConfig({
  testDir: "tests/e2e",
  fullyParallel: true,
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 1 : 0,
  reporter: process.env.CI ? [["list"], ["html", { open: "never" }]] : "list",
  use: {
    baseURL,
    locale: "ja-JP",
    trace: "retain-on-failure",
  },
  projects: [
    {
      // 既定の headless shell では getUserMedia が NotSupportedError になり、偽のマイクを使えない。
      // channel: "chromium" で、フル版の Chromium を新しいヘッドレスモードで動かす。
      name: "chromium",
      use: { ...devices["Desktop Chrome"], channel: "chromium" },
    },
    {
      // 音の検証は Chromium の偽のマイクや起動オプションに頼るので、WebKit では画面操作だけを確かめる
      name: "webkit",
      use: { ...devices["Desktop Safari"] },
      testIgnore: /sound\//,
    },
  ],
  webServer: process.env.BASE_URL
    ? undefined
    : {
        command: `npm run build && npm run preview -- --port ${PORT} --strictPort`,
        url: LOCAL_URL,
        reuseExistingServer: !process.env.CI,
        timeout: 120_000,
      },
});
