import { afterEach, describe, expect, test, vi } from "vitest";
import { ScreenWakeLock } from "@/screen/wakeLock";

// request() で返したロック。release() は、利用者が放したときもブラウザが解除したときも呼ぶ
class FakeSentinel extends EventTarget {
  readonly type = "screen";
  released = false;
  onrelease = null;

  async release() {
    this.released = true;
  }
}

// Node には navigator.wakeLock も document もないので、偽物に置き換える。
// request() は、settle を呼ぶまで結果を返さない（本物も非同期で返す）
function stubWakeLock() {
  const sentinels: FakeSentinel[] = [];
  const pending: ((granted: boolean) => void)[] = [];
  const request = vi.fn(
    () =>
      new Promise<FakeSentinel>((resolve, reject) => {
        pending.push((granted) => {
          if (!granted) {
            reject(new DOMException("Not allowed", "NotAllowedError"));
            return;
          }
          const sentinel = new FakeSentinel();
          sentinels.push(sentinel);
          resolve(sentinel);
        });
      }),
  );
  vi.stubGlobal("navigator", { wakeLock: { request } });

  const page = Object.assign(new EventTarget(), { visibilityState: "visible" as DocumentVisibilityState });
  vi.stubGlobal("document", page);

  return {
    request,
    sentinels,
    // 取りにいっているロックの結果を返す。granted が false なら拒否する
    settle: async (granted = true) => {
      pending.splice(0).forEach(settle => settle(granted));
      await new Promise(resolve => setTimeout(resolve));
    },
    // ページを裏に回すと、ブラウザが持っているロックを解除する
    setVisibility: (state: DocumentVisibilityState) => {
      page.visibilityState = state;
      if (state === "hidden") {
        sentinels.forEach(sentinel => sentinel.release());
      }
      page.dispatchEvent(new Event("visibilitychange"));
    },
  };
}

afterEach(() => {
  vi.clearAllMocks();
});

describe("画面のロック", () => {
  test("有効にするとロックを取り、無効にすると放す", async () => {
    const wakeLock = stubWakeLock();
    const screen = new ScreenWakeLock();

    screen.enable();
    await wakeLock.settle();
    expect(wakeLock.request).toHaveBeenCalledExactlyOnceWith("screen");
    expect(wakeLock.sentinels.map(sentinel => sentinel.released)).toEqual([false]);

    screen.disable();
    expect(wakeLock.sentinels.map(sentinel => sentinel.released)).toEqual([true]);
  });

  test("ブラウザがロックを解除したあと、ページに戻ったら取り直す", async () => {
    const wakeLock = stubWakeLock();
    const screen = new ScreenWakeLock();
    screen.enable();
    await wakeLock.settle();

    wakeLock.setVisibility("hidden");
    expect(wakeLock.request).toHaveBeenCalledTimes(1);
    wakeLock.setVisibility("visible");
    await wakeLock.settle();
    expect(wakeLock.request).toHaveBeenCalledTimes(2);
    expect(wakeLock.sentinels.map(sentinel => sentinel.released)).toEqual([true, false]);
  });

  test("無効にしたあとは、ページに戻っても取らない", async () => {
    const wakeLock = stubWakeLock();
    const screen = new ScreenWakeLock();
    screen.enable();
    await wakeLock.settle();
    screen.disable();

    wakeLock.setVisibility("hidden");
    wakeLock.setVisibility("visible");
    await wakeLock.settle();
    expect(wakeLock.request).toHaveBeenCalledTimes(1);
  });

  test("ロックを持っている間は、もう一度有効にしても、ページに戻っても、二重に取らない", async () => {
    const wakeLock = stubWakeLock();
    const screen = new ScreenWakeLock();
    screen.enable();
    screen.enable();
    await wakeLock.settle();
    screen.enable();
    wakeLock.setVisibility("visible");
    await wakeLock.settle();
    expect(wakeLock.request).toHaveBeenCalledTimes(1);
  });

  test("ロックを取り終える前に無効にしたら、取れたロックをすぐに放す", async () => {
    const wakeLock = stubWakeLock();
    const screen = new ScreenWakeLock();
    screen.enable();
    screen.disable();
    await wakeLock.settle();
    expect(wakeLock.sentinels.map(sentinel => sentinel.released)).toEqual([true]);
  });

  test("ロックを取り終える前に無効にして、また有効にしたら、取れたロックを持ち続ける", async () => {
    const wakeLock = stubWakeLock();
    const screen = new ScreenWakeLock();
    screen.enable();
    screen.disable();
    screen.enable();
    await wakeLock.settle();
    expect(wakeLock.request).toHaveBeenCalledTimes(1);
    expect(wakeLock.sentinels.map(sentinel => sentinel.released)).toEqual([false]);

    screen.disable();
    expect(wakeLock.sentinels.map(sentinel => sentinel.released)).toEqual([true]);
  });

  // 省電力モードのときなどは、ブラウザがロックを拒否する
  test("ロックを拒否されても例外にせず、ページに戻ったときにもう一度取りにいく", async () => {
    const wakeLock = stubWakeLock();
    const screen = new ScreenWakeLock();
    screen.enable();
    await wakeLock.settle(false);
    expect(wakeLock.sentinels).toEqual([]);

    wakeLock.setVisibility("hidden");
    wakeLock.setVisibility("visible");
    await wakeLock.settle();
    expect(wakeLock.request).toHaveBeenCalledTimes(2);
    expect(wakeLock.sentinels.map(sentinel => sentinel.released)).toEqual([false]);
  });

  test("対応していないブラウザでは何もしない", () => {
    vi.stubGlobal("navigator", {});
    vi.stubGlobal("document", undefined);
    const screen = new ScreenWakeLock();
    expect(() => {
      screen.enable();
      screen.disable();
    }).not.toThrow();
  });
});
