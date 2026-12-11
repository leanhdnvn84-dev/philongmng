# Phi Long Service

Quản lý việc sửa chữa cho khách bên ngoài, từ lúc khách gửi yêu cầu đến lúc thu tiền và bảo hành.
Chạy trên Cloudflare (Worker + D1 + R2), cùng kiểu với app camnow. Bản thiết kế:
`docs/superpowers/specs/2026-12-11-phi-long-service-design.md`.

## Các trang
| Đường dẫn | Ai dùng | Làm gì |
|---|---|---|
| `/` | Khách | Gửi yêu cầu sửa chữa (kèm ảnh, vị trí), nhận link theo dõi riêng |
| `/theo-doi#<mã>` | Khách | Xem tình trạng, duyệt hoặc từ chối báo giá, xem ảnh trước/sau, báo lỗi bảo hành, huỷ |
| `/van-phong` | Văn phòng, chủ | Danh sách việc, báo giá, mời thợ, ghi nhận khách đồng ý qua điện thoại, thu tiền, nhân viên, dịch vụ, nhật ký |
| `/tho` | Thợ (điện thoại) | Nhận/từ chối việc (có đếm giờ), đến nơi, ảnh trước, bắt đầu, vật tư, báo giá phát sinh, ảnh sau, khách ký, hoàn thành |

## Quy trình một việc
1. Khách gửi trên web, hoặc văn phòng nhập khi khách gọi điện (rồi gửi link theo dõi cho khách qua Zalo/SMS).
2. Văn phòng (hoặc thợ tại chỗ) gửi báo giá. Tổng tiền do máy chủ tính từ các dòng, không lấy từ trình duyệt.
3. Khách duyệt trên link. Nếu khách đồng ý qua điện thoại, văn phòng ghi nhận và bắt buộc ghi chú (có trong nhật ký).
4. Văn phòng mời một thợ. Thợ có 10 phút (chỉnh được) để nhận, quá giờ thì lời mời hết hạn.
5. Thợ chỉ **bắt đầu** được khi báo giá đã duyệt và có ít nhất 1 ảnh trước.
   Nếu phát sinh, thợ gửi báo giá mới; phải chờ khách duyệt lại mới hoàn thành được.
6. Thợ chỉ **hoàn thành** được khi có ảnh sau và chữ ký của khách. Ngày hết bảo hành lấy theo dịch vụ.
7. Khách trả tiền mặt cho thợ (thợ ghi số tiền) hoặc quét mã **VietQR** (trên trang theo dõi hoặc máy của thợ).
   Mã điền sẵn tài khoản công ty, số tiền còn lại và nội dung là mã việc (ví dụ `PL00012`).
   Mã QR **không** xác nhận tiền đã về: văn phòng xem sao kê, thấy đúng khoản đó rồi mới bấm "Xác nhận đã nhận tiền".
   Nếu số tiền khác báo giá thì bắt buộc ghi lý do.
8. Trong hạn bảo hành, khách bấm "Báo lỗi bảo hành": tạo việc mới, giá 0 đ. Nếu lỗi không thuộc bảo hành thì văn phòng gửi báo giá mới.

## Tài khoản nhận chuyển khoản
Chủ cài trong Văn phòng → Dịch vụ & cài đặt: ngân hàng, số tài khoản, tên chủ tài khoản.
Mỗi lần đổi đều ghi nhật ký và báo vào nhóm Telegram văn phòng (chống bị đổi tài khoản để chiếm tiền).
Mã QR được vẽ ngay trên máy người xem (`public/vendor/qrcode.js`, giấy phép MIT), không gửi dữ liệu ra dịch vụ ngoài.

## Chạy thử trên máy
```bash
npm install
echo 'SETUP_KEY=chon-mot-chuoi-bi-mat' > .dev.vars
npm run dev                     # http://localhost:8787
# tạo tài khoản chủ đầu tiên (chỉ chạy được khi chưa có nhân viên nào):
curl -X POST localhost:8787/api/auth/setup -H 'content-type: application/json' \
  -d '{"key":"chon-mot-chuoi-bi-mat","name":"Tên chủ","phone":"09xxxxxxxx","password":"mat-khau-dai"}'
```

## Kiểm thử
`npm test` chạy bộ kiểm thử API trên SQLite trong bộ nhớ (cần Node 22 trở lên) và kiểm tra cú pháp JS của trình duyệt.

## Đưa lên Cloudflare (chủ làm một lần)
1. `npx wrangler login`
2. `npx wrangler d1 create philong`, rồi chép `database_id` vào `wrangler.toml`.
3. `npx wrangler r2 bucket create philong-photos`
4. Khai báo secret: `npx wrangler secret put SETUP_KEY`. Muốn nhận báo qua Telegram thì thêm `TELEGRAM_BOT_TOKEN` và `TELEGRAM_CHAT_ID` (id nhóm văn phòng).
5. `npm run deploy` (chạy migration rồi deploy), sau đó gọi `/api/auth/setup` như trên để tạo tài khoản chủ.

## Chưa có trong bản này
Tự động xác nhận chuyển khoản (cần dịch vụ đọc sao kê như SePay/Casso/PayOS), app Android chạy ngầm, bản đồ trực tiếp, hợp đồng bảo trì định kỳ, kho vật tư, hoá đơn VAT, gửi SMS/Zalo tự động.
Thiết kế dữ liệu quản lý toà nhà (bản Next.js cũ) giữ ở `docs/legacy/` để tham khảo.
