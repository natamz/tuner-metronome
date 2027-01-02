import { createApp } from "vue";
import "vuetify/styles";
import { createVuetify } from "vuetify";
import { aliases, mdi } from "vuetify/iconsets/mdi";
import "@mdi/font/css/materialdesignicons.css";
import App from "./App.vue";
import { audioSession } from "./audio/session";
import { loadPlayInSilentMode } from "./settings";

const vuetify = createVuetify({
  icons: {
    defaultSet: "mdi",
    aliases,
    sets: {
      mdi,
    },
  },
  theme: {
    // Vuetify 4 の既定（OS の設定に合わせる）にせず、これまでどおりライトで表示する
    defaultTheme: "light",
  },
});

// 音を鳴らす前に、保存されている設定に合わせておく
audioSession.setPlayInSilentMode(loadPlayInSilentMode());

createApp(App).use(vuetify).mount("#app");
