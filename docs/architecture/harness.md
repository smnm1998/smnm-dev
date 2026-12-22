# 하네스 엔지니어링 계획

> 상태: **0단계 완료 (2026-12-11)**. 다음은 W1 초기 세팅 때 1단계.

하네스 = AI 에이전트(Claude Code)가 이 프로젝트에서 일관되게 일하도록 둘러싼 환경.
**컨텍스트(무엇을 아는가) + 워크플로(어떻게 일하는가) + 가드레일(무엇을 못 하게 막는가) + 피드백 루프(결과를 어떻게 검증하는가)**로 구성된다.

**처음부터 다 만들지 않는다.** 기능을 개발하면서 필요해지는 시점에 하나씩 추가하고,
리뷰에서 반복해서 나오는 지적은 **규칙(CLAUDE.md)이나 자동 검사(lint, 테스트, hook)로 승격**시킨다.
이 승격 루프가 하네스 엔지니어링의 핵심이다.

---

## 폴더 구조 (2026-12-11 확정)

```
smnm-blog/
├─ CLAUDE.md                    # 매 세션 자동 로드 → 원칙, 협업 방식, 문서 지도만. 상세는 docs로 안내
├─ .claude/                     # Claude Code 고정 위치
│  ├─ settings.json             # ✅ hook 등록, 비밀값 deny 규칙 (커밋)
│  ├─ settings.local.json       #      개인 설정 (gitignore)
│  ├─ memo/                     # ✅ 세션 인계: index.md(nav, 덮어씀) + YYYY-MM-DD-HHmm-<키워드>.md(스냅샷, 누적)
│  ├─ hooks/                    # ✅ hook 스크립트 (settings.json에는 경로만 등록)
│  │  ├─ block-src-write.sh     #      소스 작성 차단
│  │  ├─ protect-env.sh         #      비밀값 파일 보호
│  │  ├─ block-main-push.sh     #      main 직접 push 차단
│  │  └─ test-hooks.sh          #      hook 검증 (59 케이스)
│  └─ skills/                   # 슬래시 명령 하나 = 폴더 하나 (SKILL.md)
│     ├─ ques/  memo/           #      ✅
│     └─ feature/  today/  review/    # ✅ W0
├─ docs/
│  ├─ roadmap.md  decisions.md  ques-log.md   # 진입점 (루트에 둠)
│  ├─ architecture/             # tech-stack.md, harness.md
│  ├─ conventions/              # api.md (이후 코드 규칙 등)
│  ├─ design/                   # direction.md
│  └─ features/                 # [W0] _template.md, NN-<이름>.md
├─ apps/api/CLAUDE.md           # [W1] 폴더별 규칙
├─ apps/web/CLAUDE.md           # [W1]
├─ packages/shared/CLAUDE.md    # [W1]
└─ .github/                     # [W1] CI, PR 템플릿
```

- 사람과 에이전트가 같은 문서를 본다 (명세, 결정을 따로 두지 않음).
- `/review`는 우선 스킬로 만들고, 리뷰가 형식적으로 흐르면 서브에이전트(`.claude/agents/reviewer.md`)로 전환을 검토한다.

## 구성 요소

### 1. 컨텍스트: 계층형 CLAUDE.md
| 파일 | 내용 | 만드는 시점 |
|---|---|---|
| `CLAUDE.md` (루트) | 원칙, 협업 방식, 브랜치 전략 | ✅ 있음 |
| `apps/api/CLAUDE.md` | Nest 규칙: 모듈 구조, DTO 이름 규칙, 에러 코드, 테스트 규칙 | 1주 차, api 초기 세팅 때 |
| `apps/web/CLAUDE.md` | Next 규칙: 서버/클라이언트 컴포넌트 경계, 폴더 규칙, 스타일 규칙 | 1주 차, web 초기 세팅 때 |
| `packages/shared/CLAUDE.md` | 공유 타입 변경 시 주의사항(양쪽 영향) | shared 생성 때 |

### 2. 기능 명세: `docs/features/NN-<이름>.md`
큰 기능 하나에 문서 하나. Claude의 코드 초안과 최종 리뷰 모두 이 문서를 기준으로 한다.
형식은 `docs/features/_template.md` (목표 · 범위 밖 · 설계 결정 · 티켓 · 수용 기준 · API 계약 · DB 변경 · 테스트 목록 · 학습 포인트 · 리뷰 · 회고).
티켓 ID는 `<명세번호>-<티켓번호>`, 티켓 하나 = 브랜치 하나 = PR 하나.

### 3. 워크플로: 스킬 (`.claude/skills/`, 모두 사용자만 호출)
| 스킬 | 협업 단계 · 주기 | 하는 일 | 상태 |
|---|---|---|---|
| `/feature <이름>` | ①②③ 설계 · 기능마다 | 명세 생성 → 큰 그림 받기 → 단점·대안 제시 후 멈춤 → 결정 후 명세 채움 + decisions 기록 → 티켓 분할 | ✅ |
| `/today` | ④ 실행 · 매일 | 상태 읽기(memo · roadmap · 명세 · git) → 오늘 티켓과 단계별 커밋 계획 출력 → 확인 후 memo 기록 + 브랜치 생성 → 코드 초안 | ✅ |
| `/ques <질문>` | ⑤ 타이핑 중 | 결론 먼저 · 줄 단위 설명 → ques-log에 티켓 ID와 함께 기록 | ✅ |
| `/review` | ⑥ PR 전 | `pnpm check` → 수용 기준 대조 → 심각도별 리뷰 → 복습 질문과 답 기록(다음 날 `/today`가 질문만 다시 물음) → 규칙 승격 → 승인 후 push + PR 생성 | ✅ |
| `/memo [키워드]` | 하루 마무리 · compact 전 | 스냅샷 생성(논의 맥락) → `index.md` 덮어쓰기(현재 상태, 오늘 할 일 진척) → 빠진 결정은 decisions에, 사용자 성향은 자동 메모리에 | ✅ |
| `/continue [메모]` | compact 직후 · 새 세션 | `index.md`(+ 최신 스냅샷 1개) 읽기 → git · 파일 실제 상태와 대조 → 끊긴 지점 · 다음 행동 짧게 보고 → 확인이나 초안은 바로 이어서, 결정이나 사용자 타이핑 대기면 멈춤. memo는 고치지 않음 | ✅ |
| ~~`/decide`~~ | – | 제외 (2026-12-11). 결정 기록은 `/feature`, `/review`, `/memo`가 나눠 맡음 | ❌ |

흐름: `/feature` → (매일) `/today` → 타이핑 + `/ques` → `/review` → PR → 머지 → 다음 티켓 `/today` · 하루 끝 `/memo` · compact 전 `/memo` → `/compact` → `/continue`

### 4. 가드레일: hook + 권한 (`.claude/settings.json`)

규칙은 세 종류다.
- **부탁**: 판단이 필요하다 → CLAUDE.md
- **강제**: 경로나 명령으로 판별할 수 있다 → hook, 권한
- **코드 검사**: 코드를 분석해서 판별한다 → ESLint, 테스트, CI

| 장치 | 동작 | 상태 |
|---|---|---|
| **소스 작성 차단** `block-src-write.sh` (PreToolUse: Write, Edit, MultiEdit, NotebookEdit, Bash) | `apps/`, `packages/` 아래는 기본 차단(허용 목록 방식). 앱 루트 설정 파일(package.json, tsconfig*, \*.config.\*, Dockerfile 등)과 `packages/config/`만 통과. 예외는 사용자가 만드는 허가 파일 `.claude/hooks/.allow-src`. Claude가 Write나 Bash로 허가 파일을 만들려 하면 차단 | ✅ W0 |
| **비밀값 보호 1겹** `permissions.deny` | 비밀값 파일 이름을 나열해서 Read를 막음. Read deny는 Edit/Write와 Bash의 cat · head · tail · sed · tee, 리다이렉션까지 막음 | ✅ W0 |
| **비밀값 보호 2겹** `protect-env.sh` (PreToolUse: Read, Write, Edit, MultiEdit, NotebookEdit, Bash) | 비밀값 파일 계열 전체 차단(example 템플릿만 허용). Bash는 명령어 문자열에 해당 파일명이 있으면 차단 (`node -e` 등 deny가 인식하지 못하는 명령 보강) | ✅ W0 |
| **main 직접 push 차단** `block-main-push.sh` (PreToolUse: Bash) | main을 가리키는 push(`origin main`, `HEAD:main`, `+main`, `:main` 등), `--all` / `--mirror`, main 브랜치에 있을 때의 모든 push를 거부. GitHub 브랜치 보호와 2중 장치. 판단 불가 시 차단 | ✅ W1 |
| (선택) 세션 시작 시 현황 주입 (SessionStart) | `/today`와 겹치면 생략 | 보류 |

**설계 원칙**
- **fail-closed**: exit 0과 2 외의 코드는 "차단하지 않는 오류"로 처리되어 그냥 실행된다. 그래서 입력을 해석하지 못하면 exit 2로 막는다.
- **허용 목록(default deny)**: 새 폴더(`prisma/`, `e2e/` 등)가 생겨도 자동으로 보호된다.
- **검증**: `bash .claude/hooks/test-hooks.sh`.
  - 임시 폴더를 프로젝트로 삼아 34개 케이스를 실행하고, exit code를 기대값과 대조한다.
  - hook을 고치면 반드시 다시 실행한다.
  - 2026-12-11 실제 세션 확인: src 쓰기 차단 ✅, Bash 비밀값 파일 접근 차단 ✅.
- **스크립트 환경**: bash + jq. macOS 기본 bash가 3.2라서 bash 4 이상의 문법은 쓰지 않는다.

**알려진 한계와 오탐** (hook은 실수 방지용 안전장치이지 완전한 차단이 아니다)
- Bash 리다이렉션(`cat > apps/api/src/x.ts`)으로 쓰면 소스 차단을 우회할 수 있다. CLAUDE.md 규칙과 차단 메시지로 보완한다.
- `grep -r 패턴 .`처럼 폴더 전체를 읽는 명령은 비밀값 파일을 읽을 수 있다. CLAUDE.md "비밀값" 규칙으로 보완한다.
- Claude가 `.claude/hooks/*.sh`나 `settings.json`을 고치면 장치를 끌 수 있다. 하네스 파일이라 수정은 허용하되, 변경은 PR 리뷰에서 확인한다.
- **오탐**: Bash 명령 안에 문서 내용으로 비밀값 파일명이나 허가 파일명이 들어가면 차단된다(heredoc으로 문서를 고칠 때 등). 문서 수정은 Bash 대신 Edit/Write 도구로 한다.

### 5. 피드백 루프: 검사 명령 통일
| 명령 | 내용 |
|---|---|
| `pnpm check` | turbo로 lint + typecheck + test를 한 번에 실행 (`/review`와 CI가 같은 명령을 사용) |
| CI (GitHub Actions) | `pnpm check` + build + E2E |

---

## 단계별 구축 일정

| 단계 | 시점 | 구축할 것 |
|---|---|---|
| **0** | W0 | ✅ 완료: 폴더 구조, 기능 명세 템플릿, `/feature` · `/today` · `/review`, 메모 구조, 소스 작성 차단 hook, 비밀값 보호(deny + hook), CLAUDE.md 사실 기반 · 비밀값 원칙 |
| **1** | 1주 차 초기 세팅 | 앱별 CLAUDE.md, `pnpm check`, CI, main push 차단 hook, PR 템플릿, `.gitignore`(`.claude/settings.local.json`, 허가 파일), ESLint 테스트 규칙(`@vitest/eslint-plugin`의 `.only` · `.skip` 금지) |
| **2+** | 기능마다 | 명세 작성 → 개발 → `/review` → **반복되는 지적을 CLAUDE.md, lint 규칙, 테스트로 승격** |
| **마지막** | 7주 차 | 하네스 자체를 회고: 무엇이 효과 있었고 무엇이 군더더기였는지 |
