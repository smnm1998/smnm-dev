import type { CorsOptions, INestApplication } from "@nestjs/common";
import { ConfigService } from "@nestjs/config";
import type { Env } from "./config/env.schema.js";
import helmet from "helmet";

// main.ts와 E2E가 같은 설정을 쓰도록 한곳에 모음. init()/listen() 전에 불러야 라우트보다 먼저 실행됨
export function setupApp(app: INestApplication): void {
  const config = app.get<ConfigService<Env, true>>(ConfigService);

  app.use(helmet());
  app.enableCors({
    origin: config.get("CORS_ORIGINS", { infer: true }),
    // httpOnly 쿠키 인증(W3)에 필요, 이때 origin이 *이면 브라우저가 응답을 버림
    credentials: true,
    // 다른 출처의 JS는 기본 응답 헤더만 읽을 수 있어서 요청 ID를 열어줌
    exposedHeaders: ["X-Request-Id"],
    // 브라우저가 preflight 결과를 10분 동안 재사용
    maxAge: 600,
  } satisfies CorsOptions);
}
