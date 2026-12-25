# 01. 기반 세팅

> 상태: 진행 중 · 주차: W1 · 태그: v0.1.0
> 흐름: `/feature`로 명세 → 티켓으로 분할 → 매일 `/today`로 진행 → **티켓 하나 = 브랜치 하나 = PR 하나** → 잘게 커밋 → squash merge
> 구성: **1부 큰 틀**(전체에 걸친 내용) → **2부 티켓 상세**(티켓마다 범위, 수용 기준, 테스트, 학습 포인트)

# 1부. 큰 틀

## 목표
기능 코드를 쓰기 전에 검사, 테스트, 에러 처리, DB 연결, 화면 뼈대를 갖춘다.
이후 모든 티켓은 `pnpm check`와 CI를 거쳐 `main`에 들어간다.

## 범위 밖
- 테이블과 마이그레이션 (W2부터 기능별로 추가. 이번에는 ERD 초안까지만)
- 인증, Swagger, 배포, Dockerfile
- 글 목록, 글 상세 등 실제 페이지
- 헤더의 검색 동작 (W5)

## 설계 결정
이유는 `docs/decisions.md` 2026-12-12 행에 있다.

| 항목 | 결정 |
|---|---|
| 명세 형태 | 문서 하나에 큰 틀을 두고 그 아래 티켓별 상세 |
| Node | 26 (LTS), `.nvmrc`와 `engines`로 고정 |
| TypeScript | 6.0.x 고정 |
| ESLint | 10 (flat config) |
| Prisma | 7.10.x 고정 (`prisma`, `@prisma/client`, `@prisma/adapter-pg` 같은 버전) |
| Nest 모듈 방식 / 테스트 | ESM / Vitest |
| `packages/shared` 빌드 | `tsc` |
| 저장소 | public, `main` 보호 규칙 사용 |
| ERD | W1 마지막에 전체 초안, 테이블은 기능별로 추가 |

## 티켓
위에서부터 순서대로 진행한다.
- [x] `01-1` `chore/01-1-monorepo`: 모노레포와 공용 설정, `pnpm check` (PR #1)
- [x] `01-2` `chore/01-2-ci`: CI, PR 템플릿, `main` 보호 (PR #2)
- [x] `01-3` `feat/01-3-nest-bootstrap`: Nest 뼈대, 환경변수 검증, 로깅, 헬스체크 (PR #3, 후속 `chore/01-3-followup`)
- [x] `01-4` `feat/01-4-exception-filter`: 전역 예외 필터(RFC 9457), 요청 검증, `packages/shared` (PR #5)
- [x] `01-5` `feat/01-5-prisma`: 로컬 DB, Prisma 연결, 실제 DB E2E (PR #6)
- [x] `01-6` `feat/01-6-web-bootstrap`: Next 뼈대, 디자인 토큰, 글꼴, 테마 선택 (PR #7)
- [ ] `01-7` `feat/01-7-layout`: 공통 레이아웃(헤더, 푸터)
- [ ] `01-8` `docs/01-8-erd`: 전체 ERD 초안

의존 관계: `01-1` → `01-2` → `01-3` → `01-4` → `01-5`. `01-6` → `01-7`은 `01-2` 이후면 언제든 가능하다. `01-8`은 독립적이다.

## 전체 수용 기준
- [ ] 새로 clone한 폴더에서 README 순서대로 설치하면 `pnpm check`가 통과한다
- [ ] `pnpm dev` 하나로 web과 api가 함께 뜬다
- [ ] 모든 변경이 PR과 CI 통과를 거쳐 `main`에 들어간다

## 미결정
해당 티켓을 시작할 때 정한다.
- [x] `01-3` 환경변수 검증 도구: **zod** (2026-12-16 결정, `decisions.md`)
- [x] `01-5` 헬스체크 구성: **`/health`(서버 생존)와 `/health/ready`(DB 연결) 분리** (2026-12-22 결정, `decisions.md`)
- [ ] `01-7` 아직 없는 메뉴(Portfolio, Contact): ★A 페이지가 생길 때 메뉴에 추가 / B 처음부터 두고 준비 중 페이지로 연결

---

# 2부. 티켓 상세

## 01-1 모노레포
**범위**
- pnpm workspace, Turborepo, `.nvmrc`
- `packages/config`: 공용 TypeScript(`strict`), ESLint 설정. Prettier는 저장소 전체가 같은 모양을 쓰므로 루트 `.prettierrc`
- husky + lint-staged: 커밋할 때 바뀐 파일만 린트와 포맷
- `pnpm check` = lint + typecheck + test
- README: 설치와 실행 순서

**수용 기준**
- [x] `pnpm check`가 통과한다
- [x] 일부러 만든 타입 오류와 린트 오류를 `pnpm check`가 각각 잡는다 (확인 후 되돌림)
- [x] 포맷이 어긋난 파일을 커밋하면 자동으로 정리된다
- [x] 변경 없이 `pnpm check`를 다시 실행하면 turbo 캐시를 쓴다

**확인 필요**
- ESLint 10과 `eslint-plugin-react`: 플러그인이 선언한 지원 범위는 9까지다. Next 공식 템플릿은 ESLint 10을 쓰므로 실제 동작은 `01-6`에서 확인한다 → 확인함(2026-12-23): `eslint-config-next` 16.5.3으로 React, hooks, jsx-a11y 규칙이 모두 동작함. 설치할 때 peer 경고만 나옴

**학습 포인트**: workspace와 패키지 경계, turbo 작업 그래프와 캐시, ESLint flat config

## 01-2 CI와 main 보호
**범위**
- GitHub Actions: PR마다 `pnpm format:check` → `pnpm check` → `pnpm build`
- PR 템플릿: 작업 내용 / 학습 포인트 / 테스트 / 스크린샷
- `main` 보호 규칙: PR 필수, CI 통과 필수, force push 금지, squash merge만 허용
- Claude용 hook: `main`으로 가는 push 차단. `test-hooks.sh`에 케이스 추가

**수용 기준**
- [x] CI가 실패한 PR은 머지 버튼이 막힌다
- [x] 터미널에서 `main`에 직접 push하면 GitHub가 거절한다
- [x] `bash .claude/hooks/test-hooks.sh`가 새 케이스까지 모두 통과한다

**주의**: 본인 PR은 본인이 승인할 수 없으므로 필수 승인 수는 0으로 둔다

**학습 포인트**: CI와 로컬 검사를 같은 명령으로 맞추는 이유, 잠금 파일 고정 설치(`--frozen-lockfile`)

## 01-3 Nest 뼈대
**범위**
- `apps/api`: Nest 12, ESM, Vitest
- 환경변수 검증, `.env.example` (사용자가 작성)
- nestjs-pino 로깅: 요청 ID, 민감한 헤더(`authorization`, `cookie`) 가림
- helmet, CORS 허용 목록
- `GET /health`
- `apps/api/CLAUDE.md`

**수용 기준**
- [x] 필수 환경변수가 빠지면 어떤 값이 없는지 알려주고 서버가 뜨지 않는다
- [x] `GET /health`가 200을 반환한다
- [x] 로그에 `authorization`과 `cookie` 값이 남지 않는다

**API 계약**

| 메서드 | 경로 | 요청 | 응답 | 에러 코드 |
|---|---|---|---|---|
| GET | `/health` | – | 200 `{ "status": "ok" }` | – |

**테스트**
- 단위: 환경변수 검증 (정상, 누락, 잘못된 형식)
- E2E: `/health`

**확인 필요**
- `src` 밖의 TS 파일(`vitest.config.ts` 등)이 타입 기반 린트(`projectService`)에서 에러가 나는지
- Vitest에서 데코레이터 메타데이터 기반 DI가 추가 설정 없이 동작하는지
- E2E 설정 파일 이름은 `vitest.e2e.config.ts`로 한다. CLI 기본 이름 `vitest.config.e2e.ts`는 소스 작성 차단 hook의 허용 패턴(`*.config.ts`)에 맞지 않는다

**학습 포인트**: 모듈 / 프로바이더 / DI, Nest 부트스트랩 과정, ESM과 CommonJS의 차이
- **Node 기본기**: Node가 파일을 ESM/CommonJS로 판단하는 규칙(`"type"`, `.mjs`/`.cjs`), `process.env`(값이 모두 문자열이라 검증과 변환이 필요한 이유), 이벤트 루프 기초와 로깅이 요청 처리에 주는 부담(동기 쓰기 vs 워커 스레드)

## 01-4 예외 필터
이번 명세의 핵심 학습 티켓.

**범위**
- `packages/shared`: 에러 코드 const 객체, Problem Details 타입. `tsc`로 빌드
- 도메인 예외의 기반 클래스 (에러 코드를 담는 예외)
- 전역 예외 필터: 모든 예외를 `docs/conventions/api.md` 5번 형식으로 변환
- 전역 `ValidationPipe`: DTO에 없는 값은 거절, 실패 시 `errors` 배열로 변환
- `packages/shared/CLAUDE.md`

**수용 기준**
- [x] 모든 에러 응답이 `application/problem+json`이고 `code`가 있다
- [x] 없는 경로는 404 `NOT_FOUND`를 반환한다
- [x] 검증 실패는 400 `VALIDATION_FAILED`이고, 중첩 필드도 `pointer`가 맞다 (`#/tags/0/name`)
- [x] 예상하지 못한 오류는 500 `INTERNAL_ERROR`이고, 응답에 내부 메시지와 스택이 없다. 로그에는 남는다

**테스트**
- 단위: 예외 종류별 변환 (도메인 예외, Nest `HttpException`, 일반 `Error`), 중첩 검증 오류 → `pointer`
- E2E: 테스트 전용 컨트롤러로 404, 400, 500 응답 확인 (실제 앱에는 넣지 않음)

**학습 포인트**: 요청 생명주기(미들웨어 → 가드 → 인터셉터 → 파이프 → 핸들러 → 필터), 예외를 한곳에서 처리하는 이유, RFC 9457
- **Node 기본기**: 동기 `throw`와 Promise rejection이 전파되는 경로의 차이, 처리하지 않은 rejection이 프로세스를 종료시키는 이유(`unhandledRejection`), 예외 필터가 잡지 못하는 에러(요청 밖에서 난 에러)

## 01-5 Prisma와 로컬 DB
**범위**
- Docker Compose: 개발 DB와 테스트 DB
- Prisma 7: `prisma-client` generator, `@prisma/adapter-pg`, `prisma.config.ts`
- 전역 `PrismaModule`: 앱 시작과 종료 때 연결 관리
- 실제 DB를 쓰는 E2E 기반, CI에 Postgres 서비스 추가
- 생성된 클라이언트 폴더를 `.gitignore`에 추가

**수용 기준**
- [x] `docker compose up -d` 후 api가 DB에 연결된다
- [x] 테스트는 테스트 DB만 쓴다. 개발 DB 주소로 실행하면 시작하기 전에 멈춘다
- [x] CI에서 DB E2E가 통과한다
- [x] 서버를 종료하면 DB 연결도 닫힌다

**DB 변경**: 없음 (모델 없이 연결만)

**테스트**
- E2E: `PrismaService`로 `SELECT 1`, 헬스체크(`/health`, `/health/ready`)

**주의 (Prisma 7 문서 확인)**
- `prisma` CLI를 버전 없이 설치하면 8.0 RC가 깔린다
- `.env`를 자동으로 읽지 않는다 → `prisma.config.ts`에서 직접 불러온다
- `migrate dev`가 `generate`를 자동으로 실행하지 않는다 → turbo 작업 순서에 `generate`를 넣는다

**Postgres 버전**: 17 (`decisions.md`). Railway에 배포할 때도 17로 지정한다

**학습 포인트**: 연결 풀과 드라이버 어댑터, Nest 생명주기 훅, 실제 DB로 테스트하는 이유
- **Node 기본기**: 스레드 하나로 DB 요청을 동시에 처리하는 원리(논블로킹 I/O, 이벤트 루프가 기다리는 동안 다른 요청 처리), 프로세스 종료 신호(`SIGTERM`, `SIGINT`)와 graceful shutdown

## 01-6 Next 뼈대
**범위**
- `apps/web`: Next 16, App Router, Tailwind v4
- 디자인 토큰: `docs/design/direction.md` 6번 값을 CSS 변수로
- 글꼴 직접 호스팅: Wanted Sans, JetBrains Mono, D2Coding (각 OFL 라이선스 파일 포함)
- next-themes: 시스템, 라이트, 다크 중 선택 (2026-12-24 변경, 처음에는 라이트와 다크 토글)
- `apps/web/CLAUDE.md`

**수용 기준**
- [x] 첫 방문은 OS 설정을 따르고, 토글로 바꾼 값은 새로고침해도 유지된다
- [x] 새로고침할 때 테마가 깜빡이지 않는다
- [x] 색은 토큰으로만 쓴다 (컴포넌트에 색상 코드를 직접 쓰지 않음)
- [x] 글꼴을 외부 서버에서 받지 않는다

**학습 포인트**: 서버 컴포넌트와 클라이언트 컴포넌트의 경계, hydration 불일치와 테마 깜빡임의 원인, Tailwind v4 `@theme`

## 01-7 공통 레이아웃
**범위**
- sticky 헤더: 로고, 메뉴, 테마 토글. 검색 버튼은 W5에 추가
- 푸터, 컨테이너(1280px, 좌우 패딩 32px)
- 모바일 헤더
- 404 페이지, 에러 페이지

**수용 기준**
- [ ] 360px부터 1440px까지 가로 스크롤이 생기지 않는다
- [ ] 키보드만으로 모든 메뉴와 토글을 쓸 수 있고 포커스가 보인다
- [ ] "본문 바로가기" 링크가 있다
- [ ] 현재 메뉴가 `aria-current`로 표시된다

**학습 포인트**: 중첩 레이아웃, 시맨틱 태그와 랜드마크, `error.tsx` / `not-found.tsx`

## 01-8 ERD 초안
**범위**
- `docs/architecture/erd.md`: Mermaid ERD와 테이블별 설명
- 대상: 사용자, refresh 토큰, 글, 태그, 시리즈, 댓글, 좋아요, 조회수, 프로젝트(포트폴리오 데이터 방식은 W7 결정)
- 테이블 생성은 하지 않는다. 각 기능 명세에서 확정하며 마이그레이션을 추가한다

**수용 기준**
- [ ] 관계마다 삭제 정책(함께 삭제 / 막기 / 비우기)과 이유가 적혀 있다
- [ ] 유니크 제약과 인덱스 후보가 어떤 조회를 위한 것인지 적혀 있다
- [ ] `decisions.md`의 결정과 어긋나지 않는다 (좋아요 유니크, 계층형 카테고리 없음 등)

**학습 포인트**: 정규화, N:M 관계, 인덱스 설계, 삭제 정책

---

# 리뷰 · 회고
`/review` 결과, 규칙(CLAUDE.md · lint · 테스트 · hook)으로 승격할 지적

**승격 완료**
- 검사 설정을 바꾸면 일부러 위반한 코드로 확인 → `CLAUDE.md` (`01-1`)
- 커밋 hook을 건너뛴 포맷 → CI의 `pnpm format:check` (`01-1`에서 제안, `01-2`에서 구현)
- PR 본문 형식을 PR 템플릿 하나로 → `/review`의 PR 생성 단계가 템플릿을 읽고 리뷰 결과만 추가 (`01-2`)
- 테스트의 `.only` / `.skip` 금지 → `@vitest/eslint-plugin`, 둘 다 에러 (`01-3`)
- api 작업 규칙(`.js` 확장자, `import type` 기준, `ConfigService`, `setupApp()`, 테스트 짝 맞추기) → `apps/api/CLAUDE.md` (`01-3`)
- `import type` 누락(3번 반복) → `apps/api/tsconfig.json`의 `verbatimModuleSyntax` (`01-3`). ESLint `consistent-type-imports`는 데코레이터 파일을 검사하지 않아 제외
- 외부 호출에는 제한 시간을 명시 → `apps/api/CLAUDE.md` (`01-5`)
- 컴포넌트에 색상 코드를 직접 쓰지 않기, import 방향 → `apps/web/eslint.config.js` (`01-6`)
- web 작업 규칙(브라우저로 확인할 것, 서버와 클라이언트 경계, 완성된 클래스 이름, 테스트 방식) → `apps/web/CLAUDE.md` (`01-6`)

**`01-2` 회고**
- 실험용 커밋을 push하고 바로 되돌리면 `cancel-in-progress`가 실패 실행을 취소한다. 결과를 본 뒤에 되돌린다
- 새 브랜치의 첫 push는 `-u`로 upstream을 연결해야 이후 `git push`가 동작한다

**`01-3` 회고**
- "확인 필요" 결과
  - `src` 밖의 TS 파일(`vitest.config.ts` 등)도 타입 기반 린트에서 에러 없음
  - Vitest는 tsconfig와 상관없이 데코레이터 메타데이터를 만들어 DI가 동작함 → 테스트 통과가 빌드 동작을 보장하지 않으므로 빌드는 `node dist/main.js`로 확인
  - E2E 설정 파일 이름 `vitest.e2e.config.ts` 그대로 씀
- 변이 확인이 처음엔 효과가 없던 사례: 다른 규칙이 같은 입력을 이미 막고 있으면 규칙을 지워도 테스트가 통과함 → 그 규칙에만 걸리는 케이스(`ftp://`)를 추가
- "없어야 한다" 테스트는 기능이 통째로 빠져도 통과함 (`setupApp()` 순서 실험) → "있어야 한다" 테스트와 짝
- Nest 12에 helmet과 같은 헤더를 내는 `app.useSecurityHeaders()`가 있음(실측 동일). 범용성 원칙으로 helmet 선택
- PR #3을 만든 뒤 커밋 2개(import 수정, 리뷰 문서)를 push하지 않은 채 squash 머지됨 → 최신 main에서 후속 브랜치를 만들어 cherry-pick. 머지 전에 `git status -sb`의 ahead 수, PR 커밋 목록 끝과 로컬 HEAD를 맞춰 본다

**`01-5` 회고**
- 제한 시간 하나로는 부족했다. 접속 제한(5초)은 새 연결에만 적용되고, 이미 맺은 연결에서 DB가 멈추면 `/health/ready`가 20초 넘게 응답하지 않았다(리뷰에서 실측)
- 로컬 검사는 `ci.yml`을 실행하지 않는다. 이미지 이름 오타(`postgrs`)는 초안과 비교해서 찾았다
- W2에서 정할 것: E2E 파일은 동시에 실행되므로 같은 테스트 DB를 쓰는 데이터 격리 방법, 운영에서 `migrate deploy`를 실행할 때 필요한 `prisma` · `dotenv`가 devDependencies에 있는 점, keep-alive 연결 때문에 종료가 약 3.6초 걸리는 점과 플랫폼의 종료 대기 시간

**`01-6` 회고**
- tsc와 ESLint를 통과하고 브라우저에서만 드러난 실수가 세 번 있었다: `page.tsx`에 넣은 글꼴 CSS, `<body>` 누락, 다른 이름으로 자동 완성된 `suppressHydrationWarning`. 화면 작업은 빌드와 브라우저 확인까지가 검사다
- 공용 테스트 규칙의 대상에 `*.spec.tsx`가 빠져 있어 `it.only`가 통과했다. 새 확장자를 쓰기 시작하면 검사 대상 패턴부터 확인한다
- Next 16은 개발 서버 결과를 `.next/dev`에 두는데 turbo의 build 캐시가 이것까지 담고 있었다(리뷰에서 실측)
- `01-7`에서 할 것: 404 페이지는 아직 Next 기본 화면이라 글꼴이 시스템 글꼴로 나온다
- 배포 전(W2)에 정할 것: web 응답에 보안 헤더(`X-Content-Type-Options`, `frame-ancestors` 등)가 없다. api는 helmet이 붙인다
