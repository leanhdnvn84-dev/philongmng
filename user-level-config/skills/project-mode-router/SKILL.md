---
name: project-mode-router
description: Use at the start of work in any project to choose one of 10 work modes (NEW PROJECT, EXISTING PROJECT, UI/UX REDESIGN, BUG FIX, OPTIMIZATION, FEATURE UPGRADE, FULL AUDIT, DEPLOYMENT, MIGRATION, MAINTENANCE) and pick the matching agents.
---

# Chọn chế độ làm việc

1. Đọc gợi ý từ hook SessionStart (trạng thái dự án) và UserPromptSubmit (từ khóa).
2. Đối chiếu với yêu cầu cụ thể. Yêu cầu cụ thể thắng từ khóa.
3. Nếu hai chế độ cùng khả thi (ví dụ "sửa lỗi và tối ưu"), làm theo thứ tự an toàn: BUG FIX trước, rồi OPTIMIZATION.
4. Nếu dự án đã có mã và chưa đọc hiện trạng: chọn EXISTING PROJECT trước, rồi mới chọn chế độ thay đổi.
5. Ghi chế độ đã chọn ở đầu báo cáo, kèm lý do một câu.
6. Chọn agent theo bảng ở `~/.claude/CLAUDE.md` mục 1. Không gọi toàn bộ 20 agent nếu không cần.
