#!/usr/bin/env bash
# UserPromptSubmit hook: keyword-based hint for the work mode. Adds context only; never blocks.
set -u

prompt=$(cat | jq -r '.prompt // empty' 2>/dev/null)
p=$(printf '%s' "$prompt" | tr '[:upper:]' '[:lower:]')
hints=()

match() { printf '%s' "$p" | grep -E -q "$1" && hints+=("$2"); }

match 'thiết kế lại|redesign|làm lại giao diện|đổi giao diện|ui/ux' "3 UI/UX REDESIGN (giữ nguyên nghiệp vụ và dữ liệu)"
match 'lỗi|bug|fix|sửa lỗi|không chạy|crash|500|404' "4 BUG FIX (tái hiện trước khi sửa)"
match 'tối ưu|optimi|chậm|performance|tăng tốc|index' "5 OPTIMIZATION (đo trước, sửa sau)"
match 'thêm chức năng|bổ sung|feature|tính năng mới|nâng cấp chức năng' "6 FEATURE UPGRADE"
match 'kiểm tra tổng thể|audit|review toàn bộ|rà soát' "7 FULL AUDIT"
match 'deploy|triển khai|đưa lên|production|vận hành|release' "8 DEPLOYMENT (cần phê duyệt trước khi chạy lên production)"
match 'migrate|migration|chuyển sang|đổi nền tảng|đổi công nghệ' "9 MIGRATION (sao lưu dữ liệu và kế hoạch rollback)"
match 'bảo trì|maintenance|cập nhật phụ thuộc|nâng version|upgrade' "10 MAINTENANCE"
match 'xây dựng mới|dự án mới|từ đầu|new project|làm mới hoàn toàn' "1 NEW PROJECT"
match 'tiếp quản|dự án hiện có|dự án cũ|tiếp tục phát triển' "2 EXISTING PROJECT"

[ ${#hints[@]} -eq 0 ] && exit 0

list=$(printf '%s; ' "${hints[@]}")
jq -n --arg ctx "[Gợi ý chế độ từ từ khóa trong yêu cầu]: ${list%; }. Xác nhận với yêu cầu cụ thể trước khi chọn." \
  '{hookSpecificOutput:{hookEventName:"UserPromptSubmit",additionalContext:$ctx}}'
exit 0
