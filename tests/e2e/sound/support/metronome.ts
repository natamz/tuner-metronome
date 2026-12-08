import type { Page } from "@playwright/test";

// メトロノームが鳴らした音の記録
export type Sound = {
  // 鳴る時刻（AudioContext の時計、秒）。start(when) の when と、呼ばれた時点の currentTime の遅いほう。
  // 呼ばれた時刻ではなく鳴る時刻を記録するので、先読みして予約する鳴らし方でも正しく測れる。
  time: number;
  // 強拍（beep_2.wav）か弱拍（beep_1.wav）か
  sound: "strong" | "weak" | "unknown";
  // 呼ばれた時点の AudioContext の状態。running でなければ音は出ていない
  state: AudioContextState;
  // 鳴る時刻を performance.now() の時計（ミリ秒）で表したもの。ボタンを押した時刻と比べるのに使う
  at: number;
};

// 同じ時刻に鳴った音（5ms 以内）をまとめた1拍
export type Beat = { time: number; at: number; sounds: Sound["sound"][] };

// クリック音（AudioBufferSourceNode.start）を記録する。page.goto() の前に呼ぶ。
// クリック音は WAV を読み込んだ AudioBuffer で鳴らしている前提。鳴らし方を変えるときは、ここも合わせて変える。
export async function recordMetronome(page: Page) {
  await page.addInitScript(() => {
    // fetch した URL を、ArrayBuffer、デコードした AudioBuffer の順に引き継いで、どの WAV かを見分ける
    const urls = new WeakMap<object, string>();
    const arrayBuffer = Response.prototype.arrayBuffer;
    Response.prototype.arrayBuffer = async function (this: Response) {
      const buffer = await arrayBuffer.call(this);
      urls.set(buffer, this.url);
      return buffer;
    };
    const decodeAudioData = BaseAudioContext.prototype.decodeAudioData;
    BaseAudioContext.prototype.decodeAudioData = function (this: BaseAudioContext, data: ArrayBuffer, ...rest: unknown[]) {
      const url = urls.get(data);
      const decoded = decodeAudioData.call(this, data, ...(rest as []));
      decoded.then(
        buffer => url && urls.set(buffer, url),
        () => {},
      );
      return decoded;
    } as typeof decodeAudioData;

    const sounds: unknown[] = [];
    const presses: number[] = [];
    Object.assign(window, { __metronome: { sounds, presses } });
    addEventListener("click", () => presses.push(performance.now()), true);

    const start = AudioBufferSourceNode.prototype.start;
    AudioBufferSourceNode.prototype.start = function (this: AudioBufferSourceNode, when = 0, ...rest: number[]) {
      const { currentTime, state } = this.context;
      const url = (this.buffer && urls.get(this.buffer)) ?? "";
      sounds.push({
        time: Math.max(when, currentTime),
        sound: url.includes("beep_2") ? "strong" : url.includes("beep_1") ? "weak" : "unknown",
        state,
        at: performance.now() + Math.max(0, when - currentTime) * 1000,
      });
      return start.call(this, when, ...rest);
    };
  });

  const read = () =>
    page.evaluate(() => (window as unknown as { __metronome: { sounds: Sound[]; presses: number[] } }).__metronome);

  return {
    sounds: async () => (await read()).sounds,
    beats: async () => toBeats((await read()).sounds),
    // ページをクリックした時刻（performance.now() の時計、ミリ秒）
    presses: async () => (await read()).presses,
  };
}

function toBeats(sounds: Sound[]): Beat[] {
  const beats: Beat[] = [];
  for (const sound of [...sounds].sort((a, b) => a.time - b.time)) {
    const last = beats.at(-1);
    if (last && sound.time - last.time < 0.005) {
      last.sounds.push(sound.sound);
    }
    else {
      beats.push({ time: sound.time, at: sound.at, sounds: [sound.sound] });
    }
  }
  return beats;
}
