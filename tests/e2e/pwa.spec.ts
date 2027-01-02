import type { Page } from "@playwright/test";
import { app, expect, test } from "./fixtures";

type ManifestIcon = { src: string; sizes: string; type?: string; purpose?: string };

// link[rel=manifest] が指す manifest を読む。icons の src は、manifest の URL を基準にした絶対 URL に直す
async function readManifest(page: Page) {
  const href = await page.locator("link[rel=manifest]").getAttribute("href");
  expect(href).not.toBeNull();
  const url = new URL(href!, page.url()).href;
  const response = await page.request.get(url);
  expect(response.ok()).toBe(true);
  const manifest = await response.json();
  const icons = (manifest.icons as ManifestIcon[]).map(icon => ({ ...icon, src: new URL(icon.src, url).href }));
  return { ...manifest, icons };
}

async function expectImage(page: Page, url: string) {
  const response = await page.request.get(url);
  expect(response.ok(), url).toBe(true);
  expect(response.headers()["content-type"], url).toMatch(/^image\//);
}

test("ホーム画面に追加すると、アプリとして単独の画面で開く", async ({ page }) => {
  await page.goto("./");
  const manifest = await readManifest(page);
  // GitHub Pages ではサブパス（/tuner-metronome/）で公開しているので、その下だけをアプリにする
  const base = new URL(page.url()).pathname;
  expect(manifest).toMatchObject({
    name: expect.any(String),
    short_name: expect.any(String),
    start_url: base,
    scope: base,
    display: "standalone",
  });
});

// Android の Chrome は 192px と 512px のアイコンがないと、インストールできるアプリとして扱わない
test("ホーム画面用のアイコンがある", async ({ page }) => {
  await page.goto("./");
  const { icons } = await readManifest(page);
  expect(icons.map((icon: ManifestIcon) => icon.sizes)).toEqual(expect.arrayContaining(["192x192", "512x512"]));
  // Android でアイコンの形に合わせて切り抜かれても欠けないもの
  expect(icons.some((icon: ManifestIcon) => icon.purpose === "maskable")).toBe(true);
  for (const icon of icons) {
    await expectImage(page, icon.src);
  }

  // iOS のホーム画面は apple-touch-icon を使う
  const appleTouchIcon = await page.locator("link[rel=apple-touch-icon]").getAttribute("href");
  expect(appleTouchIcon).not.toBeNull();
  await expectImage(page, new URL(appleTouchIcon!, page.url()).href);
});

test("一度開いたら、オフラインでも開いて鳴らせる", async ({ page, context }) => {
  await page.goto("./");
  // 必要なファイルを読み込み終えると、Service Worker が有効になる
  await page.evaluate(() => navigator.serviceWorker.ready);

  await context.setOffline(true);
  await page.reload();
  const ui = app(page);
  await expect(ui.bpm).toHaveText("60");

  // クリック音とアイコンのフォントも読み込める
  const offline = await page.evaluate(async () => {
    const sounds = await Promise.all(["beep_1.wav", "beep_2.wav"].map(async file => (await fetch(`./audio/${file}`)).ok));
    await document.fonts.ready;
    const icons = [...document.fonts].filter(font => font.family.includes("Material Design Icons"));
    return { sounds, icons: icons.map(font => font.status) };
  });
  expect(offline.sounds).toEqual([true, true]);
  expect(offline.icons).toContain("loaded");

  await ui.play.click();
  await expect(ui.pause).toBeVisible();
});
