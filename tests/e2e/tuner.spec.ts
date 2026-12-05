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
