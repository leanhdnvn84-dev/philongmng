# Triển khai — Phi Long Building Management System

## Trạng thái
Chưa triển khai production. Repo không có đích triển khai, domain, tài khoản hạ tầng hay phê duyệt bằng văn bản. Xem `docs/PROJECT_STATUS.md`.

## Điều kiện trước khi triển khai
1. Phê duyệt bằng văn bản: đích triển khai, người duyệt, thời điểm.
2. Xoay JWT service role đã lộ; cập nhật biến môi trường trên nền tảng đích.
3. Có xác thực và phân quyền cho API `buildings` (hiện chưa có).
4. Các route trong menu tồn tại hoặc menu được ẩn.
5. Lint, tsc, build (có và không có env) pass trên đúng commit sẽ triển khai.
6. Image Docker build được (cần Docker daemon). Healthcheck trong `docker-compose.yml` dùng `curl`; cần kiểm tra curl có trong `node:18-alpine` hay không, hoặc đổi sang `wget`.

## Lệnh kiểm tra trước khi triển khai
```bash
npm ci
npx next lint
npx tsc --noEmit
npm run build
docker build -t phi-long-building:<tag> .     # cần daemon Docker
```

## Biến môi trường (chỉ tên, không ghi giá trị)
- `NEXT_PUBLIC_SUPABASE_URL`: dùng cả lúc build và runtime.
- `NEXT_PUBLIC_SUPABASE_ANON_KEY`: công khai, vẫn đặt trên nền tảng.
- `SUPABASE_SERVICE_ROLE_KEY`: chỉ runtime phía server. Không đưa vào build arg hay image.

## Rollback
- Ứng dụng: triển khai lại tag trước đó (tag đặt theo commit).
- Dữ liệu: repo này chưa áp dụng migration nào. Khi có, mỗi migration phải kèm file rollback.

## Lệnh bị chặn cho đến khi có phê duyệt bằng văn bản
Đẩy image registry, deploy Workers/Pages, deploy production trên Vercel, reset database Supabase, publish npm. Hook bash-guard ở `~/.claude` chặn các lệnh này.

## Ghi chú Cloudflare
Chưa có domain hay zone trong repo. Chưa có cấu hình DNS/SSL. Cần thông tin từ người dùng trước khi lập kế hoạch.
