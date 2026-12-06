# Trạng thái dự án — Phi Long Building Management System

Cập nhật: 2026-12-06. Mọi mục "Đã làm" có lệnh kiểm chứng trong phiên này.

## Đã làm (có bằng chứng)
- `npm ci` cài sạch: thành công.
- `npx next lint`: không cảnh báo, không lỗi (ESLint `next/core-web-vitals`).
- `npx tsc --noEmit`: exit 0.
- `next build` KHÔNG có biến môi trường: exit 0 (Supabase client khởi tạo lazy).
- `next start` không có env: `/` trả 200; `/api/buildings` và `/api/buildings/x` trả 400 kèm thông báo thiếu biến môi trường.
- Repo: working tree sạch; `HEAD` = `origin/claude/eloquent-fermat-c90x6o` (`3d27940`).

## Chưa làm
- Các route `/buildings`, `/tenants`, `/contracts`, `/maintenance`, `/equipment`, `/reports` trả 404 (menu và trang chủ đang trỏ tới). Đã kiểm chứng bằng HTTP.
- Module tenants, contracts, maintenance, equipment, users/roles: chưa có.
- Xác thực (Supabase Auth), RBAC, audit log: chưa có. API `buildings` không kiểm tra phiên và dùng service role cho mọi request.
- RLS: nhiều bảng chưa bật; `buildings` và `contracts` cho mọi người dùng đã đăng nhập đọc toàn bộ.
- Kiểm thử tự động (unit, e2e): chưa có.
- Xoay khóa: JWT service role trong `.env.local.example` (commit `5a5abfd`) vẫn còn trong lịch sử git; chưa xoay.
- Nâng Next.js: `npm audit` báo 5 lỗ hổng (1 critical, 3 high, 1 moderate) trong Next 14 và phụ thuộc; bản sửa nằm ở Next 16 (breaking, cần phê duyệt).

## Không thể làm (hiện tại)
- Build Docker image: daemon Docker không chạy trong môi trường này.
- Deploy production: chưa có đích (Vercel, VPS ZoneCloud, Cloudflare), domain, tài khoản, và phê duyệt bằng văn bản.
- Kiểm thử trên Chrome/Edge/Safari/Firefox/Cốc Cốc: chưa có môi trường.
