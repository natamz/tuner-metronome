import { afterEach, beforeEach, describe, expect, test, vi } from "vitest";
import { MetronomeEngine } from "@/metronome/engine";

// BPM 120 の1拍（ミリ秒）
const BEAT = 500;

describe("MetronomeEngine", () => {
  // 鳴った順の記録。拍の通知は "|"
  let log: string[];
  // low を予約した時刻（秒）
  let times: number[];
  // 取り消した low の時刻（秒）
  let cancelled: number[];
  // 音の時計が、タイマーの時計より進んでいる秒数
  let timerDelay: number;
  let engine: MetronomeEngine;

  beforeEach(() => {
    vi.useFakeTimers({ now: 0 });
    log = [];
    times = [];
    cancelled = [];
    timerDelay = 0;
    const clock = {
      get currentTime() {
        return Date.now() / 1000 + timerDelay;
      },
    };
    // 予約した時刻になったら記録する
    const play = (sound: string, time: number) => {
      const id = setTimeout(() => log.push(sound), Math.round((time - clock.currentTime) * 1000));
      return () => clearTimeout(id);
    };
    engine = new MetronomeEngine(
      {
        low: (time) => {
          times.push(time);
          const cancel = play("low", time);
          return () => {
            cancelled.push(time);
            cancel();
          };
        },
        high: time => play("high", time),
      },
      clock,
      () => log.push("|"),
    );
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  // beats 拍ぶん進めて、その間の記録を返す
  function advance(beats: number): string {
    log.length = 0;
    vi.advanceTimersByTime(BEAT * beats);
    return log.join(" ");
  }

  test("BPM の間隔で、拍ごとに通知して音を鳴らす", () => {
    engine.start(120);
    vi.advanceTimersByTime(BEAT - 1);
    expect(log).toEqual([]);
    vi.advanceTimersByTime(1);
    expect(log).toEqual(["|", "low"]);
    expect(advance(1)).toBe("| low");
  });

  test("拍子を指定しないときは4拍子で、小節の最後の拍に high を重ねる", () => {
    engine.start(120);
    expect(advance(4)).toBe("| low | low | low | low high");
    expect(advance(4)).toBe("| low | low | low | low high");
  });

  test.each([
    [1, "| low high | low high"],
    [2, "| low | low high | low | low high"],
    [3, "| low | low | low high | low | low | low high"],
  ])("%d拍子では、%i拍ごとに high を重ねる", (beatsPerMeasure, expected) => {
    engine.setBeatsPerMeasure(beatsPerMeasure);
    engine.start(120);
    expect(advance(beatsPerMeasure * 2)).toBe(expected);
  });

  test("鳴っている途中で拍子を増やすと、数えている拍はそのままで、次の拍から新しい拍子になる", () => {
    engine.setBeatsPerMeasure(2);
    engine.start(120);
    expect(advance(1)).toBe("| low");
    engine.setBeatsPerMeasure(3);
    expect(advance(2)).toBe("| low | low high");
  });

  test("鳴っている途中で start を呼ぶと、新しい BPM で最初の拍から数え直す", () => {
    engine.start(120);
    advance(3);
    engine.start(240);
    // 240 の1拍は 120 の半分。前の BPM のタイマーが残っていると、音が増える
    expect(advance(2)).toBe("| low | low | low | low high");
  });

  test("鳴っている途中で BPM を変えると、次の拍から新しい間隔になる", () => {
    engine.start(120);
    advance(1);
    engine.setBpm(240);
    vi.advanceTimersByTime(BEAT * 2);
    expect(times).toEqual([0.5, 1, 1.25, 1.5]);
  });

  test("次の拍を予約したあとに BPM を変えても、次の拍から新しい間隔になる", () => {
    engine.start(120);
    vi.advanceTimersByTime(BEAT * 2 - 50);
    expect(times).toEqual([0.5, 1]);
    engine.setBpm(240);
    vi.advanceTimersByTime(50 + BEAT);
    expect(times).toEqual([0.5, 1, 1.25, 1.5]);
  });

  test("鳴っている途中で BPM を変えても、数えている拍はリセットしない", () => {
    engine.start(120);
    expect(advance(2)).toBe("| low | low");
    engine.setBpm(240);
    expect(advance(2)).toBe("| low | low high | low");
  });

  test("stop で止まる", () => {
    engine.start(120);
    advance(1);
    engine.stop();
    expect(advance(4)).toBe("");
  });

  test("鳴る前に予約しておき、その間に止めると鳴らない", () => {
    engine.start(120);
    vi.advanceTimersByTime(BEAT - 50);
    expect(times).toEqual([0.5]);
    engine.stop();
    expect(advance(4)).toBe("");
  });

  test("止めたときに取り消すのは、まだ鳴っていない拍だけ", () => {
    engine.start(120);
    // 3拍目（1.5秒）は予約しただけで、まだ鳴っていない
    vi.advanceTimersByTime(BEAT * 3 - 50);
    engine.stop();
    expect(times).toEqual([0.5, 1, 1.5]);
    expect(cancelled).toEqual([1.5]);
  });

  test("タイマーが遅れても、拍の時刻はずれない", () => {
    engine.start(120);
    for (let i = 0; i < 40; i++) {
      vi.advanceTimersByTime(25);
      timerDelay += 0.03;
    }
    expect(times).toEqual([0.5, 1, 1.5, 2]);
  });

  test("タイマーが大きく遅れて過ぎてしまった拍は、鳴らさずに数だけ進める", () => {
    engine.start(120);
    expect(advance(1)).toBe("| low");
    // 2拍目と3拍目（1秒と 1.5秒）の間、タイマーが動かない
    timerDelay = 1.2;
    expect(advance(1)).toBe("| low high");
    expect(times).toEqual([0.5, 2]);
  });
});
