import { createServer } from "node:http";
import { Writable } from "node:stream";
import { pinoHttp } from "pino-http";
import request from "supertest";
import { describe, expect, it } from "vitest";
import { createPinoHttpOptions } from "./logger.options.js";

// 운영 설정으로 로거를 붙인 서버. 로그는 배열에 모아 검사
function createLoggedServer() {
  const logs: string[] = [];
  const destination = new Writable({
    write(chunk: Buffer, _encoding, done) {
      logs.push(chunk.toString());
      done();
    },
  });

  const logRequest = pinoHttp(createPinoHttpOptions("production"), destination);

  const server = createServer((req, res) => {
    logRequest(req, res);
    res.setHeader("Set-Cookie", "refresh=secret-set-cookie");
    res.end("ok");
  });

  return { server, logs };
}

describe("createPinoHttpOptions", () => {
  it("authorization, cookie, set-cookie 값을 로그에 남기지 않는다", async () => {
    const { server, logs } = createLoggedServer();

    await request(server)
      .get("/points")
      .set("Authorization", "Bearer secret-token")
      .set("Cookie", "session=secret-cookie");

    const output = logs.join("");
    expect(logs).toHaveLength(1);
    expect(output).not.toContain("secret-token");
    expect(output).not.toContain("secret-cookie");
    expect(output).not.toContain("secret-set-cookie");
    expect(output).toContain("[Redacted]");
  });

  it("요청 ID를 응답 헤더와 로그에 같은 값으로 남긴다", async () => {
    const { server, logs } = createLoggedServer();

    const res = await request(server).get("/posts");
    const requestId = res.headers["x-request-id"];
    const log = JSON.parse(logs[0] ?? "{}") as { req?: { id?: unknown } };
    expect(requestId).toMatch(/^[0-9a-f-]{36}$/);
    expect(log.req?.id).toBe(requestId);
  });

  it.each(["/health", "/health/ready"])(
    "헬스체크 요청(%s)은 기록하지 않는다",
    async (url) => {
      const { server, logs } = createLoggedServer();
      await request(server).get(url);
      expect(logs).toHaveLength(0);
    },
  );
});
