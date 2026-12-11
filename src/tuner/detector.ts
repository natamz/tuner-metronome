// AnalyserNode の周波数データ（getByteFrequencyData）から、いちばん強い bin の周波数を Hz の整数で返す。
// どの bin も 0 のときは 0 を返す。
export function detectFrequency(spectrum: Uint8Array, sampleRate: number, fftSize: number): number {
  const maxindex = spectrum.reduce((iMax, x, i, arr) => (x > arr[iMax] ? i : iMax), 0);
  return Math.round((maxindex * sampleRate) / fftSize);
}
