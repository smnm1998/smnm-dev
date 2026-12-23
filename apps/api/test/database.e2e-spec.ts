import { Controller, Get, type INestApplication } from "@nestjs/common";
import { ConfigService } from "@nestjs/config";
import request from "supertest";
import type { App } from "supertest/types.js";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import type { Env } from "../src/config/env.schema.js";
import { PrismaService } from "../src/prisma/prisma.service.js";
import { createTestApp } from "./create-test-app.js";

const APP_NAME = "shutdown_test";

@Controller("test-database")
class SlowController {
  constructor(private readonly prisma: PrismaService) {}

  @Get("slow")
  async slow(): Promise<{ done: true }> {
    await this.prisma.$queryRaw`SELECT 1 FROM pg_sleep(0.5)`;
    await this.prisma.$queryRaw`SELECT 1`;
    return { done: true };
  }
}

describe("DB 연결", () => {
  let app: INestApplication<App>;
  let prisma: PrismaService;

  beforeAll(async () => {
    app = await createTestApp();
    prisma = app.get(PrismaService);
  });

  afterAll(async () => {
    await app.close();
  });

  async function countConnections(): Promise<number> {
    const rows = await prisma.$queryRaw<{ count: number }[]>`
    SELECT count(*)::int AS count
    FROM pg_stat_activity
    WHERE application_name = ${APP_NAME}
  `;
    return rows[0]?.count ?? 0;
  }

  it("PrismaService는 테스트 DB에 연결된다", async () => {
    const rows = await prisma.$queryRaw`SELECT current_database() AS name`;

    expect(rows).toEqual([{ name: "blog_test" }]);
  });

  it("앱을 닫으면 처리 중인 요청을 마친 뒤 DB 연결을 닫는다", async () => {
    const config = app.get<ConfigService<Env, true>>(ConfigService);
    const url = new URL(config.get("DATABASE_URL", { infer: true }));
    url.searchParams.set("application_name", APP_NAME);

    const closingApp = await createTestApp({
      controllers: [SlowController],
      prisma: new PrismaService(
        new ConfigService<Env, true>({ DATABASE_URL: url.href }),
      ),
    });
    await closingApp.listen(0);

    // then()을 불러야 요청이 실제로 나감
    const response = request(await closingApp.getUrl())
      .get("/test-database/slow")
      .then((res) => res);
    await expect.poll(countConnections).toBe(1);

    await closingApp.close();

    expect((await response).body).toEqual({ done: true });
    await expect.poll(countConnections).toBe(0);
  });
});
