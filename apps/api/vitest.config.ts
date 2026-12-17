import { defineConfig } from "vitest/config";

// 단위 테스트: src 안의 *.spec.ts
// E2E는 vitest.e2e.config.ts
export default defineConfig({
  test: {
    include: ["src/**/*.spec.ts"],
  },
});
