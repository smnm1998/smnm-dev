#!/bin/bash
# hook 스크립트에 가짜 입력(JSON)을 넣어 실행하고, exit code로 허용(0)/차단(2)을 검증한다.
# 사용: bash .claude/hooks/test-hooks.sh   (hook을 고치면 반드시 다시 실행)
# 실제 프로젝트 대신 임시 폴더를 CLAUDE_PROJECT_DIR로 써서 진짜 허가 파일을 건드리지 않는다.
set -u

HOOKS_DIR="$(cd "$(dirname "$0")" && pwd)"
P="$(mktemp -d)"
trap 'rm -rf "$P"' EXIT
export CLAUDE_PROJECT_DIR="$P"

pass=0
fail=0

# $1 기대 exit code / $2 hook 파일 / $3 설명 / $4 stdin JSON
run_case() {
  local expected=$1 hook=$2 desc=$3 json=$4 actual
  printf '%s' "$json" | "$HOOKS_DIR/$hook" >/dev/null 2>&1
  actual=$?
  if [ "$actual" -eq "$expected" ]; then
    pass=$((pass + 1))
    echo "  ok   [$actual] $desc"
  else
    fail=$((fail + 1))
    echo "  FAIL [$actual, 기대 $expected] $desc"
  fi
}

file_json() { jq -nc --arg t "$1" --arg p "$2" '{tool_name:$t, tool_input:{file_path:$p}}'; }
bash_json() { jq -nc --arg c "$1" '{tool_name:"Bash", tool_input:{command:$c}}'; }

S=block-src-write.sh
echo "== $S"
run_case 2 $S "apps/api/src 쓰기"                    "$(file_json Write "$P/apps/api/src/main.ts")"
run_case 2 $S "apps/web/src 수정"                    "$(file_json Edit "$P/apps/web/src/app/page.tsx")"
run_case 2 $S "prisma/schema.prisma 수정"            "$(file_json Edit "$P/apps/api/prisma/schema.prisma")"
run_case 2 $S "test 폴더 쓰기"                       "$(file_json Write "$P/apps/api/test/app.e2e-spec.ts")"
run_case 2 $S "설정처럼 보이는 소스(src/config)"     "$(file_json Write "$P/apps/api/src/config/app.config.ts")"
run_case 2 $S "packages/shared/src 쓰기"             "$(file_json Write "$P/packages/shared/src/index.ts")"
run_case 2 $S "NotebookEdit (notebook_path)"         "$(jq -nc --arg p "$P/apps/api/src/x.ipynb" '{tool_name:"NotebookEdit", tool_input:{notebook_path:$p}}')"
run_case 2 $S "'..' 우회 경로"                       "$(file_json Write "$P/docs/../apps/api/src/main.ts")"
run_case 2 $S "허가 파일을 Write로 생성"             "$(file_json Write "$P/.claude/hooks/.allow-src")"
run_case 2 $S "허가 파일을 Bash로 생성"              "$(bash_json "touch .claude/hooks/.allow-src")"
run_case 2 $S "깨진 JSON (fail-closed)"              '{"tool_name": "Write", '
run_case 0 $S "앱 루트 package.json"                 "$(file_json Write "$P/apps/api/package.json")"
run_case 0 $S "앱 루트 next.config.ts"               "$(file_json Write "$P/apps/web/next.config.ts")"
run_case 0 $S "앱 루트 tsconfig.build.json"          "$(file_json Write "$P/apps/api/tsconfig.build.json")"
run_case 0 $S "앱 루트 CLAUDE.md"                    "$(file_json Write "$P/apps/api/CLAUDE.md")"
run_case 0 $S "packages/config 아래"                 "$(file_json Write "$P/packages/config/eslint/base.js")"
run_case 0 $S "docs 수정"                            "$(file_json Edit "$P/docs/roadmap.md")"
run_case 0 $S "프로젝트 밖"                          "$(file_json Write "/tmp/elsewhere/x.ts")"
run_case 0 $S "일반 Bash 명령"                       "$(bash_json "pnpm test")"
mkdir -p "$P/.claude/hooks" && touch "$P/.claude/hooks/.allow-src"
run_case 0 $S "허가 파일 있을 때 src 쓰기"           "$(file_json Write "$P/apps/api/src/main.ts")"
rm -f "$P/.claude/hooks/.allow-src"

E=protect-env.sh
echo "== $E"
run_case 2 $E "Read .env"                            "$(file_json Read "$P/.env")"
run_case 2 $E "Read apps/api/.env.local"             "$(file_json Read "$P/apps/api/.env.local")"
run_case 2 $E "Read .env.staging (나열 밖 이름)"     "$(file_json Read "$P/.env.staging")"
run_case 2 $E "Write .env"                           "$(file_json Write "$P/.env")"
run_case 2 $E "Bash cat .env"                        "$(bash_json "cat .env")"
run_case 2 $E "Bash cat apps/api/.env.production"    "$(bash_json "cat apps/api/.env.production")"
run_case 2 $E "Bash node로 .env 읽기"                "$(bash_json "node -e \"require('fs').readFileSync('.env')\"")"
run_case 2 $E "깨진 JSON (fail-closed)"              'not json'
run_case 0 $E "Read .env.example"                    "$(file_json Read "$P/apps/api/.env.example")"
run_case 0 $E "Read src/env.ts"                      "$(file_json Read "$P/apps/api/src/env.ts")"
run_case 0 $E "Read .envrc"                          "$(file_json Read "$P/.envrc")"
run_case 0 $E "Bash cat .env.example"                "$(bash_json "cat apps/api/.env.example")"
run_case 0 $E "Bash process.env 사용"                "$(bash_json "node -e 'console.log(process.env.NODE_ENV)'")"
run_case 0 $E "Bash dotenv 패키지 설치"              "$(bash_json "pnpm add dotenv")"

M=block-main-push.sh
echo "== $M"
git -C "$P" init -q -b chore/01-2-ci   # 임시 폴더를 작업 브랜치에 있는 저장소로
run_case 2 $M "origin main"                          "$(bash_json "git push origin main")"
run_case 2 $M "force push main"                      "$(bash_json "git push -f origin main")"
run_case 2 $M "HEAD:main"                            "$(bash_json "git push origin HEAD:main")"
run_case 2 $M "+main (강제)"                         "$(bash_json "git push origin +main")"
run_case 2 $M "refs/heads/main"                      "$(bash_json "git push origin HEAD:refs/heads/main")"
run_case 2 $M ":main (원격 main 삭제)"               "$(bash_json "git push origin :main")"
run_case 2 $M "따옴표 'main'"                        "$(bash_json "git push origin 'main'")"
run_case 2 $M "git -C 경로 push origin main"         "$(bash_json "git -C apps/api push origin main")"
run_case 2 $M "다른 명령 뒤 && push main"            "$(bash_json "pnpm check && git push origin main")"
run_case 2 $M "--all"                                "$(bash_json "git push --all origin")"
run_case 2 $M "--mirror"                             "$(bash_json "git push --mirror")"
run_case 2 $M "깨진 JSON (fail-closed)"              'not json'
run_case 0 $M "작업 브랜치 push"                     "$(bash_json "git push -u origin chore/01-2-ci")"
run_case 0 $M "이름에 main이 들어간 브랜치"          "$(bash_json "git push origin feat/01-3-main-layout")"
run_case 0 $M "작업 브랜치에서 대상 없이 push"       "$(bash_json "git push")"
run_case 0 $M "push 아닌 git 명령 (main 언급)"       "$(bash_json "git switch main && git pull")"
run_case 0 $M "PR 생성 (--base main)"                "$(bash_json "gh pr create --base main --title x")"
run_case 0 $M "Bash 아닌 도구"                       "$(file_json Write "$P/docs/main.md")"
# 오탐 회귀 (2026-12-15): push와 main이 서로 다른 명령이나 줄에 있으면 통과
run_case 0 $M "push 뒤 다른 명령에서 main"           "$(bash_json "git push origin dev && git switch main")"
run_case 0 $M "여러 줄: 한 줄엔 git push, 다른 줄엔 main" "$(bash_json "$(printf 'python3 - <<E\n# 첫 push는 `git push -u`\n# PR + main push\nE')")"
run_case 0 $M ".github 경로와 main"                  "$(bash_json "cat .github/workflows/ci.yml # push: branches: [main]")"
run_case 2 $M "다른 명령 뒤 ; push main"             "$(bash_json "echo hi; git push origin main")"
run_case 2 $M "여러 줄 중 실제 push main"            "$(bash_json "$(printf 'pnpm check\ngit push origin main')")"
git -C "$P" symbolic-ref HEAD refs/heads/main   # 커밋 없는 저장소라 switch 대신 HEAD를 직접 옮김
run_case 2 $M "main에서 대상 없이 push"              "$(bash_json "git push")"
run_case 2 $M "main에서 다른 브랜치 이름으로 push"   "$(bash_json "git push origin HEAD")"

echo
echo "결과: 통과 $pass / 실패 $fail"
[ "$fail" -eq 0 ]
