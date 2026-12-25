import vitest from "@vitest/eslint-plugin";
import { defineConfig } from "eslint/config";

/**
 * 테스트 파일 전용 규칙
 * 테스트를 쓰는 앱의 eslint.config.js에서 base 뒤에 붙임
 */
export default defineConfig({
  files: [
    "**/*.spec.ts",
    "**/*.spec.tsx",
    "**/*.e2e-spec.ts",
    "**/*.test.ts",
    "**/*.test.tsx",
  ],
  plugins: { vitest },
  rules: {
    ...vitest.configs.recommended.rules,
    // recommended는 .skip을 경고로만 둠. 경고는 CI를 막지 못하므로 둘 다 에러로
    "vitest/no-focused-tests": "error",
    "vitest/no-disabled-tests": "error",
  },
});
