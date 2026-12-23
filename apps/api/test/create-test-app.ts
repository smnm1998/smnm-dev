import type { INestApplication, Type } from "@nestjs/common";
import { Test } from "@nestjs/testing";
import type { App } from "supertest/types.js";
import { AppModule } from "../src/app.module.js";
import { PrismaService } from "../src/prisma/prisma.service.js";
import { setupApp } from "../src/setup-app.js";

interface TestAppOptions {
  // 테스트에서만 쓰는 라우트 (실제 앱에는 넣지 않음)
  controllers?: Type[];
  // 기본 테스트 DB 대신 쓸 연결 (예: 꺼져 있는 DB)
  prisma?: PrismaService;
}

// main.ts와 같은 순서로 앱을 준비 (모듈 컴파일 -> setupApp -> init)
export async function createTestApp(
  options: TestAppOptions = {},
): Promise<INestApplication<App>> {
  const builder = Test.createTestingModule({
    imports: [AppModule],
    controllers: options.controllers ?? [],
  });

  if (options.prisma) {
    builder.overrideProvider(PrismaService).useValue(options.prisma);
  }

  const moduleRef = await builder.compile();

  const app = moduleRef.createNestApplication<INestApplication<App>>();
  setupApp(app);
  await app.init();

  return app;
}
