// 偽のマイクに流すテスト用の WAV を生成する。
// Chromium の偽のマイクは 16bit の PCM を読む（24bit は読めず、エラーも出ないまま無音になる）。
import { mkdirSync, renameSync, writeFileSync } from "node:fs";
import { join } from "node:path";

const SAMPLE_RATE = 48000;
const SECONDS = 4;
const OUTPUT_DIR = join(import.meta.dirname, "..", "..", ".generated");

// 倍音を重ねた音。harmonics[i] は (i+1) 倍音の振幅（0〜1）。
// 偽のマイクは WAV をループして流すので、継ぎ目が目立たないよう、長さを基音の周期の整数倍に近づける。
export function tone(name: string, fundamental: number, harmonics: number[] = [0.5]): string {
  const cycles = Math.round(SECONDS * fundamental);
  const length = Math.round((cycles * SAMPLE_RATE) / fundamental);
  const samples = new Float64Array(length);
  for (let i = 0; i < length; i++) {
    const t = i / SAMPLE_RATE;
    samples[i] = harmonics.reduce((sum, amplitude, k) => sum + amplitude * Math.sin(2 * Math.PI * fundamental * (k + 1) * t), 0);
  }
  return write(name, samples);
}

// 白色ノイズ。rms は実効値（0〜1）。乱数のシードを固定して、毎回同じ波形にする。
export function noise(name: string, rms: number): string {
  const random = mulberry32(1);
  const samples = new Float64Array(SECONDS * SAMPLE_RATE);
  for (let i = 0; i < samples.length; i++) {
    // Box-Muller 法で正規分布にする
    const gaussian = Math.sqrt(-2 * Math.log(1 - random())) * Math.cos(2 * Math.PI * random());
    samples[i] = rms * gaussian;
  }
  return write(name, samples);
}

function mulberry32(seed: number) {
  return () => {
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// 16bit・モノラルの PCM で書き出し、絶対パスを返す。
// テストファイルはワーカーごとに読み込まれるので、一時ファイルに書いてから置き換える。
function write(name: string, samples: Float64Array): string {
  const data = Buffer.alloc(samples.length * 2);
  samples.forEach((sample, i) => {
    data.writeInt16LE(Math.round(Math.max(-1, Math.min(1, sample)) * 32767), i * 2);
  });

  const header = Buffer.alloc(44);
  header.write("RIFF", 0);
  header.writeUInt32LE(36 + data.length, 4);
  header.write("WAVE", 8);
  header.write("fmt ", 12);
  header.writeUInt32LE(16, 16); // fmt チャンクの長さ
  header.writeUInt16LE(1, 20); // PCM
  header.writeUInt16LE(1, 22); // モノラル
  header.writeUInt32LE(SAMPLE_RATE, 24);
  header.writeUInt32LE(SAMPLE_RATE * 2, 28); // 1秒あたりのバイト数
  header.writeUInt16LE(2, 32); // 1サンプルのバイト数
  header.writeUInt16LE(16, 34); // ビット数
  header.write("data", 36);
  header.writeUInt32LE(data.length, 40);

  mkdirSync(OUTPUT_DIR, { recursive: true });
  const path = join(OUTPUT_DIR, `${name}.wav`);
  const temporary = `${path}.${process.pid}.tmp`;
  writeFileSync(temporary, Buffer.concat([header, data]));
  renameSync(temporary, path);
  return path;
}
