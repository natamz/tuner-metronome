// localStorage に保存する設定の読み書き。
// 公開中のアプリの利用者の端末に残っている値をそのまま読めるように、キーと保存する値の形は変えない（BPM は負の数で保存している）。

interface Range {
  min: number;
  max: number;
  default: number;
}

export const BPM_RANGE: Range = { min: 40, max: 300, default: 60 };
export const BEATS_PER_MEASURE_RANGE: Range = { min: 1, max: 4, default: 4 };
export const A4_RANGE: Range = { min: 400, max: 500, default: 440 };

const keys = {
  bpm: "bpm",
  beatsPerMeasure: "beat",
  a4: "baseFreq",
};

// 保存されていない値、整数でない値、範囲外の値は既定値にする
function load(key: string, range: Range, fromStored: (value: number) => number = value => value): number {
  const stored = localStorage.getItem(key);
  if (stored === null) {
    return range.default;
  }
  const value = fromStored(Number(stored));
  return Number.isInteger(value) && range.min <= value && value <= range.max ? value : range.default;
}

function save(key: string, value: number) {
  localStorage.setItem(key, String(value));
}

export function loadBpm(): number {
  return load(keys.bpm, BPM_RANGE, value => -value);
}

export function saveBpm(bpm: number) {
  save(keys.bpm, -bpm);
}

export function loadBeatsPerMeasure(): number {
  return load(keys.beatsPerMeasure, BEATS_PER_MEASURE_RANGE);
}

export function saveBeatsPerMeasure(beats: number) {
  save(keys.beatsPerMeasure, beats);
}

export function loadA4(): number {
  return load(keys.a4, A4_RANGE);
}

export function saveA4(a4: number) {
  save(keys.a4, a4);
}
