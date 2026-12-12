import { getAudioContext } from "@/audio/context";

// time は鳴らす時刻（AudioContext の時計、秒）。戻り値を呼ぶと、まだ鳴っていない音を取り消す
class AudioUtil {
  low(time: number) {
    return play(buffs[fileNames.beep_1], time);
  }

  high(time: number) {
    return play(buffs[fileNames.beep_2], time);
  }
}

const fileNames = { beep_1: "beep_1.wav", beep_2: "beep_2.wav" };
const buffs: Record<string, AudioBuffer> = {};

const audioContext = getAudioContext();
const gain = audioContext.createGain();
gain.connect(audioContext.destination);

(async () => {
  Object.values(fileNames).forEach(async (item) => {
    const response = await fetch(`./audio/${item}`);
    const buffer = await response.arrayBuffer();
    buffs[item] = await audioContext.decodeAudioData(buffer);
  });
})();

function createSourceNode(audioBuffer: AudioBuffer): AudioBufferSourceNode {
  const sourceNode = audioContext.createBufferSource();
  sourceNode.buffer = audioBuffer;
  return sourceNode;
}

function play(audioBuffer: AudioBuffer, time: number): () => void {
  const source = createSourceNode(audioBuffer);
  gain.gain.value = 0.5;
  source.connect(gain);
  source.start(time);
  return () => source.stop();
}

export const click = new AudioUtil();
