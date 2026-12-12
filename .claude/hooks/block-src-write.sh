#!/bin/bash
# PreToolUse hook: apps/, packages/ 아래 소스 파일을 Claude가 직접 쓰지 못하게 막는다.
# - 방식: 허용 목록(default deny). 앱 루트의 설정 파일과 packages/config/만 통과.
# - 예외: 사용자가 터미널에서 .claude/hooks/.allow-src 를 만들면 그동안 통과 (Claude는 못 만듦).
# - 판단할 수 없으면 차단(fail-closed): exit 0/2 이외의 코드는 "차단하지 않는 오류"로 처리되기 때문.
# 결과: exit 0 = 판단 없음(평소 권한 절차대로 진행), exit 2 = 차단(stderr가 Claude에게 전달됨)
set -u

FLAG_REL=".claude/hooks/.allow-src"

block() {
  echo "[block-src-write] $1" >&2
  exit 2
}

input=$(cat) || block "hook 입력을 읽지 못했습니다 (fail-closed)."
tool=$(printf '%s' "$input" | jq -r '.tool_name // empty' 2>/dev/null) \
  || block "hook 입력 JSON을 해석하지 못했습니다 (fail-closed)."

# Bash: 허가 파일을 Claude가 만들거나 지우지 못하게 한다
if [ "$tool" = "Bash" ]; then
  cmd=$(printf '%s' "$input" | jq -r '.tool_input.command // empty' 2>/dev/null) \
    || block "Bash 명령을 읽지 못했습니다 (fail-closed)."
  case "$cmd" in
    *.allow-src*) block "허가 파일(.allow-src)은 사용자만 터미널에서 만들고 지웁니다." ;;
  esac
  exit 0
fi

project=${CLAUDE_PROJECT_DIR:-}
[ -n "$project" ] || block "CLAUDE_PROJECT_DIR가 없습니다 (fail-closed)."

path=$(printf '%s' "$input" | jq -r '.tool_input.file_path // .tool_input.notebook_path // empty' 2>/dev/null) \
  || block "파일 경로를 읽지 못했습니다 (fail-closed)."
[ -n "$path" ] || block "파일 경로가 없습니다 (fail-closed)."

# 프로젝트 기준 상대 경로로 바꾼다. 프로젝트 밖은 이 hook의 관심사가 아니다.
case "$path" in
  "$project"/*) rel=${path#"$project"/} ;;
  *) exit 0 ;;
esac

# docs/../apps/... 같은 우회 경로는 판단하지 않고 막는다
case "/$rel/" in
  */../*) block "경로에 '..'가 있어 판단할 수 없습니다: $rel" ;;
esac

[ "$rel" = "$FLAG_REL" ] && block "허가 파일(.allow-src)은 사용자만 터미널에서 만들고 지웁니다."

# apps/, packages/ 밖(docs, .claude, 루트 설정 등)은 통과
case "$rel" in
  apps/* | packages/*) ;;
  *) exit 0 ;;
esac

[ -f "$project/$FLAG_REL" ] && exit 0

# 공유 설정 패키지는 내용 전체가 설정 파일
case "$rel" in
  packages/config/*) exit 0 ;;
esac

rest=${rel#*/}  # apps/api/package.json -> api/package.json
rest=${rest#*/} # api/package.json      -> package.json
case "$rest" in
  */*) ;; # 하위 폴더(src, test, prisma, e2e ...)는 전부 소스로 보고 아래에서 차단
  package.json | tsconfig*.json | *.config.js | *.config.cjs | *.config.mjs | *.config.ts | \
    nest-cli.json | components.json | Dockerfile | .dockerignore | .gitignore | .env.example | \
    CLAUDE.md | README.md)
    exit 0
    ;;
esac

block "$rel 은(는) 사용자가 직접 타이핑하는 소스 파일입니다. 파일에 쓰지 말고 코드 초안을 응답에 출력하세요 (파일 경로 명시, 따라 칠 수 있는 작은 단위). 사용자가 직접 작성을 명시적으로 요청했다면, 사용자에게 터미널에서 'touch $FLAG_REL' 실행을 안내하고 끝나면 지우라고 알리세요."
