#!/usr/bin/env bash
# SessionStart hook: detect project state, suggest a work mode, ensure per-project memory exists.
# Never overwrites existing memory files. Output is JSON additionalContext for Claude Code.
set -u

input=$(cat)
cwd=$(printf '%s' "$input" | jq -r '.cwd // empty' 2>/dev/null)
[ -z "$cwd" ] && cwd=$PWD
cd "$cwd" 2>/dev/null || exit 0

root=$(git rev-parse --show-toplevel 2>/dev/null || pwd)
slug="$(basename "$root")-$(printf '%s' "$root" | sha256sum | cut -c1-8)"
mem="$HOME/.claude/memory/$slug"
mkdir -p "$mem"

for f in BUSINESS TECH DECISIONS; do
  if [ ! -f "$mem/$f.md" ]; then
    printf '# %s\n\nProject slug: %s\nRepo path: %s\n\nGhi thông tin đã xác minh kèm nguồn và ngày. Không ghi thông tin dự án khác.\n' \
      "$f" "$slug" "$root" > "$mem/$f.md"
  fi
done

code_files=$(find "$root" \( -name node_modules -o -name .git -o -name .next -o -name dist \) -prune -o -type f \
  \( -name '*.ts' -o -name '*.tsx' -o -name '*.js' -o -name '*.jsx' -o -name '*.py' -o -name '*.go' \
     -o -name '*.java' -o -name '*.php' -o -name '*.vue' -o -name '*.dart' -o -name '*.swift' -o -name '*.kt' \) \
  -print 2>/dev/null | head -n 2000 | wc -l)
commits=$(git -C "$root" rev-list --count HEAD 2>/dev/null || echo 0)
has_claude_md=$([ -f "$root/CLAUDE.md" ] && echo yes || echo no)
dirty=$(git -C "$root" status --porcelain 2>/dev/null | wc -l)

if [ "$code_files" -eq 0 ]; then
  state="trống hoặc chưa có mã nguồn"; suggested="1 NEW PROJECT"
else
  state="đã có mã nguồn ($code_files file, $commits commit)"; suggested="2 EXISTING PROJECT (bắt buộc kiểm tra hiện trạng và sao lưu trước khi sửa)"
fi

msg="[Chế độ dự án] Đường dẫn: $root | Trạng thái: $state | Thay đổi chưa commit: $dirty | CLAUDE.md dự án: $has_claude_md | Bộ nhớ: $mem | Gợi ý: chế độ $suggested. Chọn chế độ theo yêu cầu cụ thể của người dùng (xem ~/.claude/CLAUDE.md mục 1)."

jq -n --arg ctx "$msg" '{hookSpecificOutput:{hookEventName:"SessionStart",additionalContext:$ctx}}'
exit 0
