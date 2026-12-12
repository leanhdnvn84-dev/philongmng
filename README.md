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
   Mã QR **không** xác nhận tiền đã về. Khi bật SePay, mỗi khoản tiền vào tài khoản công ty được báo về hệ thống:
   khoản có mã việc tự khớp vào việc, khoản không có mã nằm ở tab **Tiền vào** để văn phòng gắn tay (bắt buộc ghi lý do).
   Văn phòng vẫn là người bấm "Xác nhận đã nhận tiền"; khi SePay bật, chọn "chuyển khoản" mà tiền chưa về đủ thì phải ghi lý do.
   Nếu số tiền khác báo giá thì bắt buộc ghi lý do.
8. Trong hạn bảo hành, khách bấm "Báo lỗi bảo hành": tạo việc mới, giá 0 đ. Nếu lỗi không thuộc bảo hành thì văn phòng gửi báo giá mới.

## Tiền mặt thợ giữ
Thợ ghi số tiền mặt đã thu khi hoàn thành việc. Tab **Tiền mặt thợ** cho thấy mỗi thợ đang giữ bao nhiêu
(đã thu − đã nộp). Khi thợ nộp tiền, văn phòng bấm "Đã nhận tiền từ thợ" (không được nhận quá số đang giữ).
Thợ thấy số đang giữ trên app. Nếu thợ ghi sai, văn phòng sửa trong việc (bắt buộc ghi lý do, có nhật ký).

## Hợp đồng bảo trì định kỳ
Tab **Hợp đồng** (chỉ chủ thêm/sửa vì có giá): khách, nội dung mỗi lần, chu kỳ (tháng), giá mỗi lần (0 = trả trước),
lần tới, ngày hết hợp đồng. Mỗi sáng 7:12 (giờ VN) hệ thống tự tạo việc cho hợp đồng sắp đến hạn (mặc định trước 3 ngày),
việc đã có giá theo hợp đồng và coi như khách đã duyệt; văn phòng chỉ cần mời thợ. Nếu lần trước chưa xong thì không tạo
thêm, báo Telegram. Có nút "Tạo việc đến hạn ngay" để chạy tay.

## Tài khoản nhận chuyển khoản
Chủ cài trong Văn phòng → Dịch vụ & cài đặt: ngân hàng, số tài khoản, tên chủ tài khoản.
Mỗi lần đổi đều ghi nhật ký và báo vào nhóm Telegram văn phòng (chống bị đổi tài khoản để chiếm tiền).
Mã QR được vẽ ngay trên máy người xem (`public/vendor/qrcode.js`, giấy phép MIT), không gửi dữ liệu ra dịch vụ ngoài.

## Tự động đối soát chuyển khoản (SePay)
1. Đăng ký SePay, liên kết tài khoản ngân hàng nhận tiền của công ty (đúng tài khoản đã cài ở trên).
2. Trong SePay → Webhooks: sự kiện "Có tiền vào", URL `https://<tên-miền>/api/bank/sepay`, xác thực **API Key**,
   tiền tố mã thanh toán `PL`. Tạo một khoá dài ngẫu nhiên.
3. `npx wrangler secret put SEPAY_API_KEY` với đúng khoá đó.
4. Dùng nút "Gửi thử" trong SePay, rồi chuyển thử 2.000 đ với nội dung là mã một việc để kiểm tra.
Hệ thống chống ghi trùng khi SePay gửi lại, bỏ qua tiền ra, đánh dấu chưa khớp nếu tiền vào tài khoản khác, việc đã huỷ
(cần hoàn tiền) hoặc không có mã việc, và báo Telegram nếu khách trả vào việc đã đóng (có thể trả hai lần).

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

## Đưa lên Cloudflare
`bash scripts/deploy.sh` làm hết, chạy lại nhiều lần không sao: chạy kiểm thử, tạo cơ sở dữ liệu D1 `philong` và kho ảnh
R2 `philong-photos` nếu chưa có, chạy migration, deploy, và tạo `SETUP_KEY` (in ra một lần).
Cần khoá Cloudflare API (quyền Workers Scripts, D1, Workers R2 Storage: Edit; Account Settings: Read) trong
`CLOUDFLARE_API_TOKEN`. Nếu khoá có nhiều tài khoản thì đặt thêm `CLOUDFLARE_ACCOUNT_ID`.
R2 phải được bật trong tài khoản Cloudflare (Dashboard → R2, lần đầu Cloudflare đòi thẻ thanh toán dù dùng gói miễn phí).

Sau khi deploy: mở `/khoi-tao`, nhập `SETUP_KEY` để tạo tài khoản chủ (chỉ được một lần), rồi vào `/van-phong`.
Tuỳ chọn: `npx wrangler secret put TELEGRAM_BOT_TOKEN`, `TELEGRAM_CHAT_ID`, `SEPAY_API_KEY`.

Deploy tự động bằng GitHub Actions (`.github/workflows/deploy.yml`): mỗi lần push lên `main` hoặc nhánh
`claude/festive-meitner-86v98e`, Actions chạy kiểm thử, migration rồi deploy Worker `philong-service`.
Cần secret `CLOUDFLARE_API_TOKEN` trong GitHub (Settings → Secrets and variables → Actions). Actions không tạo
`SETUP_KEY` (log có thể công khai): đặt một lần bằng tay, trên Dashboard (Worker `philong-service` → Settings →
Variables and Secrets, kiểu Secret) hoặc `npx wrangler secret put SETUP_KEY --name philong-service`.
D1 `philong` và R2 `philong-photos` phải có sẵn (tạo bằng `scripts/deploy.sh` hoặc trên Dashboard).

## Chưa có trong bản này
Tự đóng việc khi đủ tiền (hiện vẫn cần người bấm), hoàn tiền, nhắc khách gia hạn hợp đồng, báo cáo doanh thu, app Android chạy ngầm, bản đồ trực tiếp, hợp đồng bảo trì định kỳ, kho vật tư, hoá đơn VAT, gửi SMS/Zalo tự động.
Thiết kế dữ liệu quản lý toà nhà (bản Next.js cũ) giữ ở `docs/legacy/` để tham khảo.
