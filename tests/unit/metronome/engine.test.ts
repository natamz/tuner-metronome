import { afterEach, beforeEach, describe, expect, test, vi } from "vitest";
import { MetronomeEngine } from "@/metronome/engine";

// BPM 120 の1拍（ミリ秒）
const BEAT = 500;

describe("MetronomeEngine", () => {
  // 鳴らした順の記録。拍の通知は "|"
  let log: string[];
  let engine: MetronomeEngine;

  beforeEach(() => {
    vi.useFakeTimers();
    log = [];
    engine = new MetronomeEngine(
      { low: () => log.push("low"), high: () => log.push("high") },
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

  test("stop で止まる", () => {
    engine.start(120);
    advance(1);
    engine.stop();
    expect(advance(4)).toBe("");
  });
});
