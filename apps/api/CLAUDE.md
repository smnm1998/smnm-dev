# apps/api

NestJS 12 백엔드. ESM, Node 26, Vitest. 공통 원칙은 루트 `CLAUDE.md`, API 응답 규칙은 `docs/conventions/api.md`.

## 명령

- `pnpm --filter api dev` / `build` / `lint` / `typecheck` / `test` / `test:e2e`
- 빌드 결과는 `node dist/main.js`로 확인한다. Vitest는 tsconfig와 상관없이 데코레이터 메타데이터를 만들어서, 테스트 통과가 빌드 동작을 보장하지 않는다.

## import

- 상대 경로 import는 `.js` 확장자로 쓴다 (`./app.module.js`). ESM은 확장자를 찾아 주지 않는다.
- 타입으로만 쓰는 것은 `import type`. 런타임 값으로 쓰는 것(DI로 주입받는 클래스, `app.get(ConfigService)`의 토큰)은 일반 import.
  - DI 클래스를 `import type`으로 가져오면 `design:paramtypes`에서 빠져 주입이 깨진다.

## 설정 · 환경변수

- 앱 코드에서 `process.env`를 직접 읽지 않는다. `ConfigService<Env, true>`의 `get(key, { infer: true })`로 읽는다.
- 새 환경변수를 추가할 때:
  1. `src/config/env.schema.ts`에 규칙을 추가한다
  2. `env.schema.spec.ts`에 정상 · 거부 케이스를 추가한다
  3. 변수 이름을 사용자에게 알려 `.env.example`에 적게 한다 (Claude는 `.env` 계열을 읽거나 쓰지 않음)
  4. 필수 값이면 `vitest.e2e.config.ts`의 `test.env`에도 넣는다

## 앱 조립

- 미들웨어, CORS, 전역 파이프 · 필터처럼 앱 전체에 거는 설정은 `src/setup-app.ts`의 `setupApp()`에 둔다. `main.ts`와 E2E(`test/create-test-app.ts`)가 같은 함수를 쓴다.
- `setupApp()`은 `init()`/`listen()` 전에 부른다. 라우트보다 늦게 등록된 미들웨어는 실행되지 않는다.

## 로깅

- 로그는 nestjs-pino로 남긴다. `console.log`를 쓰지 않는다.
- 토큰 · 쿠키 · 비밀번호가 담길 수 있는 헤더나 필드가 새로 생기면 `src/logger/logger.options.ts`의 `redact`에 경로를 추가하고, 로그에 값이 남지 않는지 테스트한다.

## 테스트

- 단위: `src/**/*.spec.ts` (대상 파일 옆) / E2E: `test/**/*.e2e-spec.ts`, 앱은 `createTestApp()`으로 만든다.
- 기대값은 손으로 적는다. 구현에서 값을 가져와 비교하지 않는다.
- "없어야 한다"는 테스트는 "있어야 한다" 테스트와 짝을 맞춘다. 기능이 통째로 빠져도 통과하기 때문이다.
- 규칙을 추가하면 그 규칙을 지웠을 때 해당 테스트가 실패하는지 확인한다(변이 확인).