import { app, expect, test } from "../fixtures";
import { fakeMicrophone } from "./support/microphone";
import { tone } from "./support/wav";

test.use(fakeMicrophone(tone("sine-440", 440)));

// 通話向けの加工（エコーの除去、ノイズの抑制、音量の自動調整）は、楽器の音の波形や大きさを変えてしまう
test("マイクの自動加工をオフにして音を取り込む", async ({ page }) => {
  await page.addInitScript(() => {
    const getUserMedia = MediaDevices.prototype.getUserMedia;
    MediaDevices.prototype.getUserMedia = async function (this: MediaDevices, ...args) {
      const stream = await getUserMedia.apply(this, args);
      Object.assign(window, { __microphone: stream.getAudioTracks()[0].getSettings() });
      return stream;
    };
  });
  await page.goto("./");
  await app(page).micOff.click();

  await expect
    .poll(() => page.evaluate(() => (window as unknown as { __microphone?: MediaTrackSettings }).__microphone))
    .toMatchObject({ echoCancellation: false, noiseSuppression: false, autoGainControl: false });
});
