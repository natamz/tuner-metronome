import { app, expect, test } from "../fixtures";

// 音の検証は、ヘッドレスの Chromium（--mute-audio で起動し、CI には音の出力デバイスもない）で
// AudioContext が動くことを前提にしている。その前提を最初に確かめる。
test("ヘッドレスの Chromium で AudioContext が動く", async ({ page }) => {
  await page.goto("./");
  // 自動再生の制限を外すため、先にページを操作しておく
  await app(page).bpm.click();

  const result = await page.evaluate(async () => {
    const context = new AudioContext();
    await context.resume();
    const state = context.state;
    const start = context.currentTime;
    await new Promise((resolve) => setTimeout(resolve, 500));
    const elapsed = context.currentTime - start;
    await context.close();
    return { state, elapsed };
  });

  expect(result.state).toBe("running");
  expect(result.elapsed).toBeGreaterThan(0.3);
});
