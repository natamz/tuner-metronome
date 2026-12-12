import { defineConfig, mergeConfig } from "vitest/config";
import viteConfig from "./vite.config.ts";

export default mergeConfig(
  viteConfig,
  defineConfig({
    test: {
      // tests/e2e の *.spec.ts は Playwright のテストなので、Vitest では拾わない
      include: ["tests/unit/**/*.test.ts"],
      // vi.stubGlobal で置き換えたもの（localStorage）を、テストごとに元に戻す
      unstubGlobals: true,
    },
  }),
);
