import { ref, watch } from "vue";
import { BPM_RANGE, loadBeatsPerMeasure, loadBpm, saveBpm } from "@/settings";
import { click } from "./click";
import { MetronomeEngine } from "./engine";

// メトロノームの状態と操作。bpm は、縦スライダーの向きに合わせて負の値で持つ
export function useMetronome() {
  const isRunning = ref(false);
  const bpm = ref(-loadBpm());
  const pointerDeg = ref(0);

  let pointerSign = 1;
  let pointerIntervalId: ReturnType<typeof setInterval> | undefined;

  const engine = new MetronomeEngine(click, () => {
    pointerSign *= -1;
    startPointer();
  });
  applyBeatsPerMeasure();

  watch(bpm, () => {
    if (isRunning.value) {
      start();
    }
    saveBpm(-bpm.value);
  });

  function toggle() {
    engine.stop();
    clearInterval(pointerIntervalId);
    if (isRunning.value) {
      isRunning.value = false;
    }
    else {
      start();
      isRunning.value = true;
    }
  }

  function start() {
    pointerSign = 1;
    startPointer();
    engine.start(-bpm.value);
  }

  // 針を中央から pointerSign の向きに振り、1拍かけて中央に戻す
  function startPointer() {
    clearInterval(pointerIntervalId);
    const a = pointerSign * (Math.PI / 1000) * (bpm.value / 60);
    const startTime = Date.now();

    pointerIntervalId = setInterval(() => {
      pointerDeg.value = Math.sin(a * (Date.now() - startTime)) * 30;
    }, 30);
  }

  function incrementBpm() {
    bpm.value = -Math.min(BPM_RANGE.max, -bpm.value + 1);
  }

  function decrementBpm() {
    bpm.value = -Math.max(BPM_RANGE.min, -bpm.value - 1);
  }

  // 保存されている拍子を読み込んで反映する
  function applyBeatsPerMeasure() {
    engine.setBeatsPerMeasure(loadBeatsPerMeasure());
  }

  return { isRunning, bpm, pointerDeg, toggle, incrementBpm, decrementBpm, applyBeatsPerMeasure };
}
