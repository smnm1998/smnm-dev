# apps/api

NestJS 12 백엔드. ESM, Node 26, Vitest. 공통 원칙은 루트 `CLAUDE.md`, API 응답 규칙은 `docs/conventions/api.md`.

## 명령

- `pnpm --filter api dev` / `build` / `lint` / `typecheck` / `test` / `test:e2e`
- 빌드 결과는 `node dist/main.js`로 확인한다. Vitest는 tsconfig와 상관없이 데코레이터 메타데이터를 만들어서, 테스트 통과가 빌드 동작을 보장하지 않는다.

## import

- 상대 경로 import는 `.js` 확장자로 쓴다 (`./app.module.js`). ESM은 확장자를 찾아 주지 않는다.
- 타입으로만 쓰는 것은 `import type`. 런타임 값으로 쓰는 것(DI로 주입받는 클래스, `app.get(ConfigService)`의 토큰)은 일반 import.
  - DI 클래스를 `import type`으로 가져오면 `design:paramtypes`에서 빠져 주입이 깨진다.
  - DTO 클래스도 일반 import. `import type`이면 검증 파이프가 DTO 대신 `Function`을 받아, 올바른 요청까지 "property … should not exist"로 거절한다. tsc · eslint는 잡지 못한다.

## 설정 · 환경변수

- 앱 코드에서 `process.env`를 직접 읽지 않는다. `ConfigService<Env, true>`의 `get(key, { infer: true })`로 읽는다.
- 새 환경변수를 추가할 때:
  1. `src/config/env.schema.ts`에 규칙을 추가한다
  2. `env.schema.spec.ts`에 정상 · 거부 케이스를 추가한다
  3. 변수 이름을 사용자에게 알려 `.env.example`에 적게 한다 (Claude는 `.env` 계열을 읽거나 쓰지 않음)
  4. 필수 값이면 `vitest.e2e.config.ts`의 `test.env`에도 넣는다

## 앱 조립

- 전역 필터 · 파이프는 `AppModule`의 `APP_FILTER` · `APP_PIPE` 프로바이더로 등록한다. DI를 받고, `AppModule`을 쓰는 E2E에도 자동으로 적용된다. `app.useGlobalFilters()` · `useGlobalPipes()`는 쓰지 않는다.
- Express 미들웨어(helmet), CORS처럼 앱 인스턴스에 거는 설정은 `src/setup-app.ts`의 `setupApp()`에 둔다. `main.ts`와 E2E(`test/create-test-app.ts`)가 같은 함수를 쓴다.
- `setupApp()`은 `init()`/`listen()` 전에 부른다. 라우트보다 늦게 등록된 미들웨어는 실행되지 않는다.

## 예외 · 검증

응답 형식은 `docs/conventions/api.md` 5번(RFC 9457). 변환은 `src/common/exceptions/`의 전역 필터가 한곳에서 한다.

- 오류는 `throw`로 알린다. 컨트롤러 · 서비스에서 `res.status().json()`으로 오류 응답을 직접 만들지 않는다.
- 도메인 오류는 `AppException(status, code, detail, { cause })`. 상태 코드만 있는 Nest 내장 예외(`NotFoundException` 등)는 상태 코드로 코드가 정해져서, 도메인 의미를 담을 때는 쓰지 않는다.
- `detail`은 응답 본문에 그대로 나간다. 화면에 보여도 되는 문장만 넣고, 내부 정보(SQL, 주소, 원래 에러)는 `cause`로 넘긴다.
  - 필터는 **5xx만** 로그에 남기고, 이때 `cause`의 메시지와 스택도 함께 기록된다. 4xx의 `cause`는 어디에도 기록되지 않는다.
  - `AppException`의 `detail`은 5xx여도 그대로 나간다. 필터가 일반 문장으로 바꾸는 것은 Nest 내장 예외와 알 수 없는 오류의 5xx뿐이다.
- 새 에러 코드는 `packages/shared/src/error-codes.ts`에만 추가하고 shared를 다시 빌드한다. `docs/conventions/api.md` 5번 목록도 함께 고친다.
- 예외 필터는 요청 처리 흐름 안에서 난 오류만 잡는다. `setTimeout` 콜백이나 `await`하지 않은 Promise의 오류는 필터를 거치지 않고 프로세스를 죽일 수 있다. 비동기 작업은 `await`한다.
- DTO는 class-validator 데코레이터로 규칙을 단다. 전역 파이프가 `whitelist` + `forbidNonWhitelisted`라서 **규칙 데코레이터가 없는 필드는 "없는 키"로 거절된다.**
- 중첩 객체 · 배열은 `@ValidateNested({ each: true })`와 `@Type(() => 하위 DTO)`를 짝으로 단다. `@Type`이 없으면 안쪽이 평범한 객체로 남아 모든 키가 거절된다. `Type`은 `class-transformer`에서 가져온다(`@nestjs/common`의 `Type`은 타입이다).
- 쿼리 · 경로 파라미터는 항상 문자열로 들어온다. 숫자는 `@Type(() => Number)`를 달고, 불리언은 `@Transform(({ value }) => value === "true")`로 바꾼다. `@Type(() => Boolean)`과 전역 `enableImplicitConversion`은 `"false"`를 `true`로 바꾸므로 쓰지 않는다.

## 외부 호출

- 외부 호출(DB, HTTP, 스토리지)에는 제한 시간을 명시한다. 라이브러리 기본값이 무한 대기일 수 있으므로 문서나 설치된 코드로 확인한다.
- 접속과 응답은 제한 시간이 따로다. 접속 제한만 두면, 이미 맺은 연결에서 상대가 멈출 때 요청이 끝나지 않는다. 상대를 실제로 멈춰서 확인한다(DB는 `docker pause`).

## 데이터베이스

- DB는 주입받은 `PrismaService`로만 쓴다. 앱 코드에서 `new PrismaClient()`를 만들지 않는다. 인스턴스마다 커넥션 풀이 따로 생기고, 종료할 때 닫히지 않는다.
- `src/generated/`는 `prisma generate`의 결과물이다. 고치거나 커밋하지 않는다. `prisma/schema.prisma`를 바꾸면 `pnpm --filter api generate`를 실행한다(turbo 작업은 자동으로 먼저 실행함).
- 쿼리 제한 시간은 `PrismaService`에 있다: 접속 5초, 쿼리 10초(DB가 취소), DB 무응답 12초(서버가 포기). `query_timeout`은 `statement_timeout`보다 길게 둔다.
- raw SQL은 태그 템플릿 `$queryRaw`로 쓴다. `${값}`이 SQL에 끼워지지 않고 파라미터로 전달된다. `$queryRawUnsafe` · `$executeRawUnsafe`에 문자열을 이어 붙이면 SQL 인젝션이 된다.
- raw SQL의 `count(*)`는 `bigint`로 온다. `JSON.stringify`가 실패하므로 `count(*)::int`로 바꾼다.
- raw SQL의 테이블 · 컬럼 이름은 tsc와 eslint가 검사하지 못한다. raw SQL을 쓰면 실제 DB로 실행하는 E2E를 함께 쓴다.
- 연결은 `onApplicationShutdown`에서 닫는다. `onModuleDestroy`는 HTTP 서버가 닫히기 전이라, 처리 중인 요청이 연결을 다시 열어 남긴다.
- `/health`는 DB를 확인하지 않는다(서버 생존). DB 상태는 `/health/ready`만 본다. 서버는 DB가 꺼져 있어도 뜬다.

## 로깅

- 로그는 nestjs-pino로 남긴다. `console.log`를 쓰지 않는다.
- 토큰 · 쿠키 · 비밀번호가 담길 수 있는 헤더나 필드가 새로 생기면 `src/logger/logger.options.ts`의 `redact`에 경로를 추가하고, 로그에 값이 남지 않는지 테스트한다.

## 테스트

- 단위: `src/**/*.spec.ts` (대상 파일 옆) / E2E: `test/**/*.e2e-spec.ts`, 앱은 `createTestApp()`으로 만든다.
- E2E에는 테스트 DB가 필요하다(`docker compose up -d --wait`). `test/global-setup.ts`가 DB 이름이 `_test`로 끝나는지, 접속되는지 먼저 확인하고 아니면 테스트를 시작하지 않는다.
- 테스트 DB의 버전 · 계정 · 이름 · 포트는 `docker-compose.yml`(`db-test`), `.github/workflows/ci.yml`, `vitest.e2e.config.ts` 세 곳에 있다. 하나를 바꾸면 모두 맞춘다.
- `test:e2e`는 turbo 캐시를 끈다(`turbo.json`). DB 상태는 캐시 키에 들어가지 않아서, 켜 두면 DB가 꺼져도 이전 성공이 재생된다.
- 다른 DB 연결로 앱을 띄울 때는 `createTestApp({ prisma })`로 바꿔 끼운다.
- 비동기 결과는 `setTimeout`으로 기다리지 않고 `expect.poll`로 조건을 확인한다.
- 테스트 전용 라우트는 `test/`에 컨트롤러로 두고 `createTestApp({ controllers: [...] })`로 붙인다. `src`나 `AppModule`에 넣지 않는다(`test/`는 빌드에 들어가지 않음).
- 실패만 확인하는 테스트는 성공 케이스와 짝을 맞춘다. 모든 요청을 거절하는 상태도 실패 테스트는 통과한다.
- 기대값은 손으로 적는다. 구현에서 값을 가져와 비교하지 않는다.
- "없어야 한다"는 테스트는 "있어야 한다" 테스트와 짝을 맞춘다. 기능이 통째로 빠져도 통과하기 때문이다.
- 규칙을 추가하면 그 규칙을 지웠을 때 해당 테스트가 실패하는지 확인한다(변이 확인).