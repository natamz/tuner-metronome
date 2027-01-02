import { app, expect, readNote, test } from "../fixtures";
import { fakeMicrophone } from "./support/microphone";
import { tone } from "./support/wav";
import type { Page } from "@playwright/test";

test.use(fakeMicrophone(tone("sine-440", 440)));

type TestWindow = typeof window & {
  // 出ている許可のダイアログに、出た順に答える関数
  __answers: ((allow: boolean) => void)[];
  // 許可したあとに渡されたマイク
  __tracks: MediaStreamTrack[];
};

// 許可のダイアログに答えるまで、getUserMedia の結果を待たせる
async function holdPermission(page: Page) {
  await page.addInitScript(() => {
    const testWindow = window as TestWindow;
    testWindow.__answers = [];
    testWindow.__tracks = [];
    const getUserMedia = MediaDevices.prototype.getUserMedia;
    MediaDevices.prototype.getUserMedia = async function (this: MediaDevices, ...args) {
      const allow = await new Promise<boolean>(resolve => testWindow.__answers.push(resolve));
      if (!allow) throw new DOMException("Permission denied", "NotAllowedError");
      const stream = await getUserMedia.apply(this, args);
      testWindow.__tracks.push(...stream.getTracks());
      return stream;
    };
  });
}

const answer = (page: Page, index: number, allow: boolean) =>
  page.evaluate(({ index, allow }) => (window as TestWindow).__answers[index](allow), { index, allow });

const trackStates = (page: Page) =>
  page.evaluate(() => (window as TestWindow).__tracks.map(track => track.readyState));

test("マイクの許可を待つ間にオフにしたら、許可してもマイクを使わない", async ({ page }) => {
  await holdPermission(page);
  await page.goto("./");
  const ui = app(page);
  await ui.micOff.click();
  await ui.micOn.click();
  await expect(ui.micOff).toBeVisible();

  await answer(page, 0, true);
  await expect.poll(() => trackStates(page)).toEqual(["ended"]);
  // 音を測る間隔（50ms）より十分に長く待っても、音名が出ない
  await page.waitForTimeout(500);
  expect((await readNote(page)).name).toBeNull();
  await expect(ui.micOff).toBeVisible();
});

test("許可を待つ間にオフにしてからオンにし直すと、あとのマイクだけを使う", async ({ page }) => {
  await holdPermission(page);
  await page.goto("./");
  const ui = app(page);
  await ui.micOff.click();
  await ui.micOn.click();
  await ui.micOff.click();

  // 先の許可を拒否しても、オンの表示のまま、あとの許可を待つ
  await answer(page, 0, false);
  await answer(page, 1, true);
  await expect.poll(async () => (await readNote(page)).name).toBe("A");
  await expect(ui.micOn).toBeVisible();

  await ui.micOn.click();
  await expect.poll(() => trackStates(page)).toEqual(["ended"]);
  await expect(ui.micOff).toBeVisible();
});
