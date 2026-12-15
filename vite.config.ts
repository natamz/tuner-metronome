import { fileURLToPath, URL } from "node:url";
import vue from "@vitejs/plugin-vue";
import { defineConfig } from "vite";
import { VitePWA } from "vite-plugin-pwa";
import vuetify from "vite-plugin-vuetify";

export default defineConfig({
  // GitHub Pages のプロジェクトサイト（https://<user>.github.io/tuner-metronome/）で公開する
  base: "/tuner-metronome/",
  plugins: [
    vue(),
    vuetify(),
    // ホーム画面に追加でき、一度開いたらオフラインでも開けるようにする。
    // 新しい版の Service Worker は、開いているページをすべて閉じるまで待つ（練習中にページを読み込み直さない）。
    // start_url と scope は base から決まる
    VitePWA({
      manifest: {
        id: "/tuner-metronome/",
        name: "tuner-metronome",
        short_name: "tuner-metronome",
        description: "tuner and metronome web app",
        lang: "ja",
        theme_color: "#ffffff",
        background_color: "#ffffff",
      },
      // public/favicon.svg から、favicon・ホーム画面用のアイコン・apple-touch-icon を作る
      pwaAssets: {},
      workbox: {
        // クリック音（wav）とアイコンのフォント（woff2）も、オフラインで使えるように取っておく
        globPatterns: ["**/*.{js,css,html,ico,png,svg,wav,woff2}"],
        // @mdi/font の CSS は、フォントを ?v=<版> を付けて読み込むので、v を無視して照合する
        ignoreURLParametersMatching: [/^utm_/, /^fbclid$/, /^v$/],
      },
    }),
  ],
  resolve: {
    alias: {
      "@": fileURLToPath(new URL("./src", import.meta.url)),
    },
  },
});
