#!/usr/bin/env bash
# PreToolUse hook for Bash: block high-risk commands. Adds to, never replaces, existing guards (rm-guard, permissions).
# Blocked commands need explicit written approval from the user, then the user runs them personally.
set -u

cmd=$(jq -r '.tool_input.command // empty' 2>/dev/null)
[ -z "$cmd" ] && exit 0

block() { echo "BLOCKED ($1): lệnh này cần phê duyệt bằng văn bản từ người dùng. Không chạy. Hãy mô tả tác động và chờ phê duyệt." >&2; exit 2; }

# Recursive delete aimed at root, home, or wildcard
if printf '%s' "$cmd" | grep -E -q 'rm[[:space:]]+-[a-zA-Z]*[rR][a-zA-Z]*[[:space:]].*(^|[[:space:]])(/|~|\$HOME|\*)([[:space:]]|$)'; then block "xóa đệ quy diện rộng"; fi
# Destructive git
printf '%s' "$cmd" | grep -E -q 'git[[:space:]]+reset[[:space:]]+--hard' && block "git reset --hard"
printf '%s' "$cmd" | grep -E -q 'git[[:space:]]+clean[[:space:]]+-[a-zA-Z]*f' && block "git clean -f"
printf '%s' "$cmd" | grep -E -q 'git[[:space:]]+push.*(--force|[[:space:]]-f([[:space:]]|$))' && block "force push"
# Destructive SQL / database
printf '%s' "$cmd" | grep -E -i -q 'drop[[:space:]]+(table|database|schema)|truncate[[:space:]]+table|supabase[[:space:]]+db[[:space:]]+reset' && block "xóa/đặt lại cơ sở dữ liệu"
# Publishing and production deploy
printf '%s' "$cmd" | grep -E -q 'docker[[:space:]]+push|wrangler[[:space:]]+(deploy|publish)|vercel[[:space:]].*--prod|npm[[:space:]]+publish' && block "deploy/publish"

exit 0
