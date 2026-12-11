import { getAudioContext } from "@/audio/context";
import { detectFrequency } from "./detector";
import { freqToNote } from "./note";

window.AudioContext = window.AudioContext || window.webkitAudioContext;
if (!window.AudioContext) {
  alert("お使いのブラウザはサポートされていません。");
}

if (navigator.mediaDevices.getUserMedia === undefined) {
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

let audioContext: AudioContext;
let analyser: AnalyserNode;
let stream: MediaStream;
let bufferLength: number;
let dataArray: Uint8Array<ArrayBuffer>;
let baseFreq: number = Number(localStorage.getItem("baseFreq") ?? 440);

class Tuner {
  async start() {
    if (!audioContext) {
      init();
    }
    audioContext.resume();
    stream = await navigator.mediaDevices.getUserMedia({ audio: true });
    audioContext.createMediaStreamSource(stream).connect(analyser);
  }

  stop() {
    // AudioContext はメトロノームと共有しているので suspend しない（suspend するとメトロノームの音も止まる）
    stream.getTracks().forEach((track) => {
      track.stop();
    });
    analyser.disconnect();
  }

  getNote(): Note {
    analyser.getByteFrequencyData(dataArray);
    const freq = detectFrequency(dataArray, audioContext.sampleRate, analyser.fftSize);
    if (freq != 0) {
      return freqToNote(freq, baseFreq);
    }
  }

  set a4(a4: number) {
    if (400 <= a4 && a4 <= 500) {
      localStorage.setItem("baseFreq", a4.toString());
      baseFreq = a4;
    }
  }

  get a4(): number {
    return baseFreq;
  }
}

// 初期化
async function init() {
  audioContext = getAudioContext();
  analyser = audioContext.createAnalyser();
  analyser.fftSize = 32768;
  bufferLength = analyser.frequencyBinCount;
  dataArray = new Uint8Array(bufferLength);
}

export const tuner = new Tuner();
