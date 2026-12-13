import { afterEach, beforeEach, describe, expect, test, vi } from "vitest";
import { MetronomeEngine } from "@/metronome/engine";

// BPM 120 の1拍（ミリ秒）
const BEAT = 500;

describe("MetronomeEngine", () => {
  // 鳴った順の記録。拍の通知は "|"
  let log: string[];
  // 予約した時刻（ミリ秒）
  let times: number[];
  // 取り消した時刻（ミリ秒）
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
    const play = (sound: string) => (time: number) => {
      const ms = Math.round(time * 1000);
      times.push(ms);
      const id = setTimeout(() => log.push(sound), ms - Math.round(clock.currentTime * 1000));
      return () => {
        cancelled.push(ms);
        clearTimeout(id);
      };
    };
    engine = new MetronomeEngine(
      { low: play("low"), high: play("high") },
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

  test("すぐに最初の拍を鳴らし、そのあとは BPM の間隔で、拍ごとに通知して音を鳴らす", () => {
    engine.start(120);
    vi.advanceTimersByTime(50);
    expect(log).toEqual(["|", "high"]);
    vi.advanceTimersByTime(BEAT - 1);
    expect(log).toEqual(["|", "high"]);
    vi.advanceTimersByTime(1);
    expect(log).toEqual(["|", "high", "|", "low"]);
    expect(times).toEqual([50, 550]);
  });

  test("拍子を指定しないときは4拍子で、小節の最初の拍だけ high を鳴らす", () => {
    engine.start(120);
    expect(advance(4)).toBe("| high | low | low | low");
    expect(advance(4)).toBe("| high | low | low | low");
  });

  test.each([
    [1, "| high | high"],
    [2, "| high | low | high | low"],
    [3, "| high | low | low | high | low | low"],
  ])("%d拍子では、小節の最初の拍だけ high を鳴らす", (beatsPerMeasure, expected) => {
    engine.setBeatsPerMeasure(beatsPerMeasure);
    engine.start(120);
    expect(advance(beatsPerMeasure * 2)).toBe(expected);
  });

  test("鳴っている途中で拍子を増やすと、数えている拍はそのままで、次の拍から新しい拍子になる", () => {
    engine.setBeatsPerMeasure(2);
    engine.start(120);
    vi.advanceTimersByTime(200);
    expect(log).toEqual(["|", "high"]);
    engine.setBeatsPerMeasure(3);
    expect(advance(3)).toBe("| low | low | high");
  });

  test("鳴っている途中で、数え終わった拍より少ない拍子に減らすと、次の拍を小節の最初にする", () => {
    engine.start(120);
    expect(advance(2)).toBe("| high | low");
    vi.advanceTimersByTime(200);
    engine.setBeatsPerMeasure(2);
    expect(advance(3)).toBe("| high | low | high");
  });

  test("鳴っている途中で start を呼ぶと、新しい BPM で最初の拍から数え直す", () => {
    engine.start(120);
    advance(3);
    engine.start(240);
    // 240 の1拍は 120 の半分。前の BPM のタイマーが残っていると、音が増える
    expect(advance(2)).toBe("| high | low | low | low");
  });

  test("鳴っている途中で BPM を変えると、次の拍から新しい間隔になる", () => {
    engine.start(120);
    vi.advanceTimersByTime(200);
    expect(times).toEqual([50]);
    engine.setBpm(240);
    vi.advanceTimersByTime(800);
    expect(times).toEqual([50, 550, 800, 1050]);
  });

  test("次の拍を予約したあとに BPM を変えても、次の拍から新しい間隔になる", () => {
    engine.start(120);
    vi.advanceTimersByTime(500);
    expect(times).toEqual([50, 550]);
    engine.setBpm(240);
    vi.advanceTimersByTime(500);
    expect(times).toEqual([50, 550, 800, 1050]);
  });

  test("鳴っている途中で BPM を変えても、数えている拍はリセットしない", () => {
    engine.start(120);
    expect(advance(2)).toBe("| high | low");
    engine.setBpm(240);
    expect(advance(2)).toBe("| low | low | high | low");
  });

  test("stop で止まる", () => {
    engine.start(120);
    advance(1);
    engine.stop();
    expect(advance(4)).toBe("");
  });

  test("鳴る前に予約しておき、その間に止めると、まだ鳴っていない拍だけを取り消す", () => {
    engine.start(120);
    expect(advance(1)).toBe("| high");
    expect(times).toEqual([50, 550]);
    engine.stop();
    expect(cancelled).toEqual([550]);
    expect(advance(4)).toBe("");
  });

  test("タイマーが遅れても、拍の時刻はずれない", () => {
    engine.start(120);
    for (let i = 0; i < 40; i++) {
      vi.advanceTimersByTime(25);
      timerDelay += 0.03;
    }
    expect(times).toEqual([50, 550, 1050, 1550, 2050]);
  });

  test("タイマーが大きく遅れて過ぎてしまった拍は、鳴らさずに数だけ進める", () => {
    engine.start(120);
    expect(advance(1)).toBe("| high");
    // 2拍目（0.55秒）を予約したあと、3拍目と4拍目（1.05秒と 1.55秒）が過ぎるまでタイマーが動かない
    timerDelay = 1.2;
    expect(advance(1)).toBe("| low | high");
    expect(times).toEqual([50, 550, 2050]);
  });
});
