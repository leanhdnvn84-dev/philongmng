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
node test/hr.mjs   <url> <adminToken>          # 29 kiểm thử phân hệ Nhân sự (cần DRIVE_PHOTO_URL trỏ máy chủ ảnh giả, xem đầu tệp)
node test/photo-ui.mjs <url> <adminToken>      # 5 kiểm thử giao diện tải ảnh
node test/forms.mjs <url> <adminToken>         # 27 kiểm thử Biểu mẫu (Worker chạy với --test-scheduled)
node test/forms-ui.mjs <url> <adminToken>      # 7 kiểm thử giao diện Biểu mẫu (soạn văn bản, bảng tính, lưu PDF)
node test/leave-recruit.mjs <url> <adminToken>  # 33 kiểm thử Nghỉ phép + Tuyển dụng (trọn quy trình đến tiếp nhận)
node test/system.mjs <url> <adminToken>        # 27 kiểm thử Hệ thống (phạm vi dữ liệu, leo quyền, mật khẩu, sao lưu)
node test/system-ui.mjs <url> <adminToken>     # 5 kiểm thử giao diện vai trò
bash scripts/test-all.sh                       # chạy MỌI bộ, mỗi bộ trên D1/R2 cục bộ sạch (SUITES="hr forms" để chọn bộ)
node test/perf.mjs <url> <adminToken>          # đo thời gian với ~9.000 dòng (GHI ĐÈ dữ liệu – chỉ chạy trên bản thử)
npm run deploy:test                # triển khai bản thử nghiệm (cần CLOUDFLARE_API_TOKEN)
```

## Môi trường thử nghiệm

| Thành phần | Giá trị |
|---|---|
| Worker | `philong-hr` (trước là `phi-long-hr-test`). Tên miền chính thức **https://hcns.philong.cloud** (từ 18/12/2026, chuyển từ Worker `hcns` cũ; Worker `hcns` vẫn giữ để quay lại). Địa chỉ phụ https://philong-hr.leanhdnvn84.workers.dev |
| D1 | `phi-long-hr-test` (vùng APAC) |
| R2 | `phi-long-hr-test-files` |
| Lịch chạy | 08:00 hằng ngày (giờ VN): nhắc hạn biểu mẫu; ngày 1 hằng tháng: lưu trữ nhật ký |
| Dữ liệu | Dữ liệu mẫu giả (5 nhân viên), 300 mẫu biểu, 5 vai trò |

Đổi khóa quản trị: `npx wrangler secret put ADMIN_TOKEN --env test`. Ai có quyền Cloudflare của tài khoản đều đổi được.

## Chuyển dữ liệu thật – cách đã dùng (18/12/2026, qua kết nối Google Drive)

Hàm Apps Script báo "lỗi không xác định" của Google, nên dữ liệu được lấy trực tiếp như sau:
1. Tải bảng tính QL_HC_NS dạng Excel qua kết nối Drive.
2. Chạy `python3 -I scripts/xlsx2json.py QL_HC_NS.xlsx du-lieu.json`. Công cụ đổi sang giá trị hiển thị giống `getDisplayValues`, xử lý các định dạng `dd/MM/yyyy`, `mm-dd-yy`, `d/m`, `#,##0`…
3. Kiểm tra trên Worker cục bộ: nhập bằng `scripts/import.mjs`, mở đủ 34 màn hình, không lỗi.
4. Nạp lên D1 thử nghiệm bằng SQL (`wrangler d1 execute --remote`). Tải PDF lên R2 bằng `wrangler r2 object put --remote`.
5. Ảnh và liên kết phiếu: bật cờ `JOB_MIGRATE_PHOTOS=1` và `JOB_RELINK_FORMS=1` trong bảng `props`. Lịch 10 phút của Worker tự xử lý và ghi kết quả vào `<cờ>_KET_QUA`. Ảnh lỗi được bỏ qua ở các lượt sau.

Script Properties của Apps Script không xuất được qua Excel. Chỉ cần đặt `PHI_LONG_PERM_V2=1` để không chạy lại bước đổi quyền một lần; các khóa còn lại tự tạo lại.

## Chuyển dữ liệu thật (khi bắt đầu chạy song song)

1. Trong trình soạn thảo Apps Script, dán bản `Code.gs` mới, chọn hàm **`exportAllData`** và bấm **Run**. Tệp JSON được tạo trong Drive của chủ dự án; nhật ký thực thi ghi đường dẫn.
2. Tải tệp về rồi **xóa khỏi Drive**. Tệp chứa dữ liệu nhân sự và mã băm mật khẩu.
3. Chạy `node scripts/import.mjs <url> <adminToken> <tệp.json>`. Lệnh in số dòng từng sheet để đối chiếu. Người dùng đăng nhập bằng **mật khẩu hiện tại**, vì hash cũ vẫn dùng được.
4. Chuyển ảnh đại diện sang R2. Lệnh:
   ```
   curl -X POST <url>/admin/migrate-photos -H "x-admin-token: <khóa>" -d '{"limit":25}'
   ```
   - Lặp lại lệnh cho tới khi `remaining = 0`.
   - Worker tải ảnh từ Google Drive (ảnh cũ đã được chia sẻ theo liên kết).
   - Ảnh lỗi được liệt kê trong `failed`, các ảnh khác vẫn chạy tiếp.
   - Chạy lại không bị chuyển trùng.
5. Chuyển văn bản soạn tự do và PDF cũ:
   - Trong Apps Script, chạy **`exportFormFiles`**, lặp lại cho tới khi nhật ký ghi "ĐÃ XONG". Mỗi lần xuất tối đa khoảng 20 MB.
   - Tải các tệp JSON về rồi chạy:
     ```
     node scripts/import-files.mjs <url> <khóa> <tệp…>
     ```
     Lệnh lưu tệp lên R2 và tự sửa liên kết trong phiếu. Chạy lại không tạo bản trùng.
   - Xóa các tệp JSON trên Drive sau khi nhập.

## Đợt 2 – Nhân sự (đã xong)

- **Ảnh đại diện:**
  - Tải từ máy, trình duyệt thu nhỏ còn 640px rồi gọi `uploadEmployeePhoto`.
  - Ảnh lưu R2 (bản Cloudflare) hoặc thư mục ảnh riêng trên Drive (bản Apps Script).
  - Ảnh chỉ mở được qua `/files` khi đã đăng nhập.
- **Đã sửa trong Code.gs, áp dụng cho cả hai nền tảng:**
  - SEC-03: chỉ trả ảnh đang là ảnh đại diện của nhân viên mà tài khoản được xem.
  - SEC-04: không còn công khai tệp gốc của người khác; ảnh dán link được sao chép vào thư mục ảnh của ứng dụng.
  - SEC-12: Người sử dụng chỉ đọc được hồ sơ của mình.
  - BIZ-06: cấp số quyết định cần quyền Xuất file **và** Thêm.
  - DB-01: đề xuất điều chuyển ghi trong khóa và kiểm tra mã phòng ban/chức vụ.
  - Chặn chèn công thức `= + - @` ở hồ sơ và điều chuyển.
- **Đã kiểm thử trên Worker:** thêm/sửa nhân viên, lịch sử công việc tự ghi, nhập Excel, ảnh, điều chuyển, sổ lao động, quyết định nâng lương / chấm dứt HĐLĐ (ghi ngược hồ sơ, khóa tài khoản, cấp số đồng thời không trùng), chuyển ảnh cũ.

## Đợt 3 – Biểu mẫu (đã xong)

- **Đã sửa trong Code.gs, áp dụng cho cả hai nền tảng:**
  - SEC-05: phiếu được chặn chèn công thức.
  - SEC-09: chỉ người lập hoặc người có quyền duyệt được lưu PDF.
  - SEC-10: chỉ người lập được trình/hủy phiếu, không tự duyệt phiếu của mình; ghi trong khóa.
  - SEC-11: Người sử dụng chỉ lập phiếu cho chính mình.
  - SEC-22: máy chủ từ chối văn bản soạn tự do có thẻ hoặc thuộc tính chạy được mã.
  - BIZ-05: Người sử dụng thấy phiếu do mình lập.
  - DB-01: lưu phiếu trong khóa.
- **Chuyển tệp cũ:** hàm `exportFormFiles()` (Apps Script) kết hợp `/admin/put-files` và `/admin/relink-forms` (bảng `file_migrations`).
- **Nhãn theo nền tảng:** trên bản Cloudflare, nút và thông báo ghi "hệ thống" thay vì "Google Drive".
- **Lịch 08:00:** nhắc hạn biểu mẫu; thư được lưu vào hộp chờ gửi (xem bằng `/admin/outbox`).
- **Chưa đổi (chờ quyết định nghiệp vụ):** BIZ-04 – phiếu mới ở trạng thái "Đã lập", quy trình trình/duyệt không có nút trên giao diện.

## Đợt 4 – Nghỉ phép + Tuyển dụng (đã xong)

- **Nghỉ phép, đã sửa trong Code.gs:**
  - SEC-08: Người sử dụng chỉ gửi đơn cho chính mình.
  - BIZ-01: không tự duyệt đơn của mình hoặc đơn do mình gửi; Quản trị là ngoại lệ.
  - BIZ-02: chỉ xử lý đơn đang "Chờ duyệt", khớp với các nút trên giao diện; ghi trong khóa.
  - BIZ-03: loại nghỉ và buổi nghỉ phải thuộc danh mục.
  - Lý do, tệp đính kèm, ý kiến duyệt được chặn chèn công thức.
- **Tuyển dụng:** thêm quy tắc không tự duyệt đề nghị tuyển dụng của mình. Phạm vi theo phòng ban, ẩn cột lương và các ràng buộc Bộ luật Lao động (thử việc ≤ 180 ngày, lương thử việc ≥ 85%) đã có sẵn và đã được kiểm thử.
- **Đã kiểm thử trên Worker:** trọn quy trình đề nghị → duyệt → ứng viên (cảnh báo trùng số điện thoại, bắt buộc đồng ý xử lý dữ liệu cá nhân) → phỏng vấn (đặt / hủy / chấm điểm) → thư mời → phản hồi → tiếp nhận thành nhân viên (hồ sơ, lịch sử "Tiếp nhận", số đã tuyển).
- **Chưa làm, chờ quyết định nghiệp vụ:**
  - Kiểm tra quỹ phép năm, vì chưa có dữ liệu chính sách phép.
  - Trừ chủ nhật và ngày lễ khi tính số ngày nghỉ.
  - Cho nhân viên tự hủy đơn đang chờ duyệt.

## Đợt 5 – Hệ thống (đã xong)

- **Phạm vi dữ liệu theo vai trò** (cột `PHAM_VI_DU_LIEU` trong VAI_TRO, chọn trong form vai trò):
  - Có 3 mức: **Toàn công ty**, **Phòng ban** (phòng ban của nhân viên gắn với tài khoản), **Bản thân**.
  - Áp dụng ở mọi chỗ đọc và ghi: danh sách nhân viên, đơn nghỉ, lịch sử, phiếu, ảnh, sổ lao động, văn bản nhân sự, điều chuyển, duyệt đơn và phiếu.
  - Vai trò gốc giữ cách xem cũ (Người sử dụng là "Bản thân", các vai trò gốc khác là "Toàn công ty").
  - **Vai trò tự tạo mặc định là "Bản thân"** (SEC-06).
  - Tài khoản không gắn nhân viên thì không thấy dữ liệu nhân viên nào (SEC-07).
  - Đổi phạm vi có hiệu lực ngay, không cần đăng nhập lại.
  - Phân hệ Tuyển dụng giữ quy tắc riêng theo phòng ban.
- **SEC-13:** người không phải Quản trị không tạo, sửa, reset mật khẩu hay gán vai trò cho tài khoản có mức nhạy cảm cao hơn, phạm vi rộng hơn, hoặc có quyền sửa Hệ thống.
- **SEC-14/15:** mọi lần đăng nhập sai dùng một thông báo chung. Khi tài khoản bị khóa, Nhật ký thao tác ghi một dòng "CANH_BAO".
- **SEC-16:** mật khẩu tối thiểu 10 ký tự, có cả chữ và số, không chứa tên đăng nhập, không thuộc danh sách mật khẩu phổ biến.
- **Sao lưu:**
  - 02:00 hằng đêm, toàn bộ D1 (trừ phiên đăng nhập) được lưu vào R2 tại `backups/…json.gz`, giữ 30 bản.
  - Sao lưu ngay: `/admin/backup`. Xem danh sách: `/admin/backups`.
- **Khôi phục:**
  ```
  curl -X POST <url>/admin/restore -H "x-admin-token: <khóa>" \
    -d '{"key":"backups/…json.gz","confirm":"KHOI PHUC"}'
  ```
  - Trước khi khôi phục, hệ thống tự sao lưu trạng thái hiện tại (`…-truoc-khoi-phuc`) và hủy mọi phiên đăng nhập.
  - Ngoài ra D1 có **Time Travel**, khôi phục về bất kỳ thời điểm nào trong 30 ngày gần nhất (gói trả phí):
    ```
    npx wrangler d1 time-travel restore phi-long-hr-test --env test --timestamp=<ISO>
    ```
- **Chưa làm:** SEC-17 (tăng số vòng băm mật khẩu). Việc này cần đo tốc độ trên Apps Script thật trước. Trên Cloudflare, mã băm nằm trong D1, không ai đọc được qua Google Sheet.

## Giới hạn hiện tại (xử lý ở các đợt sau)

- Mỗi lần gọi đều đọc toàn bộ dữ liệu, phù hợp quy mô vài nghìn dòng. Đợt 2–5 sẽ chuyển dần sang truy vấn theo bảng.
- Ảnh nhân viên cũ là mã Google Drive: vẫn hiển thị (tải thẳng từ Drive) cho tới khi chạy `migrate-photos`. Thiệp sinh nhật dùng chữ viết tắt thay ảnh cho tới lúc đó.
- Lưu PDF chỉ nhận PDF do trình duyệt tạo. Nhánh HTML→PDF của bản cũ báo lỗi rõ ràng.
- Các lỗi phân quyền trong báo cáo rà soát vẫn còn, vì Code.gs chưa đổi. Chúng được sửa trong Code.gs ở các đợt tương ứng, và áp dụng cho cả hai nền tảng.

## Quay lại bản cũ (rollback tên miền)

Gắn `hcns.philong.cloud` trở lại Worker `hcns` cũ (bản Apps Script):

```
curl -X PUT -H "Authorization: Bearer <token>" -H "content-type: application/json" \
  https://api.cloudflare.com/client/v4/accounts/<account>/workers/domains \
  -d '{"hostname":"hcns.philong.cloud","service":"hcns","environment":"production","zone_id":"28df031047b2b3ca670603197d2c768b","override_existing_origin":true}'
```

Đồng thời bỏ dòng `routes` trong `[env.test]` của `wrangler.toml`, nếu không lần triển khai sau sẽ gắn lại tên miền.
Dữ liệu nhập trên Cloudflare sau khi chuyển sẽ KHÔNG có trong Google Sheets.
