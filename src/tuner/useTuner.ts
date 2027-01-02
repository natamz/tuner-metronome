import { ref } from "vue";
import { getAudioContext } from "@/audio/context";
import { A4_RANGE, loadA4, saveA4 } from "@/settings";
import { detectFrequency, windowSize } from "./detector";
import { freqToNote } from "./note";

window.AudioContext = window.AudioContext || window.webkitAudioContext;
if (!window.AudioContext) {
  alert("お使いのブラウザはサポートされていません。");
}

// HTTPS でない環境では、mediaDevices 自体がない
if (navigator.mediaDevices && navigator.mediaDevices.getUserMedia === undefined) {
  navigator.mediaDevices.getUserMedia = function (constraints) {
    const getUserMedia = navigator.webkitGetUserMedia || navigator.mozGetUserMedia || navigator.msGetUserMedia;
    if (!getUserMedia) {
      alert("お使いのブラウザはサポートされていません。");
    }
    return new Promise(function (resolve, reject) {
      getUserMedia.call(navigator, constraints, resolve, reject);
    });
  };
}

// 通話向けの加工は楽器の音の波形や大きさを変えてしまうので、切れるものは切る。
// iOS の Safari で指定できるのは echoCancellation だけで、切ると音量の自動調整も一緒に切れる。
const RAW_AUDIO: MediaTrackConstraints = {
  echoCancellation: false,
  noiseSuppression: false,
  autoGainControl: false,
};

// 音を測る間隔（ミリ秒）
const READ_INTERVAL_MS = 50;

// チューナーの状態と操作。note は、オフのときと音を検出していないときは undefined
export function useTuner() {
  const isRunning = ref(false);
  const note = ref<Note>();
  const a4 = ref(loadA4());

  let audioContext: AudioContext;
  let analyser: AnalyserNode;
  let samples: Float32Array<ArrayBuffer>;
  let microphone: MediaStreamAudioSourceNode | undefined;
  // オンにした回数。マイクの許可を待つ間にオフにされたかを、待ったあとに見分ける
  let startCount = 0;
  let timer: ReturnType<typeof setInterval>;

  async function toggle() {
    if (isRunning.value) {
      isRunning.value = false;
      note.value = undefined;
      stopMicrophone();
      clearInterval(timer);
      return;
    }

    isRunning.value = true;
    const start = ++startCount;
    // 待つ間にオフにされた。そのあとオンにし直されていても、この回の結果は使わない
    const isCanceled = () => !isRunning.value || start !== startCount;
    try {
      const stream = await requestMicrophone();
      if (isCanceled()) {
        stopTracks(stream);
        return;
      }
      connectMicrophone(stream);
    }
    catch {
      if (isCanceled()) return;
      // マイクの許可を拒否されたときや、マイクがないとき、mediaDevices がないとき
      isRunning.value = false;
      return;
    }
    timer = setInterval(() => {
      note.value = readNote();
    }, READ_INTERVAL_MS);
  }

  async function requestMicrophone() {
    if (!audioContext) {
      audioContext = getAudioContext();
      analyser = audioContext.createAnalyser();
      analyser.fftSize = windowSize(audioContext.sampleRate);
      samples = new Float32Array(analyser.fftSize);
    }
    audioContext.resume();
    return navigator.mediaDevices.getUserMedia({ audio: RAW_AUDIO });
  }

  function connectMicrophone(stream: MediaStream) {
    microphone = audioContext.createMediaStreamSource(stream);
    microphone.connect(analyser);
  }

  function stopMicrophone() {
    // 許可を待つ間は、まだマイクがない
    if (!microphone) return;
    // AudioContext はメトロノームと共有しているので suspend しない（suspend するとメトロノームの音も止まる）
    stopTracks(microphone.mediaStream);
    microphone.disconnect();
    microphone = undefined;
  }

  function stopTracks(stream: MediaStream) {
    stream.getTracks().forEach((track) => {
      track.stop();
    });
  }

  function readNote(): Note | undefined {
    analyser.getFloatTimeDomainData(samples);
    const freq = detectFrequency(samples, audioContext.sampleRate);
    return freq === undefined ? undefined : freqToNote(freq, a4.value);
  }

  function incrementA4() {
    setA4(a4.value + 1);
  }

  function decrementA4() {
    setA4(a4.value - 1);
  }

  function setA4(value: number) {
    if (A4_RANGE.min <= value && value <= A4_RANGE.max) {
      a4.value = value;
      saveA4(value);
    }
  }

  return { isRunning, note, a4, toggle, incrementA4, decrementA4 };
}
