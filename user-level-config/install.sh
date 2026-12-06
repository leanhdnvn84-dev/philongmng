#!/usr/bin/env bash
# Install user-level Claude Code config into ~/.claude WITHOUT overwriting anything.
# - Missing target      -> copied
# - Identical target    -> skipped
# - Different target    -> written next to it as <file>.new, and reported (you merge by hand)
set -eu
SRC="$(cd "$(dirname "$0")" && pwd)"
DST="${CLAUDE_HOME:-$HOME/.claude}"
command -v jq >/dev/null || { echo "Cần jq (apt-get install jq / brew install jq)"; exit 1; }

install_one() {
  local rel="$1" src="$SRC/$1" dst="$DST/$1"
  mkdir -p "$(dirname "$dst")"
  if [ ! -e "$dst" ]; then cp -p "$src" "$dst"; echo "CREATED  $dst"
  elif cmp -s "$src" "$dst"; then echo "SKIPPED  $dst (đã giống)"
  else cp -p "$src" "$dst.new"; echo "CONFLICT $dst đã tồn tại khác bản mẫu -> ghi $dst.new, hãy gộp thủ công"
  fi
}

jq empty "$SRC/settings.json"
install_one CLAUDE.md
install_one settings.json
for f in "$SRC"/hooks/*.sh; do install_one "hooks/$(basename "$f")"; chmod +x "$DST/hooks/$(basename "$f")"; done
for d in "$SRC"/skills/*/; do for f in "$d"SKILL.md; do install_one "skills/$(basename "$d")/SKILL.md"; done; done
for f in "$SRC"/agents/*.md; do install_one "agents/$(basename "$f")"; done
echo "Xong. Kiểm tra: ls $DST/agents | wc -l  (kỳ vọng 20)"
