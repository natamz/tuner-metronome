import { defineConfig, mergeConfig } from "vitest/config";
import viteConfig from "./vite.config.ts";

export default mergeConfig(
  viteConfig,
  defineConfig({
    test: {
      // tests/e2e の *.spec.ts は Playwright のテストなので、Vitest では拾わない
      include: ["tests/unit/**/*.test.ts"],
      // 単体テストのファイルがまだなくても失敗にしない
      passWithNoTests: true,
    },
  }),
);
