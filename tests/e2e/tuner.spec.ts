import { app, expect, presetStorage, test } from "./fixtures";

test("A4 の上下ボタンで 1Hz ずつ変わる", async ({ page }) => {
  await page.goto("./");
  const ui = app(page);
  await expect(ui.a4).toHaveText("440");
  await ui.a4Up.click();
  await expect(ui.a4).toHaveText("441");
  await ui.a4Down.click();
  await ui.a4Down.click();
  await expect(ui.a4).toHaveText("439");
});

test("A4 は 500Hz より上がらない", async ({ page }) => {
  await presetStorage(page, { baseFreq: "499" });
  await page.goto("./");
  const ui = app(page);
  await expect(ui.a4).toHaveText("499");
  await ui.a4Up.click();
  await expect(ui.a4).toHaveText("500");
  await ui.a4Up.click();
  await expect(ui.a4).toHaveText("500");
});

test("A4 は 400Hz より下がらない", async ({ page }) => {
  await presetStorage(page, { baseFreq: "401" });
  await page.goto("./");
  const ui = app(page);
  await expect(ui.a4).toHaveText("401");
  await ui.a4Down.click();
  await expect(ui.a4).toHaveText("400");
  await ui.a4Down.click();
  await expect(ui.a4).toHaveText("400");
});

test("保存されている A4 が範囲の端の値なら、そのまま使う", async ({ page }) => {
  await presetStorage(page, { baseFreq: "400" });
  await page.goto("./");
  const ui = app(page);
  await expect(ui.a4).toHaveText("400");

  await presetStorage(page, { baseFreq: "500" });
  await page.reload();
  await expect(ui.a4).toHaveText("500");
});

// 手で書き換えたときなど、使えない値が保存されていることがある
for (const { when, baseFreq } of [
  { when: "数値でない", baseFreq: "abc" },
  { when: "範囲外の", baseFreq: "501" },
  { when: "整数でない", baseFreq: "440.5" },
]) {
  test(`保存されている A4 が${when}ときは、440Hz で始まる`, async ({ page }) => {
    await presetStorage(page, { baseFreq });
    await page.goto("./");
    await expect(app(page).a4).toHaveText("440");
  });
}

// HTTPS でない環境では、navigator.mediaDevices がない
test("マイクの API がないブラウザでも画面が表示され、チューナーのボタンはオフに戻る", async ({ page }) => {
  await page.addInitScript(() => {
    Object.defineProperty(Navigator.prototype, "mediaDevices", { get: () => undefined });
  });
  await page.goto("./");
  const ui = app(page);
  await expect(ui.bpm).toHaveText("60");
  await ui.micOff.click();
  await expect(ui.micOff).toBeVisible();
  await expect(ui.micOn).toHaveCount(0);
  await ui.play.click();
  await expect(ui.pause).toBeVisible();
});
