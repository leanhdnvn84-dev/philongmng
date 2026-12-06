# CLAUDE.md — Phi Long Building Management System

Quy định chung cho mọi Agent làm việc trong repo này. Đọc file này trước mọi thay đổi.

## 1. Dự án hiện tại (thực trạng, đã kiểm chứng)
- Stack: Next.js 14 (App Router) + TypeScript + Tailwind 3 + Supabase (`@supabase/supabase-js`).
- Đã có: layout, trang chủ kiểm tra kết nối, API `buildings` (CRUD, **chưa có xác thực**).
- Chưa có: 5 module còn lại (tenants, contracts, maintenance, equipment, users/roles), trang `/buildings`... (menu trỏ tới nhưng trả 404), xác thực, RBAC, audit log, test tự động.
- Kiểm chứng gần nhất: `npm run lint`, `npx tsc --noEmit`, `next build` (không cần env) đều pass. Docker build chưa kiểm chứng được (daemon không chạy trong môi trường).

## 2. Lệnh chuẩn
```bash
npm ci
npm run lint
npx tsc --noEmit
npm run build            # phải pass cả khi KHÔNG có biến môi trường
npm run dev
```
Bằng chứng báo "hoàn thành" = đầu ra thật của các lệnh trên (hoặc test/Playwright), không phải suy đoán.

## 3. Quy tắc cứng
1. **Không phá chức năng đang chạy.** Chỉ đổi phần được yêu cầu. Trước khi sửa file đang có: tạo git tag `backup/<topic>-<YYYYMMDD-HHMM>`. Không `git reset --hard`, không `git push --force`.
2. **Không xóa dữ liệu** (bảng, bản ghi, file người dùng). Xóa cần người dùng phê duyệt bằng văn bản.
3. **Secret**: không hardcode, không đọc/ghi `.env*`, không in giá trị khóa ra chat/log. `SUPABASE_SERVICE_ROLE_KEY` chỉ dùng phía server.
4. **Phê duyệt bắt buộc** trước: deploy production, thay đổi DNS/domain, lệnh tốn phí, thêm dịch vụ trả phí, nâng major version (ví dụ Next 14 → 16), xóa dữ liệu, đổi schema có mất dữ liệu.
5. **Một file – một Agent sở hữu** tại một thời điểm (xem bảng quyền trong `docs/AI_TEAM.md`). Agent khác muốn sửa phải ghi yêu cầu vào handoff.
6. **Không ghi tên model/định danh model** vào commit, PR, code, tài liệu trong repo.
7. **Commit/push** chỉ khi người dùng yêu cầu; push chỉ lên nhánh được chỉ định.
8. Mọi báo cáo phải phân loại rõ: **Đã làm (có bằng chứng) / Chưa làm / Không thể làm (lý do)**.

## 4. Quy trình
Tiếp nhận → Phân tích (business-analyst) → Kiến trúc (software-architect) → Thiết kế UI/UX → Database/API → Lập trình → Kiểm thử (qa-tester) → Bảo mật (security-engineer) → Hiệu năng → Code review (code-reviewer, độc lập) → Triển khai (devops/cloudflare, cần phê duyệt) → Bàn giao (documentation-agent).

Trạng thái công việc ghi tại `docs/TASKS.md`; handoff giữa Agent ghi tại `.claude/team/handoffs/<task-id>.md`.

## 5. Tài liệu chuẩn (`docs/`)
ARCHITECTURE.md · DESIGN_SYSTEM.md · DATABASE.md · API.md · SECURITY.md · TESTING.md · DEPLOYMENT.md · TASKS.md · CHANGELOG.md · PROJECT_STATUS.md. Sơ đồ đội: `docs/AI_TEAM.md`.
Không ghi đè tài liệu có sẵn (README.md, SETUP_INSTRUCTIONS.md) nếu chưa đọc và đối chiếu.
