<template>
  <div
    id="container"
    class="d-inline-block float-right"
  >
    <v-btn
      icon
      flat
      @click="emit('down')"
    >
      <v-icon>mdi-triangle-small-down</v-icon>
    </v-btn>
    <div id="a4">
      {{ a4 }}
    </div>
    hz
    <v-btn
      icon
      flat
      @click="emit('up')"
    >
      <v-icon>mdi-triangle-small-up</v-icon>
    </v-btn>
  </div>
</template>

<script setup lang="ts">
defineProps<{ a4: number }>();
const emit = defineEmits<{ up: []; down: [] }>();
</script>

<style lang="scss" scoped>
#container {
  border: 1px solid #a7a7a7a4;
}
#a4 {
  font-size: large;
  display: inline-block;
}
</style>
