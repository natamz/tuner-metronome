<template>
  <v-card style="min-height: 50vh">
    <v-card-text>
      <v-btn
        icon
        @click="toggle"
      >
        <v-icon :icon="isRunning ? 'mdi-microphone' : 'mdi-microphone-off'" />
      </v-btn>
      <tuner-control
        :a4="a4"
        @up="incrementA4"
        @down="decrementA4"
      />
      <tuner-display :note="note" />
      <tuner-meter :cent="note?.cent" />
    </v-card-text>
  </v-card>
</template>

<script setup lang="ts">
import { useTuner } from "@/tuner/useTuner";
import TunerControl from "./tuner-control.vue";
import TunerDisplay from "./tuner-display.vue";
import TunerMeter from "./tuner-meter.vue";

const { isRunning, note, a4, toggle, incrementA4, decrementA4 } = useTuner();
</script>

<style lang="scss" scoped></style>
