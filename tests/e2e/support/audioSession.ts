import type { Page } from "@playwright/test";

type AudioSessionRecord = {
  // 今の type
  type: string;
  // type に入れた値（入れた順）
  types: string[];
};

// navigator.audioSession（Safari にだけある）を、type に入れた値を記録する偽物に差し替える。page.goto() の前に呼ぶ。
// Safari と同じく、type が "auto" か "play-and-record" でないときは、getUserMedia でマイクを取れないようにする。
export async function fakeAudioSession(page: Page) {
  await page.addInitScript(() => {
    const record = { type: "auto", types: [] as string[] };

    class FakeAudioSession extends EventTarget {
      get type() {
        return record.type;
      }

      set type(value: string) {
        record.type = value;
        record.types.push(value);
      }
    }
    Object.defineProperty(navigator, "audioSession", { configurable: true, value: new FakeAudioSession() });

    if (typeof MediaDevices !== "undefined") {
      const getUserMedia = MediaDevices.prototype.getUserMedia;
      MediaDevices.prototype.getUserMedia = function (this: MediaDevices, constraints?: MediaStreamConstraints) {
        if (constraints?.audio && !["auto", "play-and-record"].includes(record.type)) {
          return Promise.reject(new DOMException("AudioSession category is not compatible with audio capture.", "InvalidStateError"));
        }
        return getUserMedia.call(this, constraints);
      };
    }

    Object.assign(window, { __audioSession: record });
  });

  return {
    read: () => page.evaluate(() => (window as unknown as { __audioSession: AudioSessionRecord }).__audioSession),
    type: async () => (await page.evaluate(() => (window as unknown as { __audioSession: AudioSessionRecord }).__audioSession)).type,
  };
}
