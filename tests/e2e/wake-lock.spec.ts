import type { Page } from "@playwright/test";
import { app, expect, test } from "./fixtures";

type WakeLockRecord = {
  // request() で画面のロックを取った回数
  requests: number;
  // 今持っている（解除されていない）ロックの数
  held: number;
};

type FakeWakeLockWindow = {
  __wakeLock: WakeLockRecord;
  __setVisibility: (state: DocumentVisibilityState) => void;
};

// navigator.wakeLock を、取ったロックを記録する偽物に差し替える。page.goto() の前に呼ぶ。
// 本物と同じく、ページが hidden になると持っているロックを解除し、hidden の間は request() を拒否する。
// ヘッドレスのブラウザではページを裏に回せないので、setVisibility で document.visibilityState を切り替える。
async function fakeWakeLock(page: Page) {
  await page.addInitScript(() => {
    let visibility: DocumentVisibilityState = "visible";
    Object.defineProperty(document, "visibilityState", { configurable: true, get: () => visibility });
    Object.defineProperty(document, "hidden", { configurable: true, get: () => visibility === "hidden" });

    const record = { requests: 0, held: 0 };
    const held = new Set<FakeSentinel>();

    class FakeSentinel extends EventTarget {
      readonly type = "screen";
      released = false;
      onrelease = null;

      async release() {
        if (this.released) return;
        this.released = true;
        held.delete(this);
        record.held = held.size;
        this.dispatchEvent(new Event("release"));
      }
    }

    Object.defineProperty(navigator, "wakeLock", {
      configurable: true,
      value: {
        request: async () => {
          if (visibility !== "visible") {
            throw new DOMException("The document is hidden.", "NotAllowedError");
          }
          const sentinel = new FakeSentinel();
          held.add(sentinel);
          record.requests++;
          record.held = held.size;
          return sentinel;
        },
      },
    });

    const fake: FakeWakeLockWindow = {
      __wakeLock: record,
      __setVisibility: (state) => {
        visibility = state;
        if (state === "hidden") {
          held.forEach(sentinel => sentinel.release());
        }
        document.dispatchEvent(new Event("visibilitychange"));
      },
    };
    Object.assign(window, fake);
  });

  return {
    read: () => page.evaluate(() => (window as unknown as FakeWakeLockWindow).__wakeLock),
    setVisibility: (state: DocumentVisibilityState) =>
      page.evaluate(state => (window as unknown as FakeWakeLockWindow).__setVisibility(state), state),
  };
}

test("再生中は画面が消えないようにし、止めたら元に戻す", async ({ page }) => {
  const wakeLock = await fakeWakeLock(page);
  await page.goto("./");
  const ui = app(page);
  await expect(ui.play).toBeVisible();
  expect(await wakeLock.read()).toEqual({ requests: 0, held: 0 });

  await ui.play.click();
  await expect.poll(wakeLock.read).toEqual({ requests: 1, held: 1 });

  await ui.pause.click();
  await expect.poll(wakeLock.read).toEqual({ requests: 1, held: 0 });
});

// ページが裏に回ると、ブラウザが画面のロックを解除する
test("再生中にページが裏に回ってから戻ると、画面が消えないようにし直す", async ({ page }) => {
  const wakeLock = await fakeWakeLock(page);
  await page.goto("./");
  const ui = app(page);
  await ui.play.click();
  await expect.poll(wakeLock.read).toEqual({ requests: 1, held: 1 });

  await wakeLock.setVisibility("hidden");
  await expect.poll(wakeLock.read).toEqual({ requests: 1, held: 0 });

  await wakeLock.setVisibility("visible");
  await expect.poll(wakeLock.read).toEqual({ requests: 2, held: 1 });
  await expect(ui.pause).toBeVisible();
});

test("止めたあとは、ページに戻っても画面のロックを取らない", async ({ page }) => {
  const wakeLock = await fakeWakeLock(page);
  await page.goto("./");
  const ui = app(page);
  await ui.play.click();
  await expect.poll(wakeLock.read).toEqual({ requests: 1, held: 1 });
  await ui.pause.click();
  await expect.poll(wakeLock.read).toEqual({ requests: 1, held: 0 });

  await wakeLock.setVisibility("hidden");
  await wakeLock.setVisibility("visible");
  // ロックを取りにいくなら、ここまでに取っている
  await page.evaluate(() => new Promise(resolve => setTimeout(resolve, 100)));
  expect(await wakeLock.read()).toEqual({ requests: 1, held: 0 });
});

test("画面のロックに対応していないブラウザでも、再生と停止を切り替えられる", async ({ page }) => {
  await page.addInitScript(() => {
    Reflect.deleteProperty(Navigator.prototype, "wakeLock");
  });
  const errors: Error[] = [];
  page.on("pageerror", error => errors.push(error));
  await page.goto("./");
  const ui = app(page);
  expect(await page.evaluate(() => "wakeLock" in navigator)).toBe(false);

  await ui.play.click();
  await expect(ui.pause).toBeVisible();
  await ui.pause.click();
  await expect(ui.play).toBeVisible();
  expect(errors).toEqual([]);
});
