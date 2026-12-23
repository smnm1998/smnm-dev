import type { INestApplication } from "@nestjs/common";
import { ConfigService } from "@nestjs/config";
import request from "supertest";
import type { App } from "supertest/types.js";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import type { Env } from "../src/config/env.schema.js";
import { PrismaService } from "../src/prisma/prisma.service.js";
import { createTestApp } from "./create-test-app.js";

describe("DB가 켜져 있을 때", () => {
  let app: INestApplication<App>;

  beforeAll(async () => {
    app = await createTestApp();
  });

  afterAll(async () => {
    await app.close();
  });

  it.each(["/health", "/health/ready"])(
    "GET %s는 200과 { status: 'ok' }를 반환한다",
    async (url) => {
      const res = await request(app.getHttpServer()).get(url).expect(200);

      expect(res.body).toEqual({ status: "ok" });
    },
  );
});

describe("DB가 꺼져 있을 때", () => {
  let app: INestApplication<App>;

  beforeAll(async () => {
    // 1번 포트에는 아무 서버도 없어서 연결이 바로 거절됨
    const config = new ConfigService<Env, true>({
      DATABASE_URL: "postgresql://blog:blog@127.0.0.1:1/blog_test",
    });
    app = await createTestApp({ prisma: new PrismaService(config) });
  });

  afterAll(async () => {
    await app.close();
  });

  it("GET /health는 그대로 200", async () => {
    const res = await request(app.getHttpServer()).get("/health").expect(200);

    expect(res.body).toEqual({ status: "ok" });
  });

  it("GET /health/ready는 503이고, 원인은 응답에 나가지 않는다", async () => {
    const res = await request(app.getHttpServer())
      .get("/health/ready")
      .expect(503);

    expect(res.body).toEqual({
      type: "about:blank",
      title: "Service Unavailable",
      status: 503,
      detail: "서버에서 오류가 발생했습니다.",
      instance: "/health/ready",
      code: "INTERNAL_ERROR",
    });
  });
});
