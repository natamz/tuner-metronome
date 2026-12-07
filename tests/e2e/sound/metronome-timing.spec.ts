import { app, expect, presetStorage, test } from "../fixtures";
import { recordMetronome } from "./support/metronome";

test("クリックの間隔のずれが 1ms 以内に収まる", async ({ page }) => {
  test.fail("クリックの間隔が 1ms 以上ずれる");
  // 間隔（約 257.5ms）が、音の処理の単位（数 ms）の整数倍にならない BPM にする
  const bpm = 233;
  const metronome = await recordMetronome(page);
  await presetStorage(page, { bpm: `-${bpm}` });
  await page.goto("./");
  await app(page).play.click();
  await expect.poll(async () => (await metronome.beats()).length, { timeout: 10_000 }).toBeGreaterThanOrEqual(13);

  const beats = (await metronome.beats()).slice(0, 13);
  const deviations = beats.slice(1).map((beat, i) => Math.abs((beat.time - beats[i].time) * 1000 - 60_000 / bpm));
  expect(Math.max(...deviations)).toBeLessThanOrEqual(1);
});

test("1拍目が強拍になり、強拍で音が二重に鳴らない", async ({ page }) => {
  test.fail("1拍目が弱拍で、最後の拍で弱拍と強拍が重なって鳴る");
  const metronome = await recordMetronome(page);
  await presetStorage(page, { bpm: "-240", beat: "4" });
  await page.goto("./");
  await app(page).play.click();
  await expect.poll(async () => (await metronome.beats()).length).toBeGreaterThanOrEqual(8);

  const beats = (await metronome.beats()).slice(0, 8);
  expect(beats.map(beat => beat.sounds)).toEqual([
    ["strong"],
    ["weak"],
    ["weak"],
    ["weak"],
    ["strong"],
    ["weak"],
    ["weak"],
    ["weak"],
  ]);
});

test("再生ボタンを押した直後に1拍目が鳴る", async ({ page }) => {
  test.fail("再生ボタンを押してから1拍分待たないと1拍目が鳴らない");
  // BPM 60（1拍 1秒）。押してから 100ms 以内に鳴ることを求める
  const metronome = await recordMetronome(page);
  await page.goto("./");
  await app(page).play.click();
  await expect.poll(async () => (await metronome.beats()).length).toBeGreaterThanOrEqual(1);

  const [first] = await metronome.beats();
  const pressedAt = (await metronome.presses()).at(-1)!;
  expect(first.at - pressedAt).toBeLessThanOrEqual(100);
});
