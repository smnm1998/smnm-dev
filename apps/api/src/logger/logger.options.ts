import { randomUUID } from "node:crypto";
import type { Options } from "pino-http";
import type { Env } from "../config/env.schema.js";

const LEVEL_BY_ENV = {
  development: "debug",
  test: "silent",
  production: "info",
} as const;

const HEALTH_PATHS = new Set(["/health", "/health/ready"]);

export function createPinoHttpOptions(nodeEnv: Env["NODE_ENV"]): Options {
  return {
    level: LEVEL_BY_ENV[nodeEnv],
    // 요청마다 ID를 만들고 응답 헤더로도 돌려줌 (문의가 오면 이 값으로 로그를 찾음)
    genReqId: (_req, res) => {
      const id = randomUUID();
      res.setHeader("X-Request-Id", id);
      return id;
    },
    redact: {
      paths: [
        "req.headers.authorization",
        "req.headers.cookie",
        'res.headers["set-cookie"]',
      ],
      censor: "[Redacted]",
    },
    // 배포 플랫폼이 주기적으로 부르는 헬스체크는 기록하지 않음
    autoLogging: { ignore: (req) => HEALTH_PATHS.has(req.url ?? "") },
    // 개발 환경에서만 읽기 좋은 모양으로 바꿈. 변환은 워커 스레드에서 실행됨
    transport:
      nodeEnv === "development" ? { target: "pino-pretty" } : undefined,
  };
}
