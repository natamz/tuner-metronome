import { afterEach, beforeEach, describe, expect, test, vi } from "vitest";
import { nextTick } from "vue";
import { useMetronome } from "@/metronome/useMetronome";
import { stubLocalStorage } from "../support/localStorage";

// 鳴った順の記録
const played = vi.hoisted(() => [] as string[]);
// 本物は、読み込んだ時点で AudioContext を作る。予約した時刻になったら記録する偽物に置き換える
vi.mock("@/metronome/click", () => {
  const play = (sound: string) => (time: number) => {
    const id = setTimeout(() => played.push(sound), Math.round(time * 1000 - Date.now()));
    return () => clearTimeout(id);
  };
  return { click: { low: play("low"), high: play("high") } };
});

const audioContext = vi.hoisted(() => ({
  resume: vi.fn(),
  get currentTime() {
    return Date.now() / 1000;
  },
}));
vi.mock("@/audio/context", () => ({ getAudioContext: () => audioContext }));

beforeEach(() => {
  vi.useFakeTimers();
});

afterEach(() => {
  vi.useRealTimers();
  vi.clearAllMocks();
  played.length = 0;
});

describe("BPM の範囲", () => {
  test("1ずつ増減し、保存する", async () => {
    const stored = stubLocalStorage({ bpm: "60" });
    const { bpm, incrementBpm, decrementBpm } = useMetronome();
    expect(bpm.value).toBe(60);

    incrementBpm();
    expect(bpm.value).toBe(61);
    await nextTick();
    expect(stored.get("bpm")).toBe("61");

    decrementBpm();
    decrementBpm();
    expect(bpm.value).toBe(59);
    await nextTick();
    expect(stored.get("bpm")).toBe("59");
  });

  test("300 より上がらない", () => {
    stubLocalStorage({ bpm: "299" });
    const { bpm, incrementBpm } = useMetronome();
    incrementBpm();
    expect(bpm.value).toBe(300);
    incrementBpm();
    expect(bpm.value).toBe(300);
  });

  test("40 より下がらない", () => {
    stubLocalStorage({ bpm: "41" });
    const { bpm, decrementBpm } = useMetronome();
    decrementBpm();
    expect(bpm.value).toBe(40);
    decrementBpm();
    expect(bpm.value).toBe(40);
  });

  test("以前の形（負の数）で保存されている BPM から増減できる", () => {
    stubLocalStorage({ bpm: "-120" });
    const { bpm, incrementBpm } = useMetronome();
    incrementBpm();
    expect(bpm.value).toBe(121);
  });
});

describe("再生", () => {
  test("保存されている BPM と拍子で鳴らし、もう一度押すと止まる", () => {
    stubLocalStorage({ bpm: "120", beat: "3" });
    const { isRunning, toggle } = useMetronome();
    expect(isRunning.value).toBe(false);

    toggle();
    expect(isRunning.value).toBe(true);
    vi.advanceTimersByTime(500 * 6);
    const twoMeasures = ["low", "low", "low", "high", "low", "low", "low", "high"];
    expect(played).toEqual(twoMeasures);

    toggle();
    expect(isRunning.value).toBe(false);
    vi.advanceTimersByTime(500 * 6);
    expect(played).toEqual(twoMeasures);
  });

  // ブラウザは、ユーザーが操作するまで AudioContext を止めておく
  test("再生ボタンを押したときに AudioContext を動かし始める", () => {
    stubLocalStorage();
    const { toggle } = useMetronome();
    expect(audioContext.resume).not.toHaveBeenCalled();
    toggle();
    expect(audioContext.resume).toHaveBeenCalledTimes(1);
    toggle();
    expect(audioContext.resume).toHaveBeenCalledTimes(1);
  });

  test("再生中に BPM を変えると、拍を数え直さずに、次の拍から新しい BPM で鳴らす", async () => {
    stubLocalStorage({ bpm: "60", beat: "4" });
    const { bpm, toggle } = useMetronome();
    toggle();
    vi.advanceTimersByTime(2000);
    expect(played).toEqual(["low", "low"]);

    bpm.value = 240;
    await nextTick();
    // 3拍目は元の時刻（50ms 後）、4拍目はその 250ms 後
    vi.advanceTimersByTime(300);
    expect(played).toEqual(["low", "low", "low", "low", "high"]);
  });

  test("止まっているときに BPM を変えても鳴らない", async () => {
    stubLocalStorage();
    const { bpm } = useMetronome();
    bpm.value = 240;
    await nextTick();
    vi.advanceTimersByTime(1000);
    expect(played).toEqual([]);
  });

  test("保存し直した拍子を反映する", () => {
    const stored = stubLocalStorage({ bpm: "120", beat: "4" });
    const { toggle, applyBeatsPerMeasure } = useMetronome();
    stored.set("beat", "2");
    applyBeatsPerMeasure();
    toggle();
    vi.advanceTimersByTime(500 * 4);
    expect(played).toEqual(["low", "low", "high", "low", "low", "high"]);
  });
});

describe("針", () => {
  // BPM 120 では、最初の拍（50ms）から数えて、1拍（500ms）の真ん中で振れきる
  test("1拍ごとに左右に振れ、止めるとその位置で止まる", () => {
    stubLocalStorage({ bpm: "120" });
    const { pointerDeg, toggle } = useMetronome();
    expect(pointerDeg.value).toBe(0);

    toggle();
    vi.advanceTimersByTime(300);
    expect(pointerDeg.value).toBeCloseTo(-30, 0);
    vi.advanceTimersByTime(500);
    expect(pointerDeg.value).toBeCloseTo(30, 0);

    toggle();
    const stopped = pointerDeg.value;
    vi.advanceTimersByTime(500);
    expect(pointerDeg.value).toBe(stopped);
  });

  test("再生し直すと、また左から振れる", () => {
    stubLocalStorage({ bpm: "120" });
    const { pointerDeg, toggle } = useMetronome();
    toggle();
    vi.advanceTimersByTime(750);
    expect(pointerDeg.value).toBeGreaterThan(0);
    toggle();
    toggle();
    vi.advanceTimersByTime(250);
    expect(pointerDeg.value).toBeLessThan(0);
  });
});
