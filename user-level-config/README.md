# Cấu hình Claude Code cấp người dùng

Dùng chung cho mọi dự án trên máy. Nguồn nằm trong repo này; máy của bạn cài bằng `install.sh`.

## Cài đặt trên máy bạn
```bash
cd <đường-dẫn-repo>/user-level-config
./install.sh          # cần jq
```
Installer KHÔNG ghi đè: file chưa có → tạo; file giống → bỏ qua; file khác → tạo `<tên>.new` để bạn gộp tay.
Đặt `CLAUDE_HOME=/duong/dan` để cài vào thư mục khác.

## Nội dung
| Thành phần | Đường dẫn sau cài | Vai trò |
|---|---|---|
| Quy tắc chung | `~/.claude/CLAUDE.md` | 10 chế độ, quy tắc an toàn, bằng chứng, bộ nhớ theo dự án |
| Quyền và hook | `~/.claude/settings.json` | Chặn đọc `.env*`, gắn 4 hook |
| 20 Agent | `~/.claude/agents/*.md` | Cùng tên với agent của repo; bản trong dự án ghi đè bản người dùng trong dự án đó |
| 4 Skill | `~/.claude/skills/{project-mode-router,safe-change-backup,project-memory,verification-evidence}` | Quy trình tái sử dụng |
| Hook SessionStart | `hooks/session-detect-mode.sh` | Nhận diện trạng thái dự án, gợi ý chế độ, tạo bộ nhớ dự án (không ghi đè) |
| Hook UserPromptSubmit | `hooks/userprompt-mode-hint.sh` | Gợi ý chế độ theo từ khóa, không chặn |
| Hook PreToolUse (Edit/Write) | `hooks/pretool-backup.sh` | Sao lưu file trước khi sửa; sao lưu lỗi thì CHẶN thao tác |
| Hook PreToolUse (Bash) | `hooks/pretool-bash-guard.sh` | Chặn lệnh phá hủy (xóa đệ quy diện rộng, reset --hard, force push, DROP/TRUNCATE, deploy/publish) |

## Phân tách dữ liệu giữa các dự án
- Bộ nhớ: `~/.claude/memory/<slug>/` (slug = tên thư mục + 8 ký tự băm đường dẫn gốc).
- Sao lưu: `~/.claude/backups/projects/<slug>/<thời-gian>/`.
- Tài liệu kỹ thuật: nằm trong repo từng dự án (`docs/`).

## Giới hạn đã biết
- Các hook chạy lệnh shell trên máy bạn. Đã kiểm tra bằng dữ liệu mô phỏng trong container, chưa kiểm tra trên máy thật (macOS/Windows). Cần `jq` và `bash`.
- Hook bash-guard dựa trên regex; có thể bỏ sót cách viết lệnh lạ. Nó bổ sung cho quyền và rm-guard của Claude Code, không thay thế.
- Hook không nhận diện được ý định của người dùng; chế độ cuối cùng do Claude quyết định theo yêu cầu.
- Agent cấp người dùng chỉ được nạp khi Claude Code khởi động phiên mới. Sau khi cài, mở phiên mới.
