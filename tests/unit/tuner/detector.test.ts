import { describe, expect, test } from "vitest";
import { detectFrequency, windowSize } from "@/tuner/detector";

// 倍音を重ねた波形。harmonics[i] は (i+1) 倍音の振幅で、サンプリング周波数の半分を超える倍音は入れない
function tone(frequency: number, sampleRate: number, harmonics: number[]): Float32Array {
  return Float32Array.from({ length: windowSize(sampleRate) }, (_, i) =>
    harmonics.reduce((sum, amplitude, k) => {
      const f = frequency * (k + 1);
      return f < sampleRate / 2 ? sum + amplitude * Math.sin((2 * Math.PI * f * i) / sampleRate) : sum;
    }, 0));
}

const centsBetween = (actual: number, expected: number) => 1200 * Math.log2(actual / expected);

// E1（41.2Hz）から C8（4186Hz）まで、5半音ごとの周波数
const frequencies = Array.from({ length: 17 }, (_, i) => 440 * 2 ** ((28 + i * 5 - 69) / 12));

describe("detectFrequency", () => {
  describe.each([44100, 48000, 96000])("サンプリング周波数 %dHz", (sampleRate) => {
    test.each([
      ["正弦波", [0.5]],
      ["倍音を含む音", [0.4, 0.2, 0.13, 0.1, 0.08]],
      ["倍音が基音より強い音", [0.15, 0.3, 0.45]],
      ["奇数倍音が強い音", [0.4, 0.02, 0.3, 0.02, 0.2]],
    ])("%sを、E1 から C8 まで ±2セント以内で測れる", (_, harmonics) => {
      const errors = frequencies.map((frequency) => {
        const detected = detectFrequency(tone(frequency, sampleRate, harmonics), sampleRate);
        return { frequency, cents: centsBetween(detected ?? 0, frequency) };
      });
      expect(errors.filter(({ cents }) => !(Math.abs(cents) <= 2))).toEqual([]);
    });
  });

  test("半音からずれた音も、ずれたまま測れる", () => {
    const frequency = 110 * 2 ** (37 / 1200);
    const detected = detectFrequency(tone(frequency, 48000, [0.4, 0.2, 0.1]), 48000);
    expect(centsBetween(detected!, 110)).toBeCloseTo(37, 0);
  });

  test("無音のときは undefined を返す", () => {
    expect(detectFrequency(new Float32Array(windowSize(48000)), 48000)).toBeUndefined();
  });
});

describe("windowSize", () => {
  // AnalyserNode の fftSize に渡すので、2 の累乗にする
  test.each([
    [16000, 2048],
    [44100, 4096],
    [48000, 4096],
    [96000, 8192],
  ])("サンプリング周波数が %dHz のときは %d", (sampleRate, size) => {
    expect(windowSize(sampleRate)).toBe(size);
  });
});
