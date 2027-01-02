import { app, expect, test } from "./fixtures";
import { fakeAudioSession } from "./support/audioSession";

// iOS の Safari は、Web Audio の音を、消音スイッチに従う種類の音として扱う。
// navigator.audioSession.type を "playback" にすると、消音スイッチがオンでも鳴る（ほかのアプリの音は止まる）。

test("消音モードでも鳴らす設定をオンにして保存すると、audioSession を playback にし、オフに戻すと auto にする", async ({ page }) => {
  const audioSession = await fakeAudioSession(page);
  await page.goto("./");
  const { settings } = app(page);

  await settings.open.click();
  await expect(settings.playInSilentMode).not.toBeChecked();
  await settings.playInSilentMode.check();
  expect(await audioSession.type()).toBe("auto");
  await settings.save.click();
  await expect(settings.title).toBeHidden();
  await expect.poll(audioSession.type).toBe("playback");

  await settings.open.click();
  await expect(settings.playInSilentMode).toBeChecked();
  await settings.playInSilentMode.uncheck();
  await settings.save.click();
  await expect.poll(audioSession.type).toBe("auto");
});

test("消音モードでも鳴らす設定は、リロードしても残り、開いたときから playback にする", async ({ page }) => {
  const audioSession = await fakeAudioSession(page);
  await page.goto("./");
  const ui = app(page);
  await ui.settings.open.click();
  await ui.settings.playInSilentMode.check();
  await ui.settings.save.click();
  await expect(ui.settings.title).toBeHidden();

  await page.reload();
  await expect(ui.bpm).toHaveText("60");
  expect(await audioSession.read()).toEqual({ type: "playback", types: ["playback"] });
  await ui.settings.open.click();
  await expect(ui.settings.playInSilentMode).toBeChecked();
});

test("消音モードでも鳴らす設定を変えても、保存しなければ反映しない", async ({ page }) => {
  const audioSession = await fakeAudioSession(page);
  await page.goto("./");
  const { settings } = app(page);
  await settings.open.click();
  await settings.playInSilentMode.check();
  await page.keyboard.press("Escape");
  await expect(settings.title).toBeHidden();
  expect(await audioSession.type()).toBe("auto");

  await settings.open.click();
  await expect(settings.playInSilentMode).not.toBeChecked();
});

test("Audio Session API がないブラウザでは、消音モードの設定を出さない", async ({ page }) => {
  await page.addInitScript(() => {
    Reflect.deleteProperty(Navigator.prototype, "audioSession");
  });
  await page.goto("./");
  const { settings } = app(page);
  await settings.open.click();
  await expect(settings.beat(4)).toBeVisible();
  await expect(settings.playInSilentMode).toHaveCount(0);
});
