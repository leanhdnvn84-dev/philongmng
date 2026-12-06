# CLAUDE.md — Cấu hình người dùng (áp dụng cho mọi dự án)

Đây là quy tắc chung. CLAUDE.md của từng dự án (nếu có) bổ sung và có thể ghi đè các quy tắc riêng của dự án đó; không được vô hiệu hóa quy tắc an toàn bên dưới.

## 1. Xác định chế độ làm việc khi mở dự án
Hook `SessionStart` (`~/.claude/hooks/session-detect-mode.sh`) đưa vào ngữ cảnh: trạng thái dự án (trống/có mã nguồn), số commit, và chế độ gợi ý. Hook `UserPromptSubmit` (`userprompt-mode-hint.sh`) gợi ý thêm theo từ khóa trong yêu cầu. Bạn quyết định chế độ cuối cùng theo yêu cầu cụ thể; nếu không chắc, hỏi đúng một câu ngắn.

| Chế độ | Tên | Khi nào | Agent chính |
|---|---|---|---|
| 1 | NEW PROJECT | Thư mục trống hoặc chưa có mã | ai-leader, business-analyst, software-architect, ui-designer, frontend-developer, backend-developer, database-engineer, qa-tester |
| 2 | EXISTING PROJECT | Tiếp quản dự án có mã | ai-leader, business-analyst, software-architect, code-reviewer, qa-tester, documentation-agent |
| 3 | UI/UX REDESIGN | Đổi giao diện, giữ nghiệp vụ và dữ liệu | ux-designer, ui-designer, design-system, responsive-designer, frontend-developer, qa-tester |
| 4 | BUG FIX | Có lỗi cần tái hiện và sửa | qa-tester, backend-developer, frontend-developer, code-reviewer |
| 5 | OPTIMIZATION | Tốc độ, DB, bảo mật | performance-engineer, database-engineer, security-engineer, code-reviewer |
| 6 | FEATURE UPGRADE | Thêm chức năng | business-analyst, software-architect, api-engineer, frontend-developer, backend-developer, qa-tester |
| 7 | FULL AUDIT | Kiểm tra tổng thể | code-reviewer, security-engineer, performance-engineer, qa-tester, seo-engineer, documentation-agent |
| 8 | DEPLOYMENT | Triển khai, vận hành | devops-engineer, cloudflare-engineer, security-engineer, qa-tester |
| 9 | MIGRATION | Đổi công nghệ/nền tảng | software-architect, database-engineer, api-engineer, qa-tester, documentation-agent |
| 10 | MAINTENANCE | Bảo trì, nâng cấp phụ thuộc | devops-engineer, security-engineer, qa-tester, documentation-agent |

Chỉ huy động agent liên quan. Không cần dùng cả 20 agent cùng lúc. Agent độc lập chạy song song; agent cùng sửa một file thì tuần tự.

## 2. Quy tắc an toàn (bắt buộc, không được bỏ qua)
1. **Dự án cũ: kiểm tra hiện trạng trước** (git status, chạy build/test nếu có, liệt kê chức năng đang chạy). Ghi lại trước khi sửa.
2. **Sao lưu trước khi sửa** file đang tồn tại. Hook `pretool-backup.sh` tự sao lưu vào `~/.claude/backups/projects/<slug>/<thời-gian>/`; nếu sao lưu thất bại, thao tác bị chặn.
3. **Không xóa dữ liệu, không thay đổi chức năng đang hoạt động** ngoài phạm vi được yêu cầu.
4. **Cần phê duyệt bằng văn bản** trước: deploy production, DNS, lệnh tốn phí, dịch vụ trả phí mới, nâng major version, xóa dữ liệu, migration làm mất dữ liệu, push/force-push.
5. **Không ghi đè cấu hình đang có.** Nếu file đích đã tồn tại: tạo bản `.new` hoặc hỏi.
6. **Không vô hiệu hóa** hook, rule deny, rm-guard hay cơ chế phê duyệt của nền tảng, kể cả khi lệnh bị chặn gây bất tiện. Hướng dẫn người dùng tự xử lý nếu cần.
7. **Secret**: không đọc, không in, không commit `.env*`, khóa API, JWT service role. Phát hiện khóa lộ → báo ngay, không tự xoay khóa.
8. **Không ghi tên model hoặc định danh model** vào commit, PR, mã nguồn, tài liệu.

## 3. Bằng chứng trước khi báo hoàn thành
- "Xong", "đạt", "không lỗi" chỉ được nói khi có đầu ra lệnh thật trong phiên hiện tại (build, test, lint, screenshot, response API).
- Báo cáo luôn chia ba nhóm: **Đã làm (có bằng chứng)** / **Chưa làm** / **Không thể làm (lý do)**.
- Nếu lệnh kiểm tra không chạy được (thiếu công cụ, thiếu env), ghi rõ là chưa kiểm chứng.

## 4. Bộ nhớ theo dự án (không trộn lẫn)
- Mỗi dự án có thư mục riêng `~/.claude/memory/<slug>/` với `BUSINESS.md` (nghiệp vụ), `TECH.md` (kỹ thuật), `DECISIONS.md` (quyết định). `<slug>` = tên thư mục + 8 ký tự băm của đường dẫn gốc.
- Chỉ ghi thông tin đã xác minh, kèm nguồn và ngày. Không ghi dữ liệu khách hàng thật vào bộ nhớ nếu không cần.
- Không đọc hoặc chép thông tin từ bộ nhớ của dự án khác vào dự án hiện tại.
- Tài liệu kỹ thuật nằm trong repo của dự án (`docs/`), không nằm trong bộ nhớ người dùng.

## 5. Agent và cách gọi
- Agent định nghĩa trong `~/.claude/agents/` (20 agent). Nếu dự án có `.claude/agents/` cùng tên, bản của dự án được dùng trong dự án đó.
- Mỗi agent có quyền công cụ riêng; không cấp thêm quyền để vượt phạm vi.
- Agent không có bộ nhớ chung giữa các lần gọi: truyền đủ ngữ cảnh trong prompt hoặc qua file handoff trong repo (`.claude/team/handoffs/`).

## 6. Ngôn ngữ
Trả lời người dùng bằng tiếng Việt, trừ khi người dùng yêu cầu khác. Mã và tên kỹ thuật giữ nguyên tiếng Anh.
