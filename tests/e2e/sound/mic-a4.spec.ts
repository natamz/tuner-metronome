import { app, expect, presetStorage, test } from "../fixtures";
import { recordMetronome } from "./support/metronome";
import { fakeMicrophone } from "./support/microphone";
import { tone } from "./support/wav";

// マイクに 440Hz の正弦波を流す
test.use(fakeMicrophone(tone("sine-440", 440)));

test("440Hz の音を入れると A4 と表示される", async ({ page }) => {
  await page.goto("./");
  const ui = app(page);
  await ui.micOff.click();
  await expect(ui.micOn).toBeVisible();
  await expect(ui.noteName).toHaveText("A");
  await expect(ui.noteOctave).toHaveText("4");
});

test("チューナーをオン・オフしても、メトロノームが鳴り続ける", async ({ page }) => {
  const metronome = await recordMetronome(page);
  await presetStorage(page, { bpm: "240" });
  await page.goto("./");
  const ui = app(page);
  const count = async () => (await metronome.sounds()).length;

  await ui.play.click();
  await expect.poll(count).toBeGreaterThanOrEqual(2);

  // 読み込み時に作った AudioContext は、最初の音を鳴らすときにはまだ suspended のことがあるので、
  // チューナーを操作してからの音だけを確かめる
  const beforeOn = await count();
  await ui.micOff.click();
  await expect(ui.noteName).toHaveText("A");
  const afterOn = await count();
  await expect.poll(count).toBeGreaterThanOrEqual(afterOn + 2);

  await ui.micOn.click();
  await expect(ui.micOff).toBeVisible();
  const afterOff = await count();
  await expect.poll(count).toBeGreaterThanOrEqual(afterOff + 3);

  const sounds = (await metronome.sounds()).slice(beforeOn);
  expect(sounds.filter(s => s.state !== "running")).toEqual([]);
  expect(sounds.filter(s => s.sound === "unknown")).toEqual([]);
});

test("チューナーをオフにすると、マイク入力を切り離す", async ({ page }) => {
  // つながっているマイク入力を記録する
  await page.addInitScript(() => {
    const inputs = new Set<MediaStreamAudioSourceNode>();
    Object.assign(window, { __inputs: inputs });
    const { connect, disconnect } = AudioNode.prototype;
    AudioNode.prototype.connect = function (this: AudioNode, ...args: unknown[]) {
      if (this instanceof MediaStreamAudioSourceNode) inputs.add(this);
      return connect.apply(this, args as Parameters<typeof connect>);
    } as typeof connect;
    AudioNode.prototype.disconnect = function (this: AudioNode, ...args: unknown[]) {
      if (this instanceof MediaStreamAudioSourceNode) inputs.delete(this);
      return disconnect.apply(this, args as Parameters<typeof disconnect>);
    } as typeof disconnect;
  });
  const connected = () =>
    page.evaluate(() => (window as unknown as { __inputs: Set<MediaStreamAudioSourceNode> }).__inputs.size);

  await page.goto("./");
  const ui = app(page);
  // オンとオフを繰り返しても残らない
  for (let i = 0; i < 2; i++) {
    await ui.micOff.click();
    await expect(ui.noteName).toHaveText("A");
    expect(await connected()).toBe(1);
    await ui.micOn.click();
    await expect(ui.micOff).toBeVisible();
    expect(await connected()).toBe(0);
  }
});
