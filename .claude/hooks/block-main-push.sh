#!/bin/bash
# PreToolUse hook: Claude가 main 브랜치로 push하지 못하게 막는다.
# - 대상 도구: Bash
# - GitHub의 main 보호 규칙과 겹치는 2중 장치. 보호 규칙은 GitHub에서 거절하고, 이 hook은 명령이 실행되기 전에 막는다.
# - 차단: main을 직접 가리키는 push, --all / --mirror, main 브랜치에 있을 때의 모든 push
# - 판단할 수 없으면 차단(fail-closed).
set -u

MSG="main에는 PR 머지로만 들어갑니다. 작업 브랜치에서 push하고 PR을 만드세요. 머지는 사용자가 합니다."

block() {
  echo "[block-main-push] $1" >&2
  exit 2
}

input=$(cat) || block "hook 입력을 읽지 못했습니다 (fail-closed)."
tool=$(printf '%s' "$input" | jq -r '.tool_name // empty' 2>/dev/null) \
  || block "hook 입력 JSON을 해석하지 못했습니다 (fail-closed)."
[ "$tool" = "Bash" ] || exit 0

cmd=$(printf '%s' "$input" | jq -r '.tool_input.command // empty' 2>/dev/null) \
  || block "Bash 명령을 읽지 못했습니다 (fail-closed)."

# git push 명령 부분만 뽑는다: "git [옵션...] push [인자...]"에서 ; & | 줄바꿈 전까지.
# 명령의 다른 곳(다른 명령, 문서 내용 등)에 있는 main은 보지 않는다.
# (git -C 경로 push, git --no-pager push 같은 형태도 잡는다)
push_re='(^|[^A-Za-z0-9_.-])git([[:space:]]+[^[:space:];&|]+)*[[:space:]]+push([[:space:]][^;&|]*)?($|[;&|])'
segments=$(printf '%s\n' "$cmd" | grep -oE "$push_re")
[ -n "$segments" ] || exit 0

# 1) main을 직접 가리킴: origin main, HEAD:main, +main, refs/heads/main, :main(원격 브랜치 삭제), 'main'
main_ref="(^|[[:space:]:+'\"])(refs/heads/)?main(\$|[[:space:];&|)'\"\`])"
if printf '%s\n' "$segments" | grep -Eq "$main_ref"; then
  block "main으로 가는 push입니다. $MSG"
fi

# 2) 모든 브랜치를 한꺼번에 올리는 옵션
if printf '%s\n' "$segments" | grep -Eq '(^|[[:space:]])--(all|mirror)($|[[:space:]=;&|])'; then
  block "--all / --mirror는 main까지 올립니다. $MSG"
fi

# 3) 대상 없이 push하면 현재 브랜치가 올라가므로, main에 있으면 막는다
branch=$(git -C "${CLAUDE_PROJECT_DIR:-.}" branch --show-current 2>/dev/null) \
  || block "현재 브랜치를 확인하지 못했습니다 (fail-closed)."
if [ "$branch" = "main" ]; then
  block "지금 main 브랜치에 있습니다. $MSG"
fi
exit 0
