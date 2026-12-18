# PHI LONG HR trên Cloudflare (Workers + D1 + R2)

Đợt 0–1 của kế hoạch `docs/cloudflare/KE-HOACH-CHUYEN-DOI.md`.

## Cách hoạt động

- **Code.gs chạy nguyên bản** trên Workers, không sửa tay. `scripts/build.mjs` đọc `versions/R73-lich-su/Code.gs` và sinh ra `gen/code.mjs`. Các dịch vụ Apps Script (SpreadsheetApp, DriveApp, PropertiesService, LockService, MailApp…) được thay bằng lớp tương thích trong `src/runtime.js`:
  - **Sheets → D1.** Mỗi lần gọi, Worker tải dữ liệu vào bộ nhớ, chạy hàm của Code.gs, rồi ghi phần thay đổi về D1 trong **một giao dịch có kiểm tra phiên bản**. Nếu có người vừa sửa cùng dòng thì chạy lại, nên không còn ghi đè dòng như khi dùng `getLastRow()+1`.
  - **Drive → R2.** Tệp chỉ mở được qua `/files/<id>` khi đã đăng nhập (cookie HttpOnly), không còn chia sẻ công khai.
  - **Script Properties → bảng `props`.** Phiên đăng nhập không còn bị giới hạn 500 KB.
  - **Email: tạm tắt** (đã chốt). Thư được lưu vào bảng `mail_outbox` để gửi sau khi có dịch vụ email.
  - **Giờ Việt Nam.** Workers chạy theo UTC, nên `src/vndate.js` giả lập múi giờ UTC+7 cho Code.gs.
- **Giao diện:** `Index.html` giữ nguyên. Build chèn `static/gas-shim.js` để `google.script.run` gọi `POST /api/<hàm>`.
- Chỉ gọi được các hàm không có hậu tố `_`. Các hàm cài đặt (`setup*`, `reset*`, `exportAllData`) vẫn bị `requireEditorRun_` chặn. Chúng chỉ chạy được qua `/admin/run` kèm khóa `ADMIN_TOKEN` (Worker secret).

## Lệnh

```bash
npm install
npm run build                      # sinh gen/ và public/ từ Code.gs + Index.html
npm run dev                        # chạy cục bộ http://127.0.0.1:8787 (D1/R2 giả lập); khóa quản trị trong .dev.vars
node test/seed.mjs <url> <adminToken>          # dữ liệu MẪU (giả) + cài đặt tài khoản
node test/e2e.mjs  <url> <adminToken> [ảnh/]   # 21 kiểm thử đầu-cuối (Chromium + Playwright)
npm run deploy:test                # triển khai bản thử nghiệm (cần CLOUDFLARE_API_TOKEN)
```

## Môi trường thử nghiệm

| Thành phần | Giá trị |
|---|---|
| Worker | `phi-long-hr-test`, URL https://phi-long-hr-test.leanhdnvn84.workers.dev |
| D1 | `phi-long-hr-test` (vùng APAC) |
| R2 | `phi-long-hr-test-files` |
| Lịch chạy | 08:00 hằng ngày (giờ VN): nhắc hạn biểu mẫu; ngày 1 hằng tháng: lưu trữ nhật ký |
| Dữ liệu | Dữ liệu mẫu giả (5 nhân viên), 300 mẫu biểu, 5 vai trò |

Đổi khóa quản trị: `npx wrangler secret put ADMIN_TOKEN --env test`. Ai có quyền Cloudflare của tài khoản đều đổi được.

## Chuyển dữ liệu thật (khi bắt đầu chạy song song)

1. Trong trình soạn thảo Apps Script, dán bản `Code.gs` mới, chọn hàm **`exportAllData`** và bấm **Run**. Tệp JSON được tạo trong Drive của chủ dự án; nhật ký thực thi ghi đường dẫn.
2. Tải tệp về rồi **xóa khỏi Drive**. Tệp chứa dữ liệu nhân sự và mã băm mật khẩu.
3. Chạy `node scripts/import.mjs <url> <adminToken> <tệp.json>`. Lệnh in số dòng từng sheet để đối chiếu. Người dùng đăng nhập bằng **mật khẩu hiện tại**, vì hash cũ vẫn dùng được.
4. Ảnh và PDF trên Drive (danh sách `driveFiles` trong tệp) được chuyển ở đợt sau.

## Giới hạn hiện tại (xử lý ở các đợt sau)

- Mỗi lần gọi đều đọc toàn bộ dữ liệu, phù hợp quy mô vài nghìn dòng. Đợt 2–5 sẽ chuyển dần sang truy vấn theo bảng.
- Ảnh nhân viên cũ đang là ID Google Drive: chưa hiển thị và chưa lưu lại được cho tới khi chuyển ảnh sang R2.
- Lưu PDF chỉ nhận PDF do trình duyệt tạo. Nhánh HTML→PDF của bản cũ báo lỗi rõ ràng.
- Các lỗi phân quyền trong báo cáo rà soát vẫn còn, vì Code.gs chưa đổi. Chúng được sửa trong Code.gs ở các đợt tương ứng, và áp dụng cho cả hai nền tảng.
