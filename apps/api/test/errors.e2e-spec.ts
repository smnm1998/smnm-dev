import type { INestApplication } from "@nestjs/common";
import { Logger } from "nestjs-pino";
import request from "supertest";
import type { App } from "supertest/types.js";
import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";
import { createTestApp } from "./create-test-app.js";
import { ErrorsTestController } from "./errors-test.controller.js";

const PROBLEM_JSON = "application/problem+json";

describe("에러 응답 (RFC 9457)", () => {
  let app: INestApplication<App>;

  beforeAll(async () => {
    app = await createTestApp({ controllers: [ErrorsTestController] });
  });

  afterAll(async () => {
    await app.close();
  });

  it("없는 경로는 404 NOT_FOUND", async () => {
    const res = await request(app.getHttpServer()).get("/nope").expect(404);

    // Express가 "; charset=utf-8"을 붙여서 포함 여부로 확인
    expect(res.headers["content-type"]).toContain(PROBLEM_JSON);
    expect(res.body).toEqual({
      type: "about:blank",
      title: "Not Found",
      status: 404,
      detail: "Cannot GET /nope",
      instance: "/nope",
      code: "NOT_FOUND",
    });
  });

  it("중첩 필드 검증 실패는 400 VALIDATION_FAILED와 pointer", async () => {
    const res = await request(app.getHttpServer())
      .post("/test-errors/posts")
      .send({ title: "글", tags: [{ name: 1 }] })
      .expect(400);

    expect(res.headers["content-type"]).toContain(PROBLEM_JSON);
    expect(res.body).toMatchObject({
      status: 400,
      code: "VALIDATION_FAILED",
      errors: [{ pointer: "#/tags/0/name", detail: "name must be a string" }],
    });
  });

  it("올바른 값은 검증을 통과해 핸들러까지 간다", async () => {
    const res = await request(app.getHttpServer())
      .post("/test-errors/posts")
      .send({ title: "글", tags: [{ name: "nest" }] })
      .expect(201);

    expect(res.body).toEqual({ title: "글" });
  });

  it("예상 못 한 오류는 500이고, 원인은 응답이 아니라 로그에만 남는다", async () => {
    const logError = vi.spyOn(app.get(Logger), "error");

    const res = await request(app.getHttpServer())
      .get("/test-errors/crash")
      .expect(500);

    expect(res.body).toEqual({
      type: "about:blank",
      title: "Internal Server Error",
      status: 500,
      detail: "서버에서 오류가 발생했습니다.",
      instance: "/test-errors/crash",
      code: "INTERNAL_ERROR",
    });
    expect(JSON.stringify(res.body)).not.toContain("ECONNREFUSED");
    expect(logError).toHaveBeenCalledWith(
      expect.objectContaining({
        message: "connect ECONNREFUSED 10.0.0.5:5432",
      }),
      "ProblemDetailsFilter",
    );
    logError.mockRestore();
  });
});
