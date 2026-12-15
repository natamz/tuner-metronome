// 画面が暗くならないようにする（Screen Wake Lock）。
// ページが裏に回るとブラウザがロックを解除するので、有効にしている間は、ページに戻ったときに取り直す。
// 対応していないブラウザや、ロックを拒否されたとき（省電力モードなど）は何もしない。
export class ScreenWakeLock {
  private enabled = false;
  private requesting = false;
  private sentinel: WakeLockSentinel | undefined;

  private readonly onVisibilityChange = () => {
    if (document.visibilityState === "visible") {
      this.acquire();
    }
  };

  enable() {
    if (!("wakeLock" in navigator)) return;
    this.enabled = true;
    document.addEventListener("visibilitychange", this.onVisibilityChange);
    this.acquire();
  }

  disable() {
    if (!("wakeLock" in navigator)) return;
    this.enabled = false;
    document.removeEventListener("visibilitychange", this.onVisibilityChange);
    this.sentinel?.release();
    this.sentinel = undefined;
  }

  private async acquire() {
    if (!this.enabled || this.requesting || (this.sentinel && !this.sentinel.released)) return;
    this.requesting = true;
    try {
      const sentinel = await navigator.wakeLock.request("screen");
      // 取り終える前に無効にされていたら、すぐに放す
      if (this.enabled) {
        this.sentinel = sentinel;
      }
      else {
        sentinel.release();
      }
    }
    catch {
      // 拒否されても、メトロノームはそのまま鳴らし続ける
    }
    finally {
      this.requesting = false;
    }
  }
}
