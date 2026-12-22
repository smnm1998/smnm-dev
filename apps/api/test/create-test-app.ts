import type { INestApplication, Type } from "@nestjs/common";
import { Test } from "@nestjs/testing";
import type { App } from "supertest/types.js";
import { AppModule } from "../src/app.module.js";
import { setupApp } from "../src/setup-app.js";

interface TestAppOptions {
  // 테스트에서만 쓰는 라우트 (실제 앱에는 넣지 않음)
  controllers?: Type[];
}

// main.ts와 같은 순서로 앱을 준비 (모듈 컴파일 -> setupApp -> init)
export async function createTestApp(
  options: TestAppOptions = {},
): Promise<INestApplication<App>> {
  const moduleRef = await Test.createTestingModule({
    imports: [AppModule],
    controllers: options.controllers ?? [],
  }).compile();

  const app = moduleRef.createNestApplication<INestApplication<App>>();
  setupApp(app);
  await app.init();

  return app;
}
