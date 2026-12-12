// @ts-check
import stylistic from "@stylistic/eslint-plugin";
import { vueTsConfigs, withVueTs } from "@vue/eslint-config-typescript";
import { globalIgnores } from "eslint/config";
import pluginVue from "eslint-plugin-vue";

export default withVueTs(
  { name: "app/files-to-lint", files: ["**/*.{ts,mts,vue}"] },
  globalIgnores(["dist/**", "playwright-report/**", "test-results/**", "tests/e2e/.generated/**", "reports/**", ".stryker-tmp/**"]),
  pluginVue.configs["flat/recommended"],
  vueTsConfigs.recommended,
  // フォーマットも ESLint で見る（Prettier は使わない）
  stylistic.configs.customize({ indent: 2, quotes: "double", semi: true }),
  {
    name: "app/rules",
    rules: {
      // 既存のコンポーネント名（metronome / tuner）を維持する
      "vue/multi-word-component-names": "off",
      // 渡されなかった props は undefined のまま扱う（tuner-meter は cent が undefined のとき針を薄くする）
      "vue/require-default-prop": "off",
    },
  },
);
