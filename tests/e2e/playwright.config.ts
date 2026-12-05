import { defineConfig, devices } from "@playwright/test";

// テストの対象。既定は公開中のデモ。BASE_URL で、ローカルのサーバーなどに向けられる。
// サブパス（/tuner-metronome/ など）で動くものにも向けられるように、末尾を / にそろえ、
// テストでは page.goto("./") のように相対パスで開く。
const target = process.env.BASE_URL ?? "https://yellow-wave-0100ef400.1.azurestaticapps.net/";
const baseURL = target.endsWith("/") ? target : `${target}/`;

export default defineConfig({
  testDir: ".",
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
});
