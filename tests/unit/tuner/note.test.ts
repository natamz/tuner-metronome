import { describe, expect, test } from "vitest";
import { freqToNote } from "@/tuner/note";

// A4 から半音 n 個ぶん離れた音の周波数（cents はそこからのずれ）
const freq = (n: number, cents = 0, a4 = 440) => a4 * 2 ** (n / 12 + cents / 1200);

describe("freqToNote", () => {
  test("A4 の周波数は A4 になる", () => {
    expect(freqToNote(440, 440)).toEqual({ name: "A", octave: 4, cent: 0 });
  });

  test("半音ごとに音名が変わり、C でオクターブが上がる", () => {
    // C4（A4 の 9半音下）から C5 まで
    const names = Array.from({ length: 13 }, (_, i) => {
      const { name, octave } = freqToNote(freq(i - 9), 440);
      return name + octave;
    });
    expect(names).toEqual(["C4", "C#4", "D4", "D#4", "E4", "F4", "F#4", "G4", "G#4", "A4", "A#4", "B4", "C5"]);
  });

  test.each([
    [41.2, "E", 1],
    [82.41, "E", 2],
    [261.63, "C", 4],
    [4186.01, "C", 8],
  ])("%dHz は %s%d になる", (hz, name, octave) => {
    expect(freqToNote(hz, 440)).toMatchObject({ name, octave });
    expect(Math.abs(freqToNote(hz, 440).cent)).toBe(0);
  });

  test.each([
    [30, "A", 30],
    [-30, "A", -30],
    [49, "A", 49],
    [51, "A#", -49],
    [-51, "G#", 49],
  ])("A4 から %dセントずれた音は %s の %dセント", (cents, name, cent) => {
    expect(freqToNote(freq(0, cents), 440)).toEqual({ name, octave: 4, cent });
  });

  test("A4 の周波数を変えると、その周波数を基準にする", () => {
    expect(freqToNote(442, 442)).toEqual({ name: "A", octave: 4, cent: 0 });
    expect(freqToNote(440, 442)).toEqual({ name: "A", octave: 4, cent: -8 });
    expect(freqToNote(freq(3, 0, 442), 442)).toMatchObject({ name: "C", octave: 5 });
  });
});
