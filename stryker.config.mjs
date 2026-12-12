// @ts-check

// 単体テストに対するミューテーションテスト（npm run test:mutation）
/** @type {import("@stryker-mutator/api/core").PartialStrykerOptions} */
export default {
  testRunner: "vitest",
  // ブラウザの API に頼るもの（AudioContext・マイク）と画面は、E2E で確かめているので対象にしない
  mutate: [
    "src/**/*.ts",
    "!src/**/*.d.ts",
    "!src/main.ts",
    "!src/audio/context.ts",
    "!src/metronome/click.ts",
    "!src/tuner/useTuner.ts",
  ],
  reporters: ["clear-text", "progress", "html"],
};
