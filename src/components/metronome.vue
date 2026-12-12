<template>
  <metronome-setting
    ref="settingsDialog"
    @save="saveSetting"
  />

  <v-card style="min-height: 50vh">
    <v-card-text>
      <v-row>
        <v-col>
          <span
            class="text-display-large font-weight-light"
            v-text="-bpm"
          />
          <span class="subheading font-weight-light mr-1">BPM</span>
        </v-col>
        <v-col>
          <v-btn
            theme="dark"
            icon
            elevation="0"
            @click="onPlayBtnClick"
          >
            <v-icon
              size="large"
              :icon="isRunning ? 'mdi-pause' : 'mdi-play'"
            />
          </v-btn>
        </v-col>
        <v-col>
          <v-btn
            icon
            @click="($refs.settingsDialog as { showDialog(): void }).showDialog()"
          >
            <v-icon>mdi-cog-outline</v-icon>
          </v-btn>
        </v-col>
      </v-row>

      <div id="slider-container">
        <v-slider
          v-model="bpm"
          track-color="grey"
          min="-300"
          max="-40"
          :step="1"
          direction="vertical"
          class="pointer"
          :style="`transform:rotate(${pointerDeg}deg);`"
        />
        <v-btn
          size="large"
          icon="mdi-minus"
          class="minus-btn"
          @click="decrementBpm"
        />
        <v-btn
          size="large"
          icon="mdi-plus"
          class="plus-btn"
          @click="incrementBpm"
        />
      </div>
    </v-card-text>
  </v-card>
</template>

<script lang="ts">
import { markRaw } from "vue";
import { LSKeys } from "@/consts/localStorageKeys";
import { click } from "@/metronome/click";
import { MetronomeEngine } from "@/metronome/engine";
import MetronomeSetting from "./metronome-setting.vue";

const MAX_BPM: number = 300;
const MIN_BPM: number = 40;

// 時刻をミリ秒で返す
function GetTime() {
  return new Date().getTime();
}

export default {
  components: { MetronomeSetting },
  data() {
    return {
      isRunning: false,
      engine: null as MetronomeEngine | null,
      pointerIntervalId: null,
      pointerSign: 1,
      bpm: -60,
      beat: 4,
      pointerDeg: 0,
    };
  },
  watch: {
    bpm: {
      handler() {
        if (this.isRunning) {
          this.start();
        }
        localStorage.setItem(LSKeys.bpm, this.bpm);
      },
    },
  },
  created() {
    this.engine = markRaw(new MetronomeEngine(click, () => this.onBeat()));
  },
  mounted() {
    this.bpm = localStorage.getItem(LSKeys.bpm) ?? -60;
    this.beat = localStorage.getItem(LSKeys.beat) ?? 4;
    this.engine.setBeatsPerMeasure(Number(this.beat));
  },
  methods: {
    onPlayBtnClick() {
      this.engine.stop();
      clearInterval(this.pointerIntervalId);
      if (this.isRunning) {
        this.isRunning = false;
      }
      else {
        this.start();
        this.isRunning = true;
      }
    },
    start() {
      this.pointerSign = 1;
      this.startPointer(this.pointerSign);
      this.engine.start(-this.bpm);
    },
    onBeat() {
      this.pointerSign *= -1;
      this.startPointer(this.pointerSign);
    },
    incrementBpm() {
      this.bpm = -Math.min(MAX_BPM, -this.bpm + 1);
    },
    decrementBpm() {
      this.bpm = -Math.max(MIN_BPM, -this.bpm - 1);
    },
    startPointer(sign: number) {
      clearInterval(this.pointerIntervalId);
      const a = sign * (Math.PI / 1000) * (this.bpm / 60);
      const startTime = GetTime();

      this.pointerIntervalId = setInterval(() => {
        const t = GetTime() - startTime;
        this.pointerDeg = Math.sin(a * t) * 30;
      }, 30);
    },
    saveSetting() {
      this.beat = localStorage.getItem(LSKeys.beat);
      this.engine.setBeatsPerMeasure(Number(this.beat));
    },
  },
};
</script>

<style lang="scss" scoped>
#slider-container {
  height: 30vh;
  > button {
    position: absolute;
    bottom: 10px;
    &.minus-btn {
      left: 10vw;
    }
    &.plus-btn {
      right: 10vw;
    }
  }
  .pointer {
    transform-origin: bottom;
  }
}
</style>
<style lang="scss">
#slider-container > .v-slider {
  height: 100%;
  .v-input__control {
    height: 25vh;
    min-height: 25vh;
  }
}
</style>
