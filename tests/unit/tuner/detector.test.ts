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

// 白色ノイズ。rms は実効値。乱数のシードを固定して、毎回同じ波形にする
function noise(rms: number): Float32Array {
  let seed = 1;
  // 線形合同法の一様乱数（-1〜1）。実効値は 1/√3 になる
  const random = () => {
    seed = (seed * 48271) % 2147483647;
    return (seed / 2147483647) * 2 - 1;
  };
  return Float32Array.from({ length: windowSize(48000) }, () => random() * rms * Math.sqrt(3));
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

  test.each([0.003, 0.1])("ノイズだけのとき（実効値 %d）は undefined を返す", (rms) => {
    expect(detectFrequency(noise(rms), 48000)).toBeUndefined();
  });

  // 電源のハムのように、小さくても周期のはっきりした音がある
  test("小さすぎる音のときは undefined を返す", () => {
    expect(detectFrequency(tone(110, 48000, [0.001]), 48000)).toBeUndefined();
  });

  test("小さい音でも、ノイズに埋もれていなければ測れる", () => {
    const detected = detectFrequency(tone(110, 48000, [0.003]), 48000);
    expect(centsBetween(detected!, 110)).toBeCloseTo(0, 1);
  });

  test("ノイズが混じっていても、音のほうが十分に大きければ測れる", () => {
    // 音の実効値は約 0.28 で、ノイズとの差は約 19dB
    const background = noise(0.03);
    const samples = tone(110, 48000, [0.4]).map((sample, i) => sample + background[i]);
    expect(Math.abs(centsBetween(detectFrequency(samples, 48000)!, 110))).toBeLessThanOrEqual(5);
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
