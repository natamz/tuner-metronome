<template>
  <div>
    <v-dialog
      v-model="dialog"
      max-width="800px"
      fullscreen
      transition="dialog-bottom-transition"
      class="settintgs-dialog"
    >
      <v-card>
        <v-toolbar>
          <v-btn
            icon
            @click="dialog = false"
          >
            <v-icon>mdi-close</v-icon>
          </v-btn>
          <v-toolbar-title>設定</v-toolbar-title>
          <v-spacer />
        </v-toolbar>

        <v-divider />
        <v-card-text>
          <v-row>
            <v-col cols="3">
              <v-btn
                :color="beat === 1 ? 'primary' : ''"
                @click="beat = 1"
              >
                1/4
              </v-btn>
            </v-col>
            <v-col cols="3">
              <v-btn
                :color="beat === 2 ? 'primary' : ''"
                @click="beat = 2"
              >
                2/4
              </v-btn>
            </v-col>
            <v-col cols="3">
              <v-btn
                :color="beat === 3 ? 'primary' : ''"
                @click="beat = 3"
              >
                3/4
              </v-btn>
            </v-col>
            <v-col cols="3">
              <v-btn
                :color="beat === 4 ? 'primary' : ''"
                @click="beat = 4"
              >
                4/4
              </v-btn>
            </v-col>
          </v-row>
        </v-card-text>
        <v-card-text>
          <v-btn
            block
            @click="save"
          >
            保存
          </v-btn>
        </v-card-text>
      </v-card>
    </v-dialog>
  </div>
</template>

<script setup lang="ts">
import { ref } from "vue";
import { loadBeatsPerMeasure, saveBeatsPerMeasure } from "@/settings";

const emit = defineEmits<{ save: [] }>();

const dialog = ref(false);
const beat = ref(4);

function showDialog() {
  beat.value = loadBeatsPerMeasure();
  dialog.value = true;
}

function save() {
  saveBeatsPerMeasure(beat.value);
  emit("save");
  dialog.value = false;
}

defineExpose({ showDialog });
</script>
