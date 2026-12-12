// 測れる下限の周波数（Hz）。E1（41.2Hz）を、A4 の基準を下げたり弦が緩んでいたりしても測れるように、少し低くする
const MIN_FREQUENCY = 35;

// 下限の周波数でも3周期近くが入る長さ（秒）
const WINDOW_SECONDS = 0.08;

// いちばん高い山に対して、この割合より高い山を周期の候補にする。
// 低くすると倍音を、高くすると基音の整数分の1の音を拾いやすくなる
const PEAK_RATIO = 0.8;

interface Peak {
  lag: number;
  height: number;
}

// 測るのに使うサンプル数。AnalyserNode の fftSize に渡せるように、2 の累乗にする
export function windowSize(sampleRate: number): number {
  return 2 ** Math.ceil(Math.log2(sampleRate * WINDOW_SECONDS));
}

// 波形から基音の周波数（Hz）を求める。周期が見つからないときは undefined を返す。
// 波形を少しずつずらして自分自身と比べ、よく重なるずれ（周期）を探す（McLeod 法）。
// 周波数ごとの強さではなく周期を見るので、倍音が基音より強くても基音を見つけられる。
export function detectFrequency(samples: Float32Array, sampleRate: number): number | undefined {
  const peaks = findPeaks(correlate(samples, Math.ceil(sampleRate / MIN_FREQUENCY)));
  const highest = Math.max(...peaks.map(peak => peak.height));
  const candidates = peaks.filter(peak => peak.height >= highest * PEAK_RATIO);
  if (candidates.length === 0) {
    return undefined;
  }
  // 最初の候補が1周期。2周期、3周期…の山の位置を周期の数で割っていくと、高い音でも誤差が小さくなる
  const period = candidates.reduce((period, { lag }) => lag / Math.round(lag / period), candidates[0].lag);
  return sampleRate / period;
}

// 波形を lag サンプルずらしたときの重なり具合（-1〜1。ぴったり重なると 1）を、lag が 0 から maxLag + 1 まで求める
function correlate(samples: Float32Array, maxLag: number): Float64Array {
  const result = new Float64Array(maxLag + 2);
  // 重なっている部分の、ずらす前と後の2乗の和
  let energy = 2 * samples.reduce((sum, sample) => sum + sample * sample, 0);
  for (let lag = 0; lag < result.length; lag++) {
    const overlap = samples.length - lag;
    let product = 0;
    // 1回の検出で数百万回まわるので、ミューテーションテストの計測を入れると終わらなくなる
    // Stryker disable all
    for (let i = 0; i < overlap; i++) {
      product += samples[i] * samples[i + lag];
    }
    // Stryker restore all
    result[lag] = energy > 0 ? (2 * product) / energy : 0;
    energy -= samples[lag] ** 2 + samples[overlap - 1] ** 2;
  }
  return result;
}

// 正の値が続く区間ごとに、いちばん高い山を1つずつ探す。ずれが 0 のところから続く区間は除く
function findPeaks(correlation: Float64Array): Peak[] {
  const peaks: Peak[] = [];
  let top: number | undefined;
  const start = correlation.findIndex(value => value <= 0);
  for (let lag = start; 0 < lag && lag < correlation.length - 1; lag++) {
    const value = correlation[lag];
    if (value <= 0) {
      if (top !== undefined) {
        peaks.push(interpolate(correlation, top));
      }
      top = undefined;
    }
    else if (value >= correlation[lag + 1] && (top === undefined || value > correlation[top])) {
      top = lag;
    }
  }
  if (top !== undefined) {
    peaks.push(interpolate(correlation, top));
  }
  return peaks;
}

// 山の頂上と両隣の3点を通る放物線から、サンプルの間にある本当の頂上を求める
function interpolate(correlation: Float64Array, lag: number): Peak {
  const left = correlation[lag - 1];
  const center = correlation[lag];
  const right = correlation[lag + 1];
  const shift = (left - right) / (2 * (left - 2 * center + right));
  return { lag: lag + shift, height: center - ((left - right) * shift) / 4 };
}
