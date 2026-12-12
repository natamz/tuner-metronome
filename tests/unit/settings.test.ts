import { describe, expect, test } from "vitest";
import {
  loadA4,
  loadBeatsPerMeasure,
  loadBpm,
  saveA4,
  saveBeatsPerMeasure,
  saveBpm,
} from "@/settings";
import { stubLocalStorage } from "./support/localStorage";

const settings = [
  { name: "BPM", key: "bpm", load: loadBpm, save: saveBpm, min: 40, max: 300, default: 60 },
  { name: "拍子", key: "beat", load: loadBeatsPerMeasure, save: saveBeatsPerMeasure, min: 1, max: 4, default: 4 },
  { name: "A4", key: "baseFreq", load: loadA4, save: saveA4, min: 400, max: 500, default: 440 },
];

describe.each(settings)("$name", ({ key, load, save, min, max, default: defaultValue }) => {
  test("保存した値を読み込める", () => {
    const stored = stubLocalStorage();
    save(min + 1);
    expect(stored).toEqual(new Map([[key, String(min + 1)]]));
    expect(load()).toBe(min + 1);
  });

  test("範囲の端の値は、そのまま使う", () => {
    stubLocalStorage({ [key]: String(min) });
    expect(load()).toBe(min);
    stubLocalStorage({ [key]: String(max) });
    expect(load()).toBe(max);
  });

  test("保存されていないときは既定値にする", () => {
    stubLocalStorage();
    expect(load()).toBe(defaultValue);
  });

  test.each([
    ["数値でない", "abc"],
    ["空の", ""],
    ["整数でない", String(min + 0.5)],
    ["範囲より小さい", String(min - 1)],
    ["範囲より大きい", String(max + 1)],
  ])("%s値は既定値にする", (_, value) => {
    stubLocalStorage({ [key]: value });
    expect(load()).toBe(defaultValue);
  });
});

describe("以前の形（負の数）で保存されている BPM", () => {
  test.each([
    ["-40", 40],
    ["-120", 120],
    ["-300", 300],
  ])("%s は %d にする", (value, bpm) => {
    stubLocalStorage({ bpm: value });
    expect(loadBpm()).toBe(bpm);
  });

  test.each(["-39", "-301", "-60.5"])("使えない値（%s）は既定値にする", (value) => {
    stubLocalStorage({ bpm: value });
    expect(loadBpm()).toBe(60);
  });
});
