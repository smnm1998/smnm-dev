#!/bin/bash
# PreToolUse hook: .env 계열 비밀 파일에 Claude가 접근하지 못하게 막는다 (.env.example은 허용).
# - 대상 도구: Read, Write, Edit, MultiEdit, NotebookEdit, Bash
# - settings.json의 permissions.deny(이름을 나열)와 겹치는 2중 장치. 이 hook은 .env.* 전체를 덮는다.
# - 판단할 수 없으면 차단(fail-closed).
# - 한계: `grep -r 패턴 .`처럼 폴더 전체를 읽는 명령은 기계적으로 막지 못한다 (CLAUDE.md 규칙으로 보완).
set -u

MSG=".env 계열 파일에는 비밀값이 있어 Claude가 읽거나 쓰지 않습니다. 변수 이름은 .env.example을 보고, 값이 필요하면 사용자에게 요청하세요."

block() {
  echo "[protect-env] $1" >&2
  exit 2
}

input=$(cat) || block "hook 입력을 읽지 못했습니다 (fail-closed)."
tool=$(printf '%s' "$input" | jq -r '.tool_name // empty' 2>/dev/null) \
  || block "hook 입력 JSON을 해석하지 못했습니다 (fail-closed)."

if [ "$tool" = "Bash" ]; then
  cmd=$(printf '%s' "$input" | jq -r '.tool_input.command // empty' 2>/dev/null) \
    || block "Bash 명령을 읽지 못했습니다 (fail-closed)."
  # .env.example은 지우고 검사. 앞이 영문자·숫자·_ 가 아닌 ".env"만 잡는다 (process.env.X, dotenv는 통과)
  stripped=$(printf '%s' "$cmd" | sed 's/\.env\.example//g')
  if printf '%s' "$stripped" | grep -Eq '(^|[^A-Za-z0-9_])\.env(\.[A-Za-z0-9_]+)*([^A-Za-z0-9_.]|$)'; then
    block "명령어에 .env 파일이 들어 있습니다. $MSG"
  fi
  exit 0
fi

path=$(printf '%s' "$input" | jq -r '.tool_input.file_path // .tool_input.notebook_path // empty' 2>/dev/null) \
  || block "파일 경로를 읽지 못했습니다 (fail-closed)."
[ -n "$path" ] || block "파일 경로가 없습니다 (fail-closed)."

name=$(basename "$path")
case "$name" in
  .env.example) exit 0 ;;
  .env | .env.*) block "$name 접근 차단. $MSG" ;;
esac
exit 0
