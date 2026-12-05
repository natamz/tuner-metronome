import { app, expect, presetStorage, SELECTED, test } from "./fixtures";

test("メトロノームとチューナーが表示される", async ({ page }) => {
  await page.goto("./");
  const ui = app(page);
  await expect(ui.bpm).toHaveText("60");
  await expect(ui.play).toBeVisible();
  await expect(ui.settings.open).toBeVisible();
  await expect(ui.bpmUp).toBeVisible();
  await expect(ui.bpmDown).toBeVisible();
  await expect(ui.micOff).toBeVisible();
  await expect(ui.a4).toHaveText("440");
});

test("＋／−で BPM が1ずつ増減する", async ({ page }) => {
  await page.goto("./");
  const ui = app(page);
  await ui.bpmUp.click();
  await expect(ui.bpm).toHaveText("61");
  await ui.bpmDown.click();
  await ui.bpmDown.click();
  await expect(ui.bpm).toHaveText("59");
});

test("BPM は 300 より上がらない", async ({ page }) => {
  await presetStorage(page, { bpm: "-299" });
  await page.goto("./");
  const ui = app(page);
  await expect(ui.bpm).toHaveText("299");
  await ui.bpmUp.click();
  await expect(ui.bpm).toHaveText("300");
  await ui.bpmUp.click();
  await expect(ui.bpm).toHaveText("300");
});

test("BPM は 40 より下がらない", async ({ page }) => {
  await presetStorage(page, { bpm: "-41" });
  await page.goto("./");
  const ui = app(page);
  await expect(ui.bpm).toHaveText("41");
  await ui.bpmDown.click();
  await expect(ui.bpm).toHaveText("40");
  await ui.bpmDown.click();
  await expect(ui.bpm).toHaveText("40");
});

test("再生と停止を切り替えられる", async ({ page }) => {
  await page.goto("./");
  const ui = app(page);
  await ui.play.click();
  await expect(ui.pause).toBeVisible();
  await expect(ui.play).toHaveCount(0);
  await ui.pause.click();
  await expect(ui.play).toBeVisible();
  await expect(ui.pause).toHaveCount(0);
});

test("拍子設定のダイアログで拍子を選んで保存できる", async ({ page }) => {
  await page.goto("./");
  const { settings } = app(page);

  await settings.open.click();
  await expect(settings.title).toBeVisible();
  await expect(settings.beat(4)).toHaveClass(SELECTED);
  await settings.beat(3).click();
  await expect(settings.beat(3)).toHaveClass(SELECTED);
  await expect(settings.beat(4)).not.toHaveClass(SELECTED);
  await settings.save.click();
  await expect(settings.title).toBeHidden();

  await settings.open.click();
  await expect(settings.beat(3)).toHaveClass(SELECTED);
  await expect(settings.beat(4)).not.toHaveClass(SELECTED);
});

test("リロードしても BPM・拍子・A4 の値が残っている", async ({ page }) => {
  await page.goto("./");
  const ui = app(page);
  await ui.bpmUp.click();
  await expect(ui.bpm).toHaveText("61");
  await ui.a4Up.click();
  await expect(ui.a4).toHaveText("441");
  await ui.settings.open.click();
  await ui.settings.beat(2).click();
  await ui.settings.save.click();
  await expect(ui.settings.title).toBeHidden();

  await page.reload();
  await expect(ui.bpm).toHaveText("61");
  await expect(ui.a4).toHaveText("441");
  await ui.settings.open.click();
  await expect(ui.settings.beat(2)).toHaveClass(SELECTED);
  await expect(ui.settings.beat(4)).not.toHaveClass(SELECTED);
});
