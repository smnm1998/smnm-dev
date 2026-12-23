import { defineConfig } from "vitest/config";

// E2E: 앱 전체를 띄워 HTTP 요청으로 확인함. 단위 테스트와 실행을 나눔
export default defineConfig({
  test: {
    include: ["test/**/*.e2e-spec.ts"],
    globalSetup: "test/global-setup.ts",
    env: {
      CORS_ORIGINS: "http://localhost:3000",
      // docker-compose.yml의 db-test (5433)
      DATABASE_URL: "postgresql://blog:blog@localhost:5433/blog_test",
    },
  },
});
