# 파트별 기술 스택 (타협안: 범용성 + 학습)

> 상태: **전체 확정 (2026-12-11)**. 변경 이력은 `decisions.md` 참고.
> 버전은 초기 세팅할 때 공식 문서로 최신 안정 버전과 변경 사항을 다시 확인한다.

## 선택 기준

1. **범용성 우선**: 실무 Nest/Next 코드베이스에서 실제로 마주칠 표준 도구를 쓴다.
2. **핵심 흐름은 직접 구현**: 도구는 표준을 쓰되, 면접에서 설명해야 할 로직은 손으로 짠다
   (토큰 교체, 인가 가드, fetch 래퍼, 에러 처리).
3. **삽질할 가치가 낮은 건 맡긴다**: 접근성, 암호화, 테마 깜빡임, 코드 하이라이팅 엔진.
4. **테스트는 핵심 로직 위주로 MVP에 포함**: 커버리지 수치보다 "깨지면 안 되는 곳"을 지킨다.

범례: 🔧 = 직접 구현하는 학습 포인트 / 📦 = 라이브러리에 맡김

---

## 0. 공통 · 모노레포

| 항목 | 결정안 | 이유 |
|---|---|---|
| 모노레포 | **Turborepo + pnpm** | 이미 써봤고, Vercel과 궁합이 좋음 |
| 언어 | **TypeScript `strict`** | 공통 tsconfig는 `packages/config`에서 공유 |
| 린트 · 포맷 | **ESLint(flat config) + Prettier** | 실무 표준 🔧 공용 설정 패키지 구성 |
| Git hook | **husky + lint-staged** | 커밋 전에 바뀐 파일만 린트와 포맷 |
| Node | **26 LTS**, `.nvmrc`로 고정 | 현재 최신 LTS, Vercel 기본값 |

```
smnm-blog/
├─ apps/
│  ├─ web/          # Next (공개 페이지 + /write + /admin)
│  └─ api/          # Nest
├─ packages/
│  ├─ shared/       # API 요청/응답 타입, enum, 에러 코드 (tsc로 빌드)
│  └─ config/       # tsconfig, eslint, prettier 공용 설정
├─ docker-compose.yml   # 로컬 Postgres (개발용 + 테스트용)
└─ turbo.json
```
⚠️ Nest는 TS 소스로 된 workspace 패키지를 직접 읽지 못한다 → shared는 `dist`까지 빌드하고, turbo의 `dependsOn: ["^build"]`로 빌드 순서를 보장.

---

## 1. 프론트엔드 (apps/web)

| 항목 | 결정안 | 이유 |
|---|---|---|
| 렌더링 | **RSC + ISR + 온디맨드 재검증** | 글을 발행하면 Nest가 Next의 재검증 API를 호출 → `revalidateTag` |
| 폴더 구조 | **기능 단위 3층**: `app` → `features/<기능>` → `components/ui`, `lib`. 기능끼리는 직접 import하지 않음 | FSD는 이 규모에 과함. 세부 규칙은 `docs/decisions.md` 2026-12-24 |
| 스타일 | **Tailwind**. `styles` const 객체가 기본, 변형이 있는 부품은 **cva** | Emotion은 RSC와 호환되지 않음. 작성 방식의 이유는 `docs/decisions.md` 2026-12-24 |
| UI 컴포넌트 | 📦 **shadcn/ui를 기본으로** + 🔧 **블로그 전용 컴포넌트는 직접 제작** | Button, Dialog 같은 기본 부품은 shadcn. PostCard, TOC, CommentThread, Editor 같은 도메인 컴포넌트는 직접 |
| 다크모드 | 📦 **next-themes** | |
| 서버 상태 | 공개 페이지는 **RSC fetch** / 관리자 화면과 댓글은 **TanStack Query** | 실무 표준 조합 |
| 클라이언트 상태 | **보류** (필요해지면 Zustand) | |
| 폼 | **RHF + zod** | |
| API 클라이언트 | 🔧 **fetch 래퍼 직접 제작** | 에러 정규화, 401 응답 시 토큰 갱신 후 재요청, Next 캐시 옵션 연동 |
| 마크다운 | 📦 **unified + rehype-pretty-code(shiki)** + 🔧 **목차 추출 플러그인 하나만 직접 작성** | AST를 맛보는 정도로 |
| 에디터 | 📦 **`@uiw/react-codemirror`** + 🔧 **이미지 붙여넣기 → R2 업로드 확장만 직접** | CodeMirror를 처음부터 감싸지 않고 React 래퍼를 사용 |
| SEO | **Next 내장 기능** (Metadata API, sitemap, robots, RSS) | 동적 OG 이미지는 확장 단계에서 |
| 인증 가드 | **proxy(구 middleware)** + 서버 컴포넌트에서 한 번 더 검사 | Next 16부터 `middleware.ts` → `proxy.ts`(세팅할 때 재확인) |
| 테스트 | **Vitest**(유틸, 훅, fetch 래퍼) + **Playwright 핵심 시나리오 1~2개** | 컴포넌트 테스트는 최소한만 |

---

## 2. 백엔드 (apps/api)

| 항목 | 결정안 | 이유 |
|---|---|---|
| HTTP 어댑터 | **Express** | Nest 공식 문서와 생태계 기준 |
| ORM | **Prisma** ✅확정 | `PrismaService`를 전역 모듈로 제공 🔧 Nest provider 구성 |
| 계층 구조 | **Controller → Service → PrismaService** | 별도 Repository 계층은 두지 않음(Nest + Prisma 실무에서 흔한 형태). 검색처럼 raw SQL이 필요한 복잡한 쿼리만 별도 Query 클래스로 분리 |
| 검증 / DTO | **class-validator + class-transformer** | Nest의 정석 방식이고 Swagger 문서가 자동으로 나옴. 프론트는 zod. 응답 타입과 enum만 shared에서 공유 |
| OAuth | 📦 **`@nestjs/passport` + GitHub Strategy** | 실무 표준. 흐름은 초안 단계에서 그림으로 설명 |
| 토큰 | 🔧 **Access JWT(15분) + Refresh(갱신할 때마다 교체)**, httpOnly 쿠키, `Domain=.<root>` | Refresh 토큰을 해시해서 DB에 저장, 갱신할 때마다 교체, 로그아웃할 때 폐기는 **직접 구현** |
| 역할 인가 | 🔧 **`@Roles()` + `RolesGuard`** 직접 작성 | `ADMIN_GITHUB_ID`로 관리자 판별 |
| 에러 처리 | 🔧 **전역 Exception Filter** + 에러 응답은 RFC 9457 Problem Details + `code` 확장 | 에러 코드는 shared에서 프론트와 공유. 상세 규칙은 `docs/conventions/api.md` |
| 설정 | **`@nestjs/config`** + 환경변수 검증 | 환경변수가 빠지면 서버가 아예 뜨지 않게 |
| API 문서 | **`@nestjs/swagger`** | |
| 로깅 | **nestjs-pino** | |
| 보안 | **helmet, CORS, `@nestjs/throttler`** | |
| 이미지 | 🔧 **R2 presigned PUT** | `@aws-sdk/client-s3` |
| 조회수 | **DB만 사용** (같은 날 같은 방문자는 중복 제거) | Redis는 하지 않음 |
| 테스트 | **Vitest**(ESM): 핵심 Service 단위 테스트(auth, post) + **실제 DB로 API E2E**(Supertest) | 테스트 전용 DB 컨테이너 |

---

## 3. 데이터베이스

| 항목 | 결정안 |
|---|---|
| 엔진 | PostgreSQL ✅확정. 로컬과 Railway의 메이저 버전을 맞춤 |
| 로컬 | **Docker Compose** (개발 DB + 테스트 DB) |
| 스키마 | **ERD를 먼저 리뷰한 다음** `schema.prisma` 작성 |
| 마이그레이션 | **Prisma Migrate**. 생성된 SQL을 읽고 커밋. 운영은 Railway 배포 직전 단계에서 `migrate deploy` |
| 검색 | **`pg_trgm` + GIN 인덱스** (마이그레이션에 SQL 직접 작성, 쿼리는 `$queryRaw`) |
| 백업 | pg_dump → R2 (확장 단계) |

---

## 4. 인프라 · DevOps

| 항목 | 결정안 |
|---|---|
| 배포 | Vercel(web) / Railway(api + DB) / Cloudflare(DNS, R2) ✅확정 |
| 백엔드 빌드 | 🔧 **Dockerfile** (`turbo prune` + 멀티스테이지) |
| 이미지 서빙 | R2 + 커스텀 도메인 `img.<root>` |
| CI | **GitHub Actions**: lint → typecheck → test → build (E2E는 Postgres 서비스 컨테이너로) |
| 브랜치 전략 | 아래 5번 참고 |

---

## 5. Git 브랜치 전략

**GitHub Flow + 명세·티켓 기반 작업**을 쓴다. GitHub Issues는 쓰지 않는다 (2026-12-11 변경).

```
main ─────●──────────●──────────●─────▶   항상 배포 가능한 상태 (Vercel/Railway 운영에 자동 배포)
           \        /  \        /
            feat/03-1-github-oauth  feat/02-2-post-crud
            (PR + CI 통과 → squash merge)
```

| 항목 | 규칙 |
|---|---|
| 기본 브랜치 | `main` 하나. 직접 push 금지(브랜치 보호 규칙 + CI 통과 필수) |
| 티켓 ID | `<명세번호>-<티켓번호>`. 예: 명세 `03-auth.md`의 2번째 티켓 → `03-2` |
| 작업 브랜치 | `<type>/<티켓ID>-<짧은-설명>`. 예: `feat/03-2-token-rotation`. type은 `feat` `fix` `refactor` `test` `chore` `docs`. 명세에 없는 작은 수정은 `fix/<짧은-설명>` |
| 작업 관리 | 큰 기능 = 명세 하나(`docs/features/`), 명세를 티켓으로 분할. 주차별 진척은 `docs/roadmap.md`와 명세 체크박스로 관리 (Issues, Milestone 미사용) |
| PR | **티켓 하나에 PR 하나** (기능 단위, 하루 안팎 분량). 제목 끝에 `[03-2]`. PR 안에서는 잘게 커밋. PR 템플릿(작업 내용 / 학습 포인트 / 테스트 / 스크린샷). 최종 평가를 PR 단위로 진행 |
| 머지 | **Squash merge**. 커밋 메시지는 Conventional Commits 형식 |
| 커밋과 PR 제목 | 무엇을 했는지 드러나는 말로 끝낸다: 구축, 설계, 구현, 적용, 추가, 수정, 배포, 완료, 실측, 기록 등. 대상 이름만 적고 끝내지 않는다. 가운뎃점(U+00B7)은 쓰지 않고 쉼표나 "와/과"로 잇는다. 예: `Next 16 뼈대` (X) → `Next 16 뼈대 구축` (O) |
| 미리보기 | Vercel이 PR마다 미리보기 URL을 자동 생성 |
| 릴리스 | 주차가 끝날 때 `v0.1.0`, `v0.2.0`... 태그 → 진행 상황 회고 |

**다른 전략을 고르지 않은 이유**
- **Git Flow**(develop, release, hotfix 브랜치): 혼자 하는 프로젝트이고 지속적으로 배포하는 환경에서는 과합니다.
- **Trunk-based**(main에 바로 커밋): PR 단위 리뷰와 학습 기록이 남지 않습니다.
- **스테이징 브랜치**: Vercel 미리보기 배포로 대신합니다. 백엔드 스테이징은 필요해지면 Railway 환경(environment)을 추가합니다.

---

## 확장 단계로 미루는 것 (7주 차 이후)

시리즈, 동적 OG 이미지, 대시보드 통계, DB 백업 자동화, Sentry, Redis, 컴포넌트 테스트 확대
