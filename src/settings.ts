// localStorage に保存する設定の読み書き。
// 公開中のアプリの利用者の端末に残っている値を読めるように、キーは変えない。値の形を変えるときは、読み込むときに古い形から変換する。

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
  playInSilentMode: "playInSilentMode",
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

// 以前は負の数で保存していたので、正の数に直す
export function loadBpm(): number {
  return load(keys.bpm, BPM_RANGE, Math.abs);
}

export function saveBpm(bpm: number) {
  save(keys.bpm, bpm);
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

// iOS で、消音スイッチがオンでも鳴らすか。保存されていないときや "true" でないときはオフにする
export function loadPlayInSilentMode(): boolean {
  return localStorage.getItem(keys.playInSilentMode) === "true";
}

export function savePlayInSilentMode(on: boolean) {
  localStorage.setItem(keys.playInSilentMode, String(on));
}
