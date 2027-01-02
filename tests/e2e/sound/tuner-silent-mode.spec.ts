import { app, expect, presetStorage, test } from "../fixtures";
import { fakeAudioSession } from "../support/audioSession";
import { fakeMicrophone } from "./support/microphone";
import { tone } from "./support/wav";

test.use(fakeMicrophone(tone("sine-440", 440)));

// Safari は、audioSession の type が "playback" のままだと、マイクを取らせない
test("消音モードでも鳴らす設定にしていても、チューナーを使える", async ({ page }) => {
  const audioSession = await fakeAudioSession(page);
  await presetStorage(page, { playInSilentMode: "true" });
  await page.goto("./");
  const ui = app(page);
  await expect.poll(audioSession.type).toBe("playback");

  await ui.micOff.click();
  await expect(ui.noteName).toHaveText("A");
  expect(await audioSession.type()).toBe("play-and-record");

  await ui.micOn.click();
  await expect(ui.micOff).toBeVisible();
  await expect.poll(audioSession.type).toBe("playback");
});

test("消音モードでも鳴らす設定がオフなら、チューナーを使っても audioSession の type は auto のまま", async ({ page }) => {
  const audioSession = await fakeAudioSession(page);
  await page.goto("./");
  const ui = app(page);

  await ui.micOff.click();
  await expect(ui.noteName).toHaveText("A");
  await ui.micOn.click();
  await expect(ui.micOff).toBeVisible();
  expect((await audioSession.read()).types.filter(type => type !== "auto")).toEqual([]);
});
