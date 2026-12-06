#!/usr/bin/env bash
# PreToolUse hook for Edit|Write|MultiEdit: back up an existing file before it is changed.
# If the backup fails, the change is BLOCKED (exit 2). Files that do not exist yet are not backed up.
set -u

input=$(cat)
file=$(printf '%s' "$input" | jq -r '.tool_input.file_path // empty' 2>/dev/null)
[ -z "$file" ] && exit 0
[ -f "$file" ] || exit 0

cwd=$(printf '%s' "$input" | jq -r '.cwd // empty' 2>/dev/null)
[ -z "$cwd" ] && cwd=$PWD
root=$(cd "$cwd" 2>/dev/null && git rev-parse --show-toplevel 2>/dev/null || echo "$cwd")
slug="$(basename "$root")-$(printf '%s' "$root" | sha256sum | cut -c1-8)"

case "$file" in
  "$root"/*) rel=${file#"$root"/} ;;
  *) rel="_external/$(basename "$file")" ;;
esac

stamp=$(date +%Y%m%d-%H%M%S)
dest="$HOME/.claude/backups/projects/$slug/$stamp/$rel"

if ! mkdir -p "$(dirname "$dest")" || ! cp -p -- "$file" "$dest"; then
  echo "BLOCKED: không sao lưu được '$file' vào '$dest'. Không sửa file khi chưa có bản sao lưu." >&2
  exit 2
fi
exit 0
