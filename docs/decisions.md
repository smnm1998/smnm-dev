# 기술 결정 기록

> 결정은 중간 검토를 통해 애자일하게 바꿀 수 있다. 바꿀 때는 기존 행을 지우지 않고, 새 행에 "변경: ..."과 이유를 추가해서 이력을 남긴다.

| 날짜 | 항목 | 결정 | 이유 |
|---|---|---|---|
| 2026-12-10 | 기간 | 6~7주 (기존 3~4주) | 손으로 치며 학습하는 방식 + 기본 블로그 기능 전부 + 관리자 기능까지 넣으려면 3~4주로는 부족 |
| 2026-12-10 | DB 엔진 | PostgreSQL (기존 MariaDB) | 한국어 부분 검색에 pg_trgm + GIN 인덱스 사용 가능, Prisma 지원이 가장 좋음, 무료/저가 관리형 선택지가 많음. 배포 방식은 미정 |
| 2026-12-10 | 도메인/DNS | Cloudflare Registrar + Cloudflare DNS | 원가 판매, WHOIS 보호 무료, R2와 같은 계정. 레코드는 DNS only로 시작 |
| 2026-12-10 | 백엔드 + DB 배포 | Railway (Nest + PostgreSQL을 같은 프로젝트에, 사설 네트워크로 연결) | 이미 Hobby 플랜 사용 중. 항상 켜진 DB, 외부 미노출 등 실무 패턴 경험. 백업은 pg_dump → R2로 직접 구현 예정 |
| 2026-12-10 | 프론트 배포 | Vercel | Next.js 공식 플랫폼, 기존 경험 있음 |
| 2026-12-10 | ORM | Prisma | 범용성 기준. Nest 실무에서 흔하고 타입 안정성과 마이그레이션 DX가 좋음. 복잡한 쿼리(검색 등)는 raw SQL로 보완 |
| 2026-12-11 | 기술 스택 전체 | `docs/architecture/tech-stack.md`의 타협안(범용성 + 학습)으로 확정 (0~4번 섹션) | 도구는 실무 표준을 쓰고, 핵심 로직(토큰 교체, 가드, fetch 래퍼, 에러 처리 등)은 직접 구현 |
| 2026-12-11 | 브랜치 전략 | GitHub Flow: `main` 하나 + 일회성 `<type>/<이슈번호>-<설명>` 브랜치 → PR → CI 통과 → squash merge → 브랜치 삭제 | 혼자 하는 프로젝트 + 지속 배포 환경. PR 단위로 학습과 리뷰 기록을 남김. hotfix도 같은 경로로 |
| 2026-12-11 | 인증 주체 | 관리자와 댓글 작성자 모두 GitHub OAuth. `ADMIN_GITHUB_ID`와 일치하면 ADMIN 역할 | 인증 시스템 하나로 통일, 비밀번호 저장 없음. GitHub 2FA 필수 |
| 2026-12-11 | 관리자 페이지 | C안: `/write`(velog식 글쓰기) + `/admin`(관리 기능). 별도 앱 없이 `apps/web` 안의 라우트 그룹으로 | 1인 블로그에 별도 앱은 과함. 관리 기능은 백엔드 학습 포인트가 많음 |
| 2026-12-11 | 콘텐츠 분류 / URL | 태그 + 시리즈 (계층형 카테고리 없음) / `/posts/<영문-slug>` | 기술 글은 여러 주제에 걸침. 영문 slug는 SEO와 공유에 유리 |
| 2026-12-11 | Next ↔ Nest 통신 | 브라우저가 `api.<root>`의 Nest를 직접 호출(CORS 허용 목록 + httpOnly 쿠키). 읽기는 Next 서버 컴포넌트가 서버에서 Nest를 호출. 별도 BFF 없음 | 서버 컴포넌트가 읽기 경로의 BFF 역할을 이미 함. BFF를 두면 장애 지점만 늘어남. 안정성은 ISR stale 서빙, 타임아웃/재시도, 헬스체크로 확보 |
| 2026-12-11 | 백엔드 배포 재검토 | **Railway 유지** (Cloudflare Workers/Containers, Cloud Run + Neon, Oracle 무료 VM 검토 후) | 이 프로젝트의 목표(앱 개발 학습)에는 운영 부담이 가장 적은 Railway가 맞음. Cloudflare에는 관리형 Postgres가 없음. 비용이 부담되면 Cloud Run + Neon으로 옮기는 안을 대비책으로 둠(Dockerfile + 환경변수 기반이라 이전 비용이 낮음) |
| 2026-12-11 | 디자인 방향 | 미니멀, 라이트/다크 필수, sticky 헤더, 기본 블로그 요소 전부 포함 | `docs/design/direction.md` 0번 참고. 색 조합부터 확정 |
| 2026-12-11 | 색 팔레트 | **Mono Ink** (무채색만, 포인트도 검정/흰색). 토큰 값은 `docs/design/direction.md` 6번 | 미니멀 방향에 가장 충실하고 유행을 타지 않음 |
| 2026-12-11 | 본문 글꼴 | **Wanted Sans** (Variable, SIL OFL 1.1) | 목업 비교 후 선택. 직접 호스팅할 때 OFL.txt를 함께 둔다 |
| 2026-12-11 | 글 상세 레이아웃 (목업 v1.1) | 헤더: 검색, Blog, Portfolio, Contact, 테마 토글 / 코드 블록 컬러 테마 적용 / 코드 외 글꼴 통일 / 스크롤 시 간이 목차 / 좋아요 기능 추가 | 사용자 목업 피드백. 상세는 `docs/design/direction.md` 0번 |
| 2026-12-11 | 디자인 진행 방식 | 목업 → 피드백 → 수정 반복, 얼추 맞으면 구현과 병행 | 직접 보고 고르는 게 빠름 |
| 2026-12-11 | 포트폴리오 | 블로그가 메인, 포트폴리오는 같은 사이트의 부가 섹션 | 구조(라우트, 데이터 관리 방식)는 검토 중 |
| 2026-12-11 | 하네스 엔지니어링 | 보류 | 스택, 방법론, 아키텍처를 먼저 확정한 뒤 진행 (`docs/architecture/harness.md`) |
| 2026-12-10 | 댓글 | GitHub OAuth 로그인한 사용자만 작성 | 스팸 방지, 별도 비밀번호 관리 불필요, OAuth 흐름 직접 구현 학습 |
| 2026-12-10 | 도메인 구성 | `<root>` → Vercel, `api.<root>` → Railway | 같은 사이트(same-site)로 묶어서 인증 쿠키를 `Domain=.<root>`로 공유 |
| 2026-12-11 | 코드 블록 테마 | GitHub (라이트 / 다크), shiki 내장 테마 | 개발자에게 익숙하고 Mono Ink 흑백 톤과 어울림. 목업 색은 대비 4.5:1로 보정한 값이라 적용할 때 다시 확인 |
| 2026-12-11 | 코드 글꼴 | JetBrains Mono + D2Coding (한글 대체) | 영문 코드 가독성 + 한글 주석 지원. 둘 다 OFL 1.1 |
| 2026-12-11 | 좋아요 | GitHub 로그인 사용자만, (userId, postId) 유니크 | 정확한 중복 방지, 단순한 ERD. 댓글과 같은 인증 흐름 재사용. 참여율이 낮아지는 건 감수 |
| 2026-12-11 | 개발 착수 방식 | Just-in-time 병행: 로드맵 큰 틀 + API 공통 규칙만 먼저 정하고, 세부 설계(인증, 캐시, aside, 포트폴리오)는 각 기능 직전에 결정 | 6~7주 일정에서 설계만 하다 늦어지는 것을 막고, 직접 써 보며 결정을 고칠 수 있음 |
| 2026-12-11 | 글쓰기 방식 (재확인) | 관리자 C안(`/write` + `/admin`, DB 저장) 유지. 에디터는 CodeMirror(Markdown) + 미리보기까지만 | 파일(MDX) 방식이 개인 블로그에서는 더 흔하지만, 그러면 인증·가드·업로드·캐시 무효화 등 Nest 학습 대상이 사라짐. WYSIWYG는 시간 낭비가 커서 제외 |
| 2026-12-11 | API 공통 규칙 | 표준이나 관례가 있으면 따름. 상세는 `docs/conventions/api.md` | 사용자 원칙 "정석적인 규칙이 있으면 그것을 따른다" |
| 2026-12-11 | 성공 응답 형식 | 겉봉투 없이 리소스를 그대로 반환. 목록만 `{ items, ... }` | REST 관례(GitHub, Stripe 등). 성공 여부는 HTTP 상태 코드가 담당 |
| 2026-12-11 | 변경: 에러 응답 형식 | `{ code, message }` → RFC 9457 Problem Details + 확장 필드 `code`, `errors` | 사용자 초안 승인 후, "정석 규칙을 따른다"는 원칙에 맞춰 IETF 표준으로 맞춤. 프론트 분기는 여전히 `code` 하나만 봄 |
| 2026-12-11 | 페이지네이션 | 글 목록, 검색, 관리자 목록은 offset(`page`, `limit`), 댓글만 cursor(무한 스크롤) | 페이지 번호 UI와 크롤링 가능한 URL. 무한 스크롤은 댓글에만 |
| 2026-12-11 | 프론트 배포 (재검토) | Vercel 유지. Cloudflare Workers(OpenNext / vinext)는 나중 선택지 | 우리 설계의 핵심인 revalidateTag 캐시와 proxy.ts가 OpenNext에서 아직 불안정함. Worker 크기 제한(무료 3MiB)에 shiki가 걸릴 위험. vinext는 Next를 다시 구현한 베타 버전이라 학습 목적과 맞지 않음. v1.0 이후 다시 검토 |
| 2026-12-11 | 도메인 구매 시점 | 2027-01-01 | W2 첫 배포는 플랫폼 기본 주소로 충분. 배포된 상태의 인증(쿠키 `Domain=.<root>`)에만 진짜 도메인이 필요하므로 W3 끝에 연결 |
| 2026-12-11 | 로드맵 | 2026-12-14 ~ 2027-01-31, W1~W7 (+ W0 하네스). 상세는 `roadmap.md` | just-in-time 방식. 배포를 W2로 앞당겨 쿠키, CORS, Docker 문제를 한꺼번에 몰아서 겪지 않게 함 |
| 2026-12-11 | 첫 배포 시점 | W2, 플랫폼 기본 주소로 배포 → W3 끝에 도메인 연결 | 마지막 주에 몰아서 배포하는 위험 제거. 공개 페이지는 쿠키가 필요 없어 기본 주소로 충분 |
| 2026-12-11 | 문서 구조 | `docs/` 루트에는 진입점(memo, roadmap, decisions, ques-log)만 두고, `architecture/`, `conventions/`, `design/`, `features/`로 나눔 | 처음부터 깔끔하게 시작. 문서가 늘어난 뒤에 옮기면 경로 참조 수정 비용이 커짐 |
| 2026-12-11 | 앱별 에이전트 규칙 위치 | 폴더별 `CLAUDE.md` (`apps/api`, `apps/web`, `packages/shared`) | 가장 널리 쓰이는 방식, 코드 옆에 있어 사람도 바로 확인 가능. `.claude/rules/`는 채택하지 않음 |
| 2026-12-11 | hook 구현 방식 | `.claude/hooks/*.sh` 스크립트로 분리하고 `settings.json`에서는 경로만 등록 | 단독 실행으로 테스트 가능, 주석 가능, JSON 이스케이프 지옥 회피 |
| 2026-12-11 | 기능 명세 · 작업 단위 | 큰 기능 하나 = 명세 하나(`docs/features/NN-<이름>.md`, 만든 순서로 번호). 명세를 티켓으로 나누고 **티켓 하나 = 이슈 = 브랜치 = PR**. PR 안에서는 잘게 커밋, squash merge | 작은 PR(1~2일), 짧은 브랜치 수명(GitHub Flow), 리뷰 → 규칙 승격 루프를 자주 돌림. 세부 커밋은 PR에 남고 main은 티켓당 1커밋 |
| 2026-12-11 | 변경: 작업 관리 도구 | GitHub Issues · Milestone 미사용. 명세(`docs/features/`)의 티켓 체크리스트와 `roadmap.md`로 관리 | 개인 프로젝트라 이슈를 따로 쓸 이유가 약하고, 명세와 내용이 겹침 |
| 2026-12-11 | 변경: 브랜치 이름 | `<type>/<이슈번호>-<설명>` → `<type>/<티켓ID>-<설명>` (티켓 ID = `<명세번호>-<티켓번호>`, 예: `feat/03-2-token-rotation`). PR 제목 끝에 `[03-2]` | 이슈 없이도 커밋 · PR · 명세가 ID 하나로 연결됨 |
| 2026-12-11 | 워크플로 스킬 구성 | `/feature`(기능마다 설계 → 명세 → 티켓 분할) + `/today`(매일 오늘 할 티켓 · 할 일 출력 → 브랜치 → 초안) + `/review` + `/decide`. 모두 사용자만 호출(`disable-model-invocation: true`) | 설계와 실행은 주기와 성격이 달라 분리. `/today`만 두면 설계 결정 자리가 사라짐. `/ticket` 대신 사용자 제안 이름 `/today` 채택 |
| 2026-12-11 | `/review` 스킬 | PR 전 실행: `pnpm check` → 수용 기준 대조 → 심각도별 코드 리뷰 → 면접식 복습 질문 → 규칙 승격(승인 시 Claude가 반영) → 사용자 승인 후 Claude가 push + `gh pr create`. 머지는 사용자 | 리뷰와 학습 확인을 PR마다 반복. 설정 파일은 직접 쓰기 예외라 승격 반영을 Claude가 맡음 |
| 2026-12-11 | 설정 파일 설명 원칙 | Claude가 설정 파일을 쓰거나 고칠 때는 파일의 역할, 옵션별 의미, 파생 이론, 안 하면 생기는 문제를 함께 설명 (CLAUDE.md 협업 방식에 추가) | 사용자 요청. 직접 타이핑하지 않는 파일도 무엇을 하는지는 알아야 함 |
| 2026-12-11 | ques-log 형식 | 줄마다 티켓 ID 추가 (`- 날짜 | 티켓ID | 주제 | 질문 → 답`) | `/review`에서 티켓별로 질문을 모아 복습하기 위함 |
| 2026-12-11 | 변경: `/decide` 스킬 제외 | 만들지 않음 | 결정 기록을 `/feature`(설계 결정), `/review`(규칙 승격), `/memo`(빠진 결정)가 이미 나눠 맡음. 필요해지면 추가 |
| 2026-12-11 | 변경: 세션 메모 구조 | `docs/memo.md`(덮어쓰기) → `.claude/memo/index.md`(nav, 현재 상태만 덮어씀) + `.claude/memo/YYYY-MM-DD-HHmm-<키워드>.md`(스냅샷, 누적, 수정 안 함). 사용자 작업 방식 메모는 Claude 자동 메모리로 이동 | 사용자 제안. 덮어쓰기 방식은 compact 전 논의 맥락이 사라짐. 세션 인계는 Claude 작업용이라 `.claude/` 아래가 깔끔. 사용자 정보는 저장소에 커밋하지 않음 |
| 2026-12-11 | 소스 작성 차단 hook | `block-src-write.sh` (PreToolUse). `apps/`, `packages/`는 허용 목록 방식(앱 루트 설정 파일, `packages/config/`만 통과). 예외는 사용자가 터미널에서 만드는 허가 파일 `.claude/hooks/.allow-src`. 판단 불가 시 차단(fail-closed) | 직접 타이핑 원칙을 기계적으로 강제. 허용 목록이라 새 폴더도 자동 보호. exit 0/2 외 코드는 통과되므로 fail-closed 필수. ask 방식은 거절 이유가 Claude에게 전달되지 않아 제외 |
| 2026-12-11 | 비밀값 파일 보호 | 2겹: `settings.json` deny(이름 나열) + `protect-env.sh` hook(계열 전체, example 템플릿만 허용, Bash 명령 문자열 검사). 남는 빈틈(폴더 전체 grep)은 CLAUDE.md 규칙으로 보완 | 공식 문서 확인 결과, deny는 allow보다 먼저 평가되어 와일드카드 deny가 example까지 막음. 예외 표기 문법은 원문 미확인이라 이름 나열 + hook으로 대체 |
| 2026-12-11 | 사실 기반 원칙 | CLAUDE.md에 추가: API · 버전은 문서와 설치된 코드로 확인, 읽은 파일만 근거, 테스트 결과는 실행 출력으로만 보고, 구현을 베낀 기대값 · mock 남발 · 테스트를 통과용으로 고치기 금지 | 사용자 요청. 판단이 필요한 규칙이라 hook이 아닌 CLAUDE.md. `.only` / `.skip` 금지는 W1에 ESLint로 승격 |
| 2026-12-11 | hook 검증 방식 | `.claude/hooks/test-hooks.sh`: 임시 폴더를 프로젝트로 삼아 가짜 입력 34케이스의 exit code를 대조. 추가로 실제 세션에서 차단 동작 확인 | 사실 기반 테스트. 진짜 허가 파일을 건드리지 않음 |
| 2026-12-11 | 전역 비밀값 deny 유지 | 사용자 전역 설정의 `Read(**/.env*)`를 그대로 둔다. `.env.example`은 사용자가 직접 작성하고, Claude는 필요한 변수 이름을 응답으로 제시한다 | 전역 와일드카드가 가장 넓게 막음(다른 프로젝트의 `.env.staging` 같은 변형까지). example을 Claude가 못 읽는 불편보다 안전이 우선 |
| 2026-12-11 | 에러 형식 확정 | RFC 9457 Problem Details 사용자 확인 완료 (`docs/conventions/api.md`) | Claude가 정석 규칙 원칙으로 먼저 적용했던 것을 사용자가 확정 |
| 2026-12-11 | 모바일 목차 | 1180px 미만에서는 본문 위 접이식 목차(`<details>`) | JS 없이 동작, 키보드 · 스크린리더 기본 지원, 구현 비용 최소. 스크롤 후 접근성은 떨어지지만 상단 이동으로 보완 가능 |
| 2026-12-11 | 글 목록 aside | 넓은 화면에서만 왼쪽 aside(태그 · 카테고리), 좁은 화면에서는 태그 칩 | 글 상세의 목차 레이아웃과 짝이 맞음. 티스토리식 사이드바는 Mono Ink 미니멀 톤과 충돌 |
| 2026-12-12 | 저장소 시작 순서 | git 초기화 → 첫 커밋(문서 + 하네스) → GitHub 연결 → 기반 세팅(티켓별 PR) | 세팅을 한 커밋에 섞지 않고, W1부터 티켓 = 브랜치 = PR 흐름을 쓰기 위해 |
| 2026-12-12 | `.claude/` 커밋 범위 | `settings.json`, `hooks/`, `skills/`는 커밋. `settings.local.json`, 허가 파일, `memo/`는 제외 | 프로젝트 규칙은 공유하고 개인 파일은 제외. 메모는 계속 덮어써서 기능 PR에 섞임. 대신 메모는 백업되지 않음 |
| 2026-12-12 | 01 명세 형태 | 문서 하나에 큰 틀(목표, 결정, 티켓 목록)을 두고 그 아래 티켓별 상세(범위, 수용 기준, 테스트, 학습 포인트)를 적음 | 사용자 의견. 전체 흐름을 먼저 보고 티켓마다 필요한 부분만 읽을 수 있음 |
| 2026-12-12 | Node 버전 | 26 LTS | 현재 최신 LTS이고 Vercel 기본값. 22는 2027-04-30 지원 종료 |
| 2026-12-12 | TypeScript · ESLint · Prisma 버전 | TypeScript 6.0.x, ESLint 10, Prisma 7.10.x로 고정 | TypeScript 7은 typescript-eslint 지원 범위(6.1 미만) 밖. ESLint 9는 지원 종료. `prisma` CLI의 `latest`는 8.0 RC라 client(7.10.1)와 어긋남 |
| 2026-12-12 | 변경: 백엔드 모듈 방식 · 테스트 도구 | Jest → ESM + Vitest | Nest 12 CLI의 기본값. web과 테스트 도구 통일. Nest 12 패키지가 ESM 전용이라 Jest에는 Node 24.9 이상이 필요함. 단점: 기존 회사 코드에는 CommonJS + Jest가 더 많음 |
| 2026-12-12 | 변경: `packages/shared` 빌드 도구 | tsup → `tsc` | Turborepo 공식 권장. 타입과 상수뿐이라 번들러가 필요 없음 |
| 2026-12-12 | 저장소 공개 범위 | public | 무료 플랜에서는 public 저장소만 `main` 보호 규칙을 쓸 수 있음. 개발 과정도 포트폴리오로 활용 |
| 2026-12-12 | ERD 시점 | W1 마지막에 전체 초안, 테이블은 기능별로 추가 | 관계를 미리 보면서도 안 쓰는 테이블이 생기지 않음 |
| 2026-12-13 | 코드 포맷 | Prettier 기본값(들여쓰기 2칸), 설정은 루트 `.prettierrc` 하나 | 사용자 선택. JS/TS에서 가장 흔함. 저장소 전체가 같은 모양이라 공용 패키지로 나눌 필요 없음 |
| 2026-12-13 | 변경: 복습 방식 | `/review`에서 묻고 기다리기 → 질문과 모범 답안을 `docs/ques-log.md`에 기록하고, 다음 날 `/today`가 답 없이 질문만 다시 물음. 틀리거나 건너뛰면 한 번 더 | 사용자 제안. 하루 뒤에 떠올리는 편이 오래 남고, 복습 때문에 PR이 멈추지 않음 |
| 2026-12-14 | 규칙 승격 (`01-1` 리뷰) | 검사 설정을 바꾸면 일부러 위반한 코드로 확인(`CLAUDE.md`), CI에서 포맷 검사 실행(`01-2`) | ESLint 패턴 오타로 `.tsx`가 검사에서 빠졌는데도 에러가 없었음. 커밋 hook은 건너뛸 수 있어 포맷도 CI에서 한 번 더 확인 |
| 2026-12-15 | 규칙 승격 (`01-2` 리뷰) | PR 본문 형식은 `.github/pull_request_template.md` 하나로 관리. `/review`는 템플릿을 읽고 리뷰 결과만 추가 | 템플릿과 스킬이 형식을 따로 가지면 한쪽만 고쳐서 어긋남. 사람이 만드는 PR과 Claude가 만드는 PR이 같은 모양이 됨 |
| 2026-12-15 | CI 실행 시점 | PR + main push | 캐시는 현재 브랜치와 기본 브랜치에서 만든 것만 읽을 수 있어서, main에서도 돌아야 새 PR이 캐시를 재사용함. 머지된 결과도 main에서 한 번 더 확인 |
| 2026-12-15 | GitHub 저장소 설정 | squash만 허용, squash 커밋 제목 = PR 제목, 머지 후 브랜치 자동 삭제. Ruleset `main 보호`: 삭제 · force push 금지, PR 필수(승인 0, squash), 필수 검사 `check`, 최신화 요구 안 함, 예외 없음 | PR #1의 main 커밋 제목에서 티켓 ID가 빠졌던 문제 해결. 혼자 순서대로 머지하므로 최신화 요구는 얻는 것보다 번거로움이 큼. 본인 PR은 본인이 승인할 수 없어 승인 수 0 |
| 2026-12-15 | PR 본문의 Claude Code 표시 | 유지 | 사용자 선택(Claude 추천). PR 본문은 Claude가 쓴 것이 사실이고, 직접 타이핑 + hook으로 소스 작성 차단 + 리뷰 · 복습 루프라는 AI 협업 방식 자체가 보여줄 거리. 커밋은 사용자가 직접 하므로 표시가 붙지 않음 |
| 2026-12-15 | 변경: 설정 파일 작성 방식 | 사용자가 직접 타이핑 → 설정 파일(tsconfig, ESLint, CLI 설정 등)은 Claude가 작성하고 옵션별 한 줄 + 핵심 개념 1~2개로 설명. 소스 코드는 계속 사용자가 타이핑. 대신 일부러 깨뜨려 보는 확인은 함께 함 | 사용자 선택(Claude 추천). 실무에서도 설정은 생성기나 복사로 만들고, 실력 차이는 원리와 디버깅 위치를 아는 데서 남. 설정 오타는 에러 없이 무시되는 경우가 많아 타이핑 대비 학습 효과가 작음. 기본기는 소스 코드에서 쌓음 |
| 2026-12-15 | 변경: 설정 파일 작성 방식 (되돌림) | Claude 작성 → 다시 **설정 포함 모든 코드를 사용자가 타이핑**. 응답은 "코드 → 코드 주요 설명 → 기본기 설명" 순서. Claude는 설치 명령과 확인(일부러 깨뜨려 보기 포함)을 맡음 | 사용자 결정. 따라 치면서 각 부분이 무엇인지 이해하고 기본기와 실력을 쌓는 것이 이 프로젝트의 취지. 같은 날 앞 행의 결정을 대체함 |
| 2026-12-15 | `pnpm check`에 E2E 포함 | 루트 `check` = `turbo run lint typecheck test test:e2e`, turbo에 `test:e2e` 작업(`dependsOn: ["^build"]`). 단위(`vitest.config.ts`, `*.spec.ts`)와 E2E(`vitest.e2e.config.ts`, `test/*.e2e-spec.ts`)는 설정 파일을 나눔 | 수용 기준(`/health` 200 등)을 CI가 지켜야 함. 로컬과 CI가 같은 명령을 씀(`01-2` 원칙). DB가 필요한 E2E(`01-5`)에서 캐시 · 실행 환경을 다시 검토 |
| 2026-12-15 | 학습 포인트에 Node 기본기 추가 | 명세 템플릿과 `01-3`~`01-5` 학습 포인트에 "Node 기본기" 항목, 로드맵에 주차별 학습 지점 표. 설명은 같은 세션에서 "코드 로직 설명 → 기본기 섹션" 순서로 하고, 현재 코드와 거리가 먼 심화(V8 내부 등)만 별도 세션 | 사용자 요청. Nest만 알면 런타임 문제(이벤트 루프 블로킹, 신호 처리)를 설명하지 못함. 방금 쓴 코드와 실제 실행 결과에 붙여 설명해야 오래 남고 사실 확인이 됨. 별도 세션은 코드 맥락을 다시 설명해야 함 |
| 2026-12-16 | `01-3` 환경변수 검증 도구 | zod 4 (`@nestjs/config` 12의 `validationSchema`에 Standard Schema로 전달). 변수: `NODE_ENV`(기본 development), `PORT`(기본 4000), `CORS_ORIGINS`(필수, 쉼표 목록, http(s) 출처만) | 사용자 선택(Claude 추천). `ConfigModule`이 Standard Schema를 직접 받아 어댑터가 필요 없음. 스키마에서 타입(`z.infer`)이 나오고, 문자열 → 숫자 · 배열 변환을 검증과 한곳에서 함. class-validator는 DTO 검증(`01-4`)에 쓰지만 환경변수에는 클래스 정의와 변환 설정이 더 필요함. `CORS_ORIGINS`를 지금 넣은 이유: `01-3`에서 실제로 필수인 유일한 값이라 "필수 값 누락" 수용 기준을 실제 변수로 검증할 수 있음 |
| 2026-12-16 | vite 버전 | 8.4.3 유지, `pnpm-workspace.yaml`의 `minimumReleaseAgeExclude` 예외 삭제 | 사용자 선택(Claude 추천). 설치 다음 날 게시 1일이 지나 예외 없이 정책을 통과함(`--frozen-lockfile` 확인). 내리면 잠금 파일만 한 번 더 바뀜. 필요 없어진 예외는 바로 지워 보호 장치에 구멍을 남기지 않음 |
| 2026-12-16 | E2E 환경변수 | `vitest.e2e.config.ts`의 `test.env`로 테스트 값을 줌 (`CORS_ORIGINS`) | 로컬 설정 파일에 기대면 내 PC에서만 통과하고 CI에서 실패함. `process.env`가 파일 값보다 우선하므로 로컬 파일이 있어도 테스트 값이 쓰임. `NODE_ENV=test`는 Vitest가 자동으로 넣음(확인함) |
| 2026-12-17 | `01-3` 로깅 기본값 | nestjs-pino. 요청 ID는 서버가 `randomUUID`로 만들고 `X-Request-Id` 응답 헤더로 돌려줌. 레벨: development debug / test silent / production info. `/health`는 기록 안 함. `authorization` · `cookie` · `set-cookie` 가림. pretty는 개발 환경에서만 transport(워커 스레드) | Claude 제안, 사용자가 이의 없이 타이핑. 들어온 ID 헤더를 그대로 믿으면 로그 오염 가능 → 필요해지면(W2 이후) 형식 검증 후 수용. 헬스체크는 주기 호출이라 로그를 덮음. `set-cookie`는 W3 refresh 토큰 대비. 설정은 함수로 빼서 앱과 테스트가 같은 설정을 씀 |
| 2026-12-18 | `01-3` 보안 헤더 · CORS | helmet 9.0.0(기본값). CORS는 `CORS_ORIGINS` 정확히 일치 목록, `credentials: true`, `exposedHeaders: X-Request-Id`, `maxAge: 600`. 두 설정은 `setupApp()` 한곳에서 하고 `main.ts`와 E2E가 같이 씀 | 사용자 선택(Claude 추천). Nest 12에 내장 `app.useSecurityHeaders()`가 있고 실측 결과 helmet과 응답 헤더 13개가 같았지만, helmet은 Express/Node 어디서나 쓰는 표준이라 지식이 옮겨 가고 자료가 많음(범용성 원칙). 내장 기능은 12.0.3 ~ 12.3.2 사이에 추가되어 2개월 정도 됨. `credentials`는 W3 httpOnly 쿠키 인증(12-11 결정) 대비. E2E가 `main.ts`를 거치지 않으므로 설정을 함수로 빼지 않으면 테스트가 운영과 다른 앱을 검사함 |
| 2026-12-18 | `01-3` 타입 전용 import 강제 | `apps/api/tsconfig.json`에 `verbatimModuleSyntax: true`. 타입을 일반 import로 가져오면 `tsc`가 TS1484로 실패 (`pnpm check` · CI에서 걸림) | `/review` 승격, 사용자 승인. `import type` 누락이 4 · 5단계에서 4곳 반복됨. ESLint `consistent-type-imports`는 `emitDecoratorMetadata` + 데코레이터가 있는 파일(컨트롤러 · 모듈 · 서비스)을 아예 검사하지 않아(규칙 소스에 명시, scratchpad 실측) Nest에서는 구멍이 큼. `verbatimModuleSyntax`는 인터페이스 · 타입 별칭에만 에러를 내고 클래스 import는 건드리지 않아 DI를 깨지 않음. 반대 방향(DI 클래스를 `import type`으로 가져오는 실수)은 둘 다 못 잡으므로 `apps/api/CLAUDE.md` 규칙과 부팅 E2E가 맡음 |
| 2026-12-19 | `01-4` 도메인 예외 기반 클래스 | `AppException extends HttpException`. 생성자 `(status: HttpStatus, code: ErrorCode, detail, { cause })`. Nest 12 `HttpException`의 `errorCode` 옵션에 코드를 넘기고, 필드 타입은 `declare`로 `ErrorCode`까지 좁힘. 위치 `apps/api/src/common/exceptions/` | 사용자 선택(Claude 추천). Nest 공식 문서가 커스텀 예외는 `HttpException` 상속을 권장하고, 설치된 12.6.3에 `errorCode` 옵션이 이미 있어 필터가 "HttpException이면 `errorCode` ?? 상태 코드로 추론" 한 갈래로 끝남. 내장 예외 + `errorCode`만 쓰는 안은 타입이 `string`이라 오타를 못 잡음. `Error` 상속(Nest 분리)은 필터 갈래가 늘고 필터가 없으면 500이 됨. 도메인 코드가 HTTP 상태에 묶이는 단점은 블로그 규모에서 감수 |
| 2026-12-19 | `01-4` 전역 예외 필터 등록 | `ProblemDetailsFilter`(`@Catch()` 전부 잡음)를 `AppModule`의 `APP_FILTER` 프로바이더로 등록. nestjs-pino `Logger`를 주입받아 5xx만 원인(메시지 · 스택 · 요청 ID)을 기록 | 사용자 선택(Claude 추천). 프로바이더로 등록해야 DI를 받고(Nest 공식 권장), `AppModule`을 쓰는 E2E에도 자동 적용됨. `useGlobalFilters`는 의존성을 `app.get()`으로 손수 넣어야 함. 대가: 앱 조립이 `setupApp()`(HTTP 미들웨어)과 `AppModule`(필터) 두 곳으로 나뉨 |
| 2026-12-19 | 변경: 공통 에러 코드에 `BAD_REQUEST` 추가 | 깨진 JSON(400)과 코드표에 없는 4xx(413 등)는 상태 코드를 유지하고 `code: BAD_REQUEST`. `VALIDATION_FAILED`는 DTO 검증 실패 전용 | 사용자 선택(Claude 추천). Express body-parser 오류도 Nest가 `HttpException`으로 바꿔 필터에 넘기는 것을 실측(400 깨진 JSON, 413 본문 초과). `VALIDATION_FAILED`로 묶으면 프론트가 기대하는 `errors` 배열이 없음. `docs/conventions/api.md` 5번 갱신 |
| 2026-12-19 | `/continue` 스킬 추가 | compact 직후 · 새 세션용. `index.md`와 최신 스냅샷 1개를 읽고 git · 파일 실제 상태와 대조한 뒤, 끊긴 지점과 다음 행동을 보고하고 바로 이어감. 결정이나 사용자 타이핑을 기다리는 경우에는 멈춤. memo 파일은 고치지 않음 | 사용자 요청. compact 후 매번 "index.md 읽고 이어가" 흐름을 손으로 하던 것을 고정. `/today`는 하루 계획 · 복습 · 브랜치 생성까지 해서 중간 재개에는 무거움. memo는 쓴 시점 기록이라 그 뒤 사용자의 커밋 · 수정을 놓칠 수 있어 실제 상태 대조를 필수로 둠 |
| 2026-12-19 | `01-4` 검증 오류 전달 방식 | `ValidationException extends AppException`이 `errors: ValidationErrorItem[]`를 필드로 들고, `toProblemDetails`는 이 타입일 때만 `errors`를 실음. 전역 `ValidationPipe`의 `exceptionFactory`가 class-validator 오류 트리를 JSON Pointer 목록으로 바꿔 이 예외를 던짐 | 사용자 선택(Claude 추천). `errors`는 검증 실패 전용(`docs/conventions/api.md` 5번)이라 타입으로 그 범위를 묶음. 대안: B `AppException` 옵션에 `errors` 추가(모든 도메인 예외에 열림), C `BadRequestException({ errors })` + `getResponse()` 읽기(`string \| object`라 캐스팅 필요, Nest 응답 모양에 묶임) |
| 2026-12-19 | `01-4` DTO 검증 도구 재확인 | class-validator 0.15.1 + class-transformer 0.5.1 유지 (`tech-stack.md` 그대로) | 사용자 선택(Claude 추천). Nest 12에 zod를 쓰는 `StandardSchemaValidationPipe`가 있음을 확인했지만, Nest 공식 기본 방식이고 `@nestjs/swagger` 플러그인이 데코레이터를 읽음. 비용: class-transformer는 2021-11 이후 새 버전 없음 |
| 2026-12-21 | `01-4` E2E 테스트 전용 라우트 | 컨트롤러는 `apps/api/test/`에 두고 `createTestApp({ controllers })` 옵션으로 테스트 모듈에만 붙임. `AppModule` · `src`는 건드리지 않음 | 사용자 선택(Claude 추천). `tsconfig.build.json`이 `src`만 컴파일해 `dist`에 들어가지 않음(확인). `APP_FILTER` · `APP_PIPE`는 전역이라 테스트 라우트에도 적용. 대안: spec에서 직접 조립(`setupApp` 순서 중복), `NODE_ENV=test`일 때만 `AppModule`에 등록(배포 빌드에 테스트 코드가 들어가고 환경변수 실수로 운영에 열림) |
| 2026-12-22 | `01-4` 검증 오류 개수 제한 | `createValidationPipe`의 `exceptionFactory`가 `errors`를 앞에서부터 20개까지만 실음 (`MAX_VALIDATION_ERRORS`) | `/review` 지적, 사용자 선택(Claude 추천). 커스텀 `exceptionFactory`는 내장 팩토리의 `maxErrorMessagesLength` 같은 제한이 없어서, 모르는 키 10,316개짜리 102KB 요청에 669KB 응답이 나갔음(6.5배 증폭, 실측). 적용 후 같은 요청의 응답은 1,370바이트. 키 이름이 길면 20개로도 요청의 약 2배까지 나감(100KB → 201KB). 20은 계산값이 아니라 정상 폼의 오류가 잘리지 않을 만큼으로 어림잡은 값이라, 항목이 많은 폼이 생기면 올림 |
| 2026-12-22 | `01-4` 쿼리 · 경로 파라미터 변환 규칙 | `apps/api/CLAUDE.md`에 추가: 숫자는 `@Type(() => Number)`, 불리언은 `@Transform(({ value }) => value === "true")`. `@Type(() => Boolean)`과 전역 `enableImplicitConversion`은 쓰지 않음 | `/review` 승격, 사용자 승인. `?page=2`에 `@IsInt()`만 달면 400이 남(쿼리는 항상 문자열). 암시적 변환과 `@Type(() => Boolean)`은 `Boolean("false")`라서 `"false"`가 `true`가 됨(실측). W2 목록 API에서 바로 반복될 실수 |
| 2026-12-22 | 변경: 일정 운영 | 주차별 날짜에 맞추지 않고 순서대로 진행. W1 티켓(`01-5`~`01-8`)을 모두 끝낸 뒤 W2로 넘어감. 1월 말 완료는 목표로 유지 | 사용자 결정. W1 티켓 4개가 남은 채 W2 기간이 시작됨. 속도보다 완성도 원칙을 따름 |
| 2026-12-22 | `01-5` 헬스체크 구성 | `/health`(서버 생존)와 `/health/ready`(DB 연결) 분리 | 사용자 선택(Claude 추천). DB가 잠깐 끊겼을 때 멀쩡한 서버까지 재시작 대상이 되지 않게 용도를 나눔 |
| 2026-12-22 | `01-5` PostgreSQL 버전 | 메이저 17. 로컬 · CI · Railway를 같은 메이저로 맞춤 | 사용자 선택(Claude 추천). Railway 문서에 기본 버전은 없지만 `:17` 같은 메이저 태그를 지정할 수 있음. 배포할 때 17로 지정 |
| 2026-12-22 | `01-5` Prisma 설정 | `prisma-client` generator의 출력은 `apps/api/src/generated/prisma`(git 제외). turbo `generate` 작업을 build · lint · typecheck · test · test:e2e · dev보다 먼저 실행. `prisma.config.ts`는 `dotenv/config`로 환경변수 파일을 읽고, 주소는 `env()` 대신 `process.env.DATABASE_URL ?? ""`. pnpm `allowBuilds`는 `@prisma/engines`만 허용 | Claude 제안. `env()`는 변수가 없으면 `generate`까지 실패해서 DB가 없는 CI · Docker 빌드가 막힘(실측). `@prisma/engines`는 migrate에 쓰는 엔진을 설치 때 받아 오므로 허용하고, `prisma`의 preinstall은 필요 없어 차단. 허용 여부를 적지 않으면 pnpm 12의 설치가 exit 1로 끝남(실측) |
| 2026-12-22 | `01-5` 로컬 DB 구성 | 루트 `docker-compose.yml`에 컨테이너 두 개: 개발 `blog_dev`(5432, 볼륨 `db-data`), 테스트 `blog_test`(5433, tmpfs). `127.0.0.1`에만 공개, 이미지는 `postgres:17.12`로 고정, `pg_isready -h 127.0.0.1` 헬스체크 | Claude 제안, 사용자가 이의 없이 타이핑. 테스트가 데이터를 지워도 개발 DB와 섞이지 않게 포트와 이름을 모두 나눔. 비밀번호는 내 PC 전용이라 파일에 적음. `-h`가 없으면 첫 실행 때 뜨는 초기화용 임시 서버를 준비 완료로 볼 수 있음 |
| 2026-12-22 | `01-5` DB가 꺼져 있을 때 서버 시작 | 서버는 그대로 뜸. 시작할 때 DB에 접속해 보지 않고, DB 상태는 `/health/ready`가 알림. 접속 대기는 5초로 제한(`connectionTimeoutMillis: 5_000`) | 사용자 결정(Claude 추천과 같음). DB가 잠깐 끊긴 사이 재시작된 서버까지 죽지 않게 함. Prisma 7의 `$connect()`는 풀만 만들고 실제로 접속하지 않음(어댑터 코드 확인). 5초는 Prisma 6의 `connect_timeout` 기본값과 같은 값이고, Prisma 7은 기본이 무제한임(공식 문서). 대안: 시작할 때 `SELECT 1`이 실패하면 종료(DB 장애가 서버 재시작 반복으로 번질 수 있음) |
| 2026-12-23 | `01-5` 테스트 DB 보호 장치 | E2E의 `globalSetup`이 테스트 파일보다 먼저 두 가지를 확인하고, 어긋나면 테스트를 시작하지 않음: DB 이름이 `_test`로 끝나는가, 실제로 접속되는가(실패하면 `docker compose up -d --wait` 안내). 판정 함수는 `test/assert-test-database.ts`, 단위 테스트는 `test/**/*.spec.ts`로 실행 | Claude 제안, 사용자가 이의 없이 타이핑. 테스트가 데이터를 지우게 되면 개발 DB에 붙는 실수를 되돌릴 수 없음. `blog_dev`를 막는 금지 목록 대신 허용 목록이라 새 이름이 생겨도 안전. 접속 확인은 OrbStack이 꺼져 503만 보였던 일(12/23) 때문에 추가 |
| 2026-12-23 | 기본기 교과서 문서 | `docs/textbook/`에 명세 번호별 한 권. 과거 응답의 기본기를 대화 순서가 아니라 주제별로 묶고, 절마다 코드 링크 · 설명 · 접어 둔 면접 질문을 구분선으로 나눔. Claude가 작성 | 사용자 요청(교과서처럼 다시 보기). 대화에만 있으면 찾기 어렵고, 같은 원리가 여러 번 나와 주제별이 읽기 쉬움. 나중에 정정한 설명은 정정된 내용으로 실음 |
