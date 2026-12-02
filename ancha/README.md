# An cha 安茶 · đặt món và giao hàng

Kênh bán riêng của An cha (Toul Tompoung, Phnom Penh): khách đặt tự lấy hoặc giao, quầy làm đơn, người giao của quán đi giao, chủ quán quản trị.

| Trang | Đường dẫn | Đăng nhập |
|---|---|---|
| Khách đặt món (điện thoại) | `/` | không cần; mỗi đơn có token bí mật lưu trên máy khách |
| Bảng quầy (tablet) | `/store` | Cloudflare Access |
| Quản trị | `/admin` | Cloudflare Access, vai trò chủ quán / quản lý |
| Người giao | `/rider` | số điện thoại + PIN 6 số do chủ quán cấp |
| Chính sách, điều khoản | `/privacy`, `/terms` | công khai |

Production: https://camnow.leanhdnvn84.workers.dev · Staging: https://camnow-staging.leanhdnvn84.workers.dev

## Kiến trúc
- **Cloudflare Worker** (`worker/entry.js`, `worker/api.js`): toàn bộ API và trang tĩnh (nhúng vào bản build bằng `worker/build.py`).
- **D1** (SQLite, vùng APAC): `d1/schema.sql`, `d1/seed.sql`, migration trong `d1/migrations/` (chạy theo thứ tự).
- **R2** `ancha-media`: ảnh món, icon.
- **Cloudflare Access**: bảo vệ `/store*`, `/api/store/*`, `/admin*`, `/api/admin/*`.
- **Turnstile**: chống bot khi đặt đơn. **Rate limit bindings**: chỉ đếm việc dò mã khuyến mãi, tra đơn sai, đặt đơn, đăng nhập người giao, tra địa chỉ (khách dùng chung IP nhà mạng nên không đếm thao tác bình thường).
- Bản đồ: Leaflet tự host trong `app/vendor/`, nền và tra địa chỉ OpenStreetMap (đổi nhà cung cấp ở `app/js/config.js`).

## Bí mật (không bao giờ nằm trong repo)
Đặt bằng Cloudflare secrets API cho từng Worker: `TURNSTILE_SECRET`, `ORDER_TOKEN_SECRET` (khoá ký token đơn; đổi khoá làm mọi link theo dõi cũ hết hiệu lực).
Staging còn có `ENVIRONMENT=staging` và `ACCESS_TEST_JWKS` để test ký vé Access giả: **tuyệt đối không đặt ở production**. `scripts/deploy.sh production` từ chối nếu thấy hai biến này.

## Test
```bash
worker/tests/run.sh
```
Chạy kiểm tra cú pháp các file JS giao diện và ~180 bài test API trên bản D1 giả lập (Node 22+). E2E trình duyệt (Playwright) trong `e2e/`, chạy với staging và khoá ký Access test (không nằm trong repo).

## Deploy
```bash
scripts/deploy.sh staging
```
```bash
scripts/deploy.sh production
```
Script chạy test trước, kiểm tra cấu hình, build rồi tải lên. Cần `CLOUDFLARE_API_TOKEN` có quyền Workers Scripts:Edit.

Migration database chạy tay qua D1 API hoặc wrangler, **trước** khi deploy code cần cột mới. Trước khi migrate production: lấy mốc Time Travel để có thể khôi phục.

## Việc chủ quán phải xác nhận
- Bảng giá 50 món: admin → Menu đồ uống → “Tải bảng giá để duyệt”.
- Vị trí cửa hàng trên bản đồ: admin → Cài đặt giao hàng.
- Giờ mở cửa (web 08:00–22:00, GrabFood 08:30–20:30).
- Nội dung `/privacy` và `/terms` nên được luật sư địa phương xem lại; cần bản tiếng Khmer.
