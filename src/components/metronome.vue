<template>
  <metronome-setting
    ref="settingsDialog"
    @save="applyBeatsPerMeasure"
  />

  <v-card style="min-height: 50vh">
    <v-card-text>
      <v-row>
        <v-col>
          <span
            class="text-display-large font-weight-light"
            v-text="bpm"
          />
          <span class="subheading font-weight-light mr-1">BPM</span>
        </v-col>
        <v-col>
          <v-btn
            theme="dark"
            icon
            elevation="0"
            @click="toggle"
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
            @click="settingsDialog?.showDialog()"
          >
            <v-icon>mdi-cog-outline</v-icon>
          </v-btn>
        </v-col>
      </v-row>

      <div id="slider-container">
        <!-- 上ほど BPM を小さくする。縦のスライダーは上ほど値が大きいので、符号を反転して渡す -->
        <v-slider
          :model-value="-bpm"
          track-color="grey"
          :min="-BPM_RANGE.max"
          :max="-BPM_RANGE.min"
          :step="1"
          direction="vertical"
          class="pointer"
          :style="`transform:rotate(${pointerDeg}deg);`"
          @update:model-value="bpm = -$event"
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

<script setup lang="ts">
import { useTemplateRef } from "vue";
import { useMetronome } from "@/metronome/useMetronome";
import { BPM_RANGE } from "@/settings";
import MetronomeSetting from "./metronome-setting.vue";

const { isRunning, bpm, pointerDeg, toggle, incrementBpm, decrementBpm, applyBeatsPerMeasure } = useMetronome();
const settingsDialog = useTemplateRef("settingsDialog");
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
