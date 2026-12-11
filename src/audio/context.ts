// メトロノームとチューナーで共有する AudioContext。最初に呼ばれたときに作る。
let audioContext: AudioContext | undefined;

export function getAudioContext(): AudioContext {
  audioContext ??= new AudioContext();
  return audioContext;
}
