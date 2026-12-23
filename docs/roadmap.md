# 로드맵

> 확정: 2026-12-11 · 기간: 2026-12-14(월) ~ 2027-01-31(일), 7주.
> 방식: just-in-time. 세부 설계(인증, 캐시, aside, 포트폴리오 구조 등)는 각 기능을 시작하기 직전에 `docs/features/` 명세에서 결정한다.
> 일정은 애자일하게 조정한다. 바꿀 때는 `decisions.md`에 "변경" 행을 남긴다.

| 주차 | 기간 | 목표 | 핵심 학습 포인트 | 태그 |
|---|---|---|---|---|
| W0 | 12/11 ~ 12/13 | 하네스 0단계 (`/feature`, `/today`, `/review` 스킬, 기능 명세 템플릿, 소스 작성 차단 hook) | 하네스 엔지니어링 | – |
| W1 | 12/14 ~ 12/20 | **기반 세팅**: git 저장소, 모노레포(Turborepo + pnpm), 린트/포맷/husky, Docker Compose(PG dev/test), Nest + Prisma 뼈대, 전역 예외 필터(RFC 9457), env 검증, `pnpm check` + CI, Next 공통 레이아웃 + 디자인 토큰 + 테마 토글. 주 말에 **ERD** | 모노레포 구조, Nest 모듈/DI, 예외 필터 | v0.1.0 |
| W2 | 12/21 ~ 12/27 | **글 조회 + 첫 배포**: 글/태그/시리즈 API(DTO 검증, Swagger), 목록/상세 RSC, 마크다운 파이프라인(shiki, TOC 플러그인), ISR. Dockerfile(turbo prune) → Railway, Vercel에 **기본 주소로 배포** | RSC, ISR, unified, 멀티 스테이지 Docker | v0.2.0 |
| W3 | 12/28 ~ 1/3 | **인증**: GitHub OAuth, access/refresh 토큰 교체 + 재사용 감지, RolesGuard, fetch 래퍼(401 → 갱신 후 재요청), proxy.ts로 관리자 경로 보호. **1/1 도메인 구매 → 주 말에 연결**하고 배포 환경에서 쿠키 확인 | 토큰 교체, 가드, 쿠키 / CORS (면접 핵심) | v0.3.0 |
| W4 | 1/4 ~ 1/10 | **관리자**: `/write` 에디터(CodeMirror + 미리보기), R2 이미지 업로드(presigned PUT), `/admin` 글 관리, 발행/임시저장, `revalidateTag` | 캐시 무효화, presigned URL | v0.4.0 |
| W5 | 1/11 ~ 1/17 | **상호작용**: 댓글(cursor 무한 스크롤), 좋아요(로그인 사용자), 조회수, 검색(pg_trgm), TanStack Query | 낙관적 업데이트, raw SQL + GIN | v0.5.0 |
| W6 | 1/18 ~ 1/24 | **운영 · 품질**: SEO(Metadata API, sitemap, robots, RSS, OG 이미지, JSON-LD), 백업(pg_dump → R2) + 복구 훈련, 반응형 · 접근성 점검, 로깅 확인 | 운영 감각 | v0.6.0 |
| W7 | 1/25 ~ 1/31 | **마무리**: 포트폴리오, Contact, Playwright 시나리오 1~2개, 하네스 회고, 일정 버퍼 | 마무리 | v1.0.0 |

## Node 기본기 학습 지점

Nest가 가려주는 런타임 원리를 해당 기능을 만들 때 함께 익힌다. 각 명세의 "학습 포인트 · Node 기본기"에 구체적으로 적는다 (2026-12-15 추가).

| 주차 | 기능 | Node 기본기 |
|---|---|---|
| W1 | Nest 뼈대, 예외 필터, Prisma | ESM과 CommonJS, `process.env`, 이벤트 루프 기초, 에러 전파와 `unhandledRejection`, 논블로킹 I/O, 종료 신호 |
| W2 | Dockerfile, Railway 배포 | 컨테이너에서 PID 1과 신호 처리, graceful shutdown |
| W3 | 인증 (토큰, 해시) | CPU 작업이 이벤트 루프를 막는 이유, libuv 스레드 풀, `crypto` 모듈 |
| W6 | 백업 (pg_dump → R2) | `child_process`, 스트림 파이프라인과 backpressure |

## 운영 규칙

- 주차가 끝날 때 `v0.x.0` 태그를 붙인다. 진척은 이 문서와 명세 체크박스로 관리한다 (GitHub Issues, Milestone 미사용).
- 큰 기능 하나는 `/feature`로 명세 → 티켓 분할, 매일 `/today`로 티켓 진행 → `<type>/<티켓ID>-<설명>` 브랜치 → PR → `/review` → CI → squash merge (`docs/architecture/tech-stack.md` 5번).
- 목업 v2(글 목록, 홈, Portfolio, Contact)는 해당 화면을 개발하기 직전에 만들어서 피드백을 받는다.
- 주차의 날짜는 참고용이다. 앞 주차의 티켓을 모두 끝낸 뒤 다음 주차로 넘어가고, 1월 말 완료를 목표로 한다 (2026-12-22 변경).
- 주차 목표를 못 끝내면 다음 주로 넘기되, W3 인증과 W4 관리자의 순서는 바꾸지 않는다 (관리자 기능이 인증에 의존).
