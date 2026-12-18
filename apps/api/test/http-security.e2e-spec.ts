import type { INestApplication } from "@nestjs/common";
import request from "supertest";
import type { App } from "supertest/types.js";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { createTestApp } from "./create-test-app.js";

// vitest.e2e.config.ts의 CORS_ORIGINS와 같은 값
const ALLOWED_ORIGIN = "http://localhost:3000";

// 포트만 달라도 다른 출처
const OTHER_ORIGIN = "http://localhost:3001";

describe("HTTP 보안 설정", () => {
  let app: INestApplication<App>;

  beforeAll(async () => {
    app = await createTestApp();
  });

  afterAll(async () => {
    await app.close();
  });

  it("보안 헤더를 붙이고 X-Powered-By를 지운다", async () => {
    const res = await request(app.getHttpServer())
      .get("/health")
      .set("Origin", ALLOWED_ORIGIN)
      .expect(200);

    expect(res.headers["x-powered-by"]).toBeUndefined();
    expect(res.headers["x-content-type-options"]).toBe("nosniff");
    expect(res.headers["content-security-policy"]).toContain(
      "default-src 'self'",
    );
  });

  it("허용한 출처에는 CORS 헤더를 돌려준다", async () => {
    const res = await request(app.getHttpServer())
      .get("/health")
      .set("Origin", ALLOWED_ORIGIN)
      .expect(200);

    expect(res.headers["access-control-allow-origin"]).toBe(ALLOWED_ORIGIN);
    expect(res.headers["access-control-allow-credentials"]).toBe("true");
    expect(res.headers["access-control-expose-headers"]).toBe("X-Request-Id");
    expect(res.headers.vary).toContain("Origin");
  });

  it("허용하지 않은 출처에는 CORS 헤더를 주지 않는다", async () => {
    const res = await request(app.getHttpServer())
      .get("/health")
      .set("Origin", OTHER_ORIGIN)
      .expect(200);

    expect(res.headers["access-control-allow-origin"]).toBeUndefined();
  });

  it("preflight(OPTIONS)에 허용 메서드와 캐시 시간을 답한다", async () => {
    const res = await request(app.getHttpServer())
      .options("/health")
      .set("Origin", ALLOWED_ORIGIN)
      .set("Access-Control-Request-Method", "POST")
      .set("Access-Control-Request-Headers", "content-type")
      .expect(204);

    expect(res.headers["access-control-allow-origin"]).toBe(ALLOWED_ORIGIN);
    expect(res.headers["access-control-allow-methods"]).toContain("POST");
    expect(res.headers["access-control-allow-headers"]).toBe("content-type");
    expect(res.headers["access-control-max-age"]).toBe("600");
  });
});
