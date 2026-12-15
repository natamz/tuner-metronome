import { ref } from "vue";
import { getAudioContext } from "@/audio/context";
import { audioSession } from "@/audio/session";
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
  let microphone: MediaStreamAudioSourceNode;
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
    try {
      await startMicrophone();
    }
    catch {
      // マイクの許可を拒否されたときや、マイクがないとき、mediaDevices がないとき
      isRunning.value = false;
      audioSession.setRecording(false);
      return;
    }
    timer = setInterval(() => {
      note.value = readNote();
    }, READ_INTERVAL_MS);
  }

  async function startMicrophone() {
    if (!audioContext) {
      audioContext = getAudioContext();
      analyser = audioContext.createAnalyser();
      analyser.fftSize = windowSize(audioContext.sampleRate);
      samples = new Float32Array(analyser.fftSize);
    }
    audioContext.resume();
    audioSession.setRecording(true);
    const stream = await navigator.mediaDevices.getUserMedia({ audio: RAW_AUDIO });
    microphone = audioContext.createMediaStreamSource(stream);
    microphone.connect(analyser);
  }

  function stopMicrophone() {
    // AudioContext はメトロノームと共有しているので suspend しない（suspend するとメトロノームの音も止まる）
    microphone.mediaStream.getTracks().forEach((track) => {
      track.stop();
    });
    microphone.disconnect();
    // マイクを止めてから戻す
    audioSession.setRecording(false);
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
