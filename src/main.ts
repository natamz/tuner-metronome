import { createApp } from "vue";
import "vuetify/styles";
import { createVuetify } from "vuetify";
import { aliases, mdi } from "vuetify/iconsets/mdi";
import "@mdi/font/css/materialdesignicons.css";
import App from "./App.vue";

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

createApp(App).use(vuetify).mount("#app");
