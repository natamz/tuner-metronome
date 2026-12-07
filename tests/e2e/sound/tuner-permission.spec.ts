import { app, expect, test } from "../fixtures";

// マイクの許可は与えない。手元の本物のマイクを使わないように、偽のマイクにしておく
test.use({ launchOptions: { args: ["--use-fake-device-for-media-stream"] } });

test("マイクの許可がないとき、チューナーのボタンがオンの表示のまま残らない", async ({ page }) => {
  test.fail("マイクの許可を拒否されても、チューナーのボタンがオンの表示のまま残る");
  // getUserMedia の結果を記録する
  await page.addInitScript(() => {
    const getUserMedia = MediaDevices.prototype.getUserMedia;
    const record = (result: string) => Object.assign(window, { __getUserMedia: result });
    MediaDevices.prototype.getUserMedia = function (this: MediaDevices, ...args) {
      record("pending");
      return getUserMedia.apply(this, args).then(
        (stream) => (record("resolved"), stream),
        (error: Error) => (record(`rejected: ${error.name}`), Promise.reject(error)),
      );
    };
  });
  await page.goto("./");
  const ui = app(page);
  await ui.micOff.click();

  await expect
    .poll(() => page.evaluate(() => (window as unknown as { __getUserMedia?: string }).__getUserMedia))
    .toMatch(/^rejected/);
  await expect(ui.micOff).toBeVisible();
  await expect(ui.micOn).toHaveCount(0);
});
