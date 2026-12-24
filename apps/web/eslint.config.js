import { defineConfig, globalIgnores } from "eslint/config";
import next from "eslint-config-next/core-web-vitals";
import base from "@repo/config/eslint/base.js";

export default defineConfig(globalIgnores(["next-env.d.ts"]), next, base, {
  // 커밋 hook은 저장소 루트에서 ESLint를 실행하므로 앱 위치르 알려 줌
  settings: { next: { rootDir: import.meta.dirname } },
});
