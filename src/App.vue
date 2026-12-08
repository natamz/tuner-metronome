<template>
  <v-app>
    <v-main>
      <v-container>
        <v-row>
          <v-col
            cols="12"
            sm="6"
            class="pa-1"
          >
            <Metronome />
          </v-col>
          <v-col
            cols="12"
            sm="6"
            class="pa-1"
          >
            <tuner />
          </v-col>
        </v-row>
      </v-container>
    </v-main>
  </v-app>
</template>

<script lang="ts">
import Metronome from "./components/metronome.vue";
import Tuner from "./components/tuner.vue";

export default {
  components: { Metronome, Tuner },
};
</script>
