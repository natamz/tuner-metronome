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
  await presetStorage(page, { bpm: "299" });
  await page.goto("./");
  const ui = app(page);
  await expect(ui.bpm).toHaveText("299");
  await ui.bpmUp.click();
  await expect(ui.bpm).toHaveText("300");
  await ui.bpmUp.click();
  await expect(ui.bpm).toHaveText("300");
});

test("BPM は 40 より下がらない", async ({ page }) => {
  await presetStorage(page, { bpm: "41" });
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

test("保存されている BPM と拍子が範囲の端の値なら、そのまま使う", async ({ page }) => {
  await presetStorage(page, { bpm: "40", beat: "1" });
  await page.goto("./");
  const ui = app(page);
  await expect(ui.bpm).toHaveText("40");
  await ui.settings.open.click();
  await expect(ui.settings.beat(1)).toHaveClass(SELECTED);

  await presetStorage(page, { bpm: "300", beat: "4" });
  await page.reload();
  await expect(ui.bpm).toHaveText("300");
  await ui.settings.open.click();
  await expect(ui.settings.beat(4)).toHaveClass(SELECTED);
});

// BPM は、以前は負の数で保存していた。利用者の端末に残っている値もそのまま使えるようにする
test("負の数で保存されている BPM は、正の数に直して使う", async ({ page }) => {
  await presetStorage(page, { bpm: "-120" });
  await page.goto("./");
  const ui = app(page);
  await expect(ui.bpm).toHaveText("120");
  await ui.bpmUp.click();
  await expect(ui.bpm).toHaveText("121");
  await expect.poll(() => page.evaluate(() => localStorage.getItem("bpm"))).toBe("121");
});

test("スライダーを上に動かすと BPM が下がり、下に動かすと上がる", async ({ page }) => {
  await page.goto("./");
  const ui = app(page);
  await ui.bpmSlider.press("ArrowDown");
  await expect(ui.bpm).toHaveText("61");
  await ui.bpmSlider.press("ArrowUp");
  await ui.bpmSlider.press("ArrowUp");
  await expect(ui.bpm).toHaveText("59");
});

// 手で書き換えたときなど、使えない値が保存されていることがある
for (const { when, bpm, beat } of [
  { when: "数値でない", bpm: "abc", beat: "abc" },
  { when: "範囲外の", bpm: "301", beat: "5" },
  { when: "整数でない", bpm: "60.5", beat: "2.5" },
]) {
  test(`保存されている BPM と拍子が${when}ときは、60 と 4/4 で始まる`, async ({ page }) => {
    await presetStorage(page, { bpm, beat });
    await page.goto("./");
    const ui = app(page);
    await expect(ui.bpm).toHaveText("60");
    await ui.settings.open.click();
    await expect(ui.settings.beat(4)).toHaveClass(SELECTED);
  });
}
