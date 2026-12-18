# Kế hoạch chuyển PHI LONG HR sang Cloudflare (Workers + D1 + R2)

Ngày lập: 18/12/2026. Các quyết định ở mục 7 đã được chốt theo đề xuất:
- Gói Workers Paid.
- Tên miền: tạm dùng địa chỉ workers.dev; gắn tên miền riêng sau.
- Email: tạm tắt, thư được lưu lại.
- Sheet: giữ ở chế độ chỉ đọc làm lưu trữ.
- Dữ liệu: chuyển bằng hàm `exportAllData()`.

**Tiến độ:** Đợt 0–1, Đợt 2 (Nhân sự), Đợt 3 (Biểu mẫu) Đợt 4 (Nghỉ phép + Tuyển dụng) và Đợt 5 (Hệ thống: phạm vi dữ liệu, sao lưu) đã xong. Đợt 6: dữ liệu thật đã chuyển và **đã chuyển chính thức ngày 18/12/2026**: https://hcns.philong.cloud chạy bản Cloudflare (bỏ qua giai đoạn chạy song song theo quyết định của chủ hệ thống). Google Sheets chỉ còn để lưu trữ. Chi tiết và cách quay lại trong `cloudflare/README.md`.

**Điều chỉnh so với bản nháp:** ở Đợt 1, máy chủ **không viết lại** mà chạy nguyên bản Code.gs qua lớp tương thích Apps Script (`cloudflare/src/runtime.js`). Dữ liệu D1 lưu theo đúng mô hình sheet. Nhờ vậy:
- giao diện và nghiệp vụ giống hệt bản cũ;
- trong thời gian chạy song song, một bản Code.gs dùng chung cho cả hai nền tảng.

Các đợt sau chuyển dần từng phân hệ sang bảng D1 chuẩn hóa.

## 1. Mục tiêu

- Bỏ phụ thuộc Google Apps Script, Google Sheets và Drive.
- Ứng dụng chạy trên hạ tầng Cloudflare, dùng tên miền riêng của công ty.
- Giữ nguyên giao diện và cách dùng hiện tại. Người dùng không phải học lại.
- Sửa tận gốc các lỗi trong báo cáo rà soát `docs/ra-soat-2026-12/` mà nền tảng cũ không sửa được:
  - chèn công thức vào Sheet;
  - ghi đè dòng khi hai người lưu cùng lúc;
  - phân quyền theo bản ghi;
  - không có sao lưu;
  - phiên đăng nhập lưu trong Script Properties.

## 2. Kiến trúc mới

```
Trình duyệt ── https://hr.<tên-miền> ──► Cloudflare Worker (1 dự án)
  Index.html (giữ ~90%)                    ├─ Static Assets: Index.html, icon, manifest
  + lớp tương thích                        ├─ /api/<tênHàm>  (POST JSON)  ← thay google.script.run
    google.script.run → fetch              │    xác thực Bearer token, kiểm quyền, phạm vi dữ liệu
                                           ├─ D1 (SQLite): nhân sự, biểu mẫu, nghỉ phép, tuyển dụng,
                                           │    tài khoản, vai trò, phân quyền, phiên, nhật ký
                                           ├─ R2: ảnh nhân viên, PDF, văn bản soạn tự do, tệp đính kèm
                                           ├─ Cron Triggers: nhắc hạn biểu mẫu, lưu trữ nhật ký, sao lưu D1→R2
                                           └─ Email: dịch vụ gửi mail (mục 7, câu hỏi 3)
```

Những điểm chính:
- **Lớp tương thích phía trình duyệt.** Một đoạn JS nhỏ định nghĩa `google.script.run` bằng `fetch('/api/…')`. Nhờ vậy toàn bộ code giao diện hiện có (khoảng 34 lời gọi máy chủ) không phải sửa. Trong thời gian chuyển đổi, cùng một `Index.html` chạy được trên cả Apps Script lẫn Cloudflare.
- **API giữ nguyên tên hàm và dạng dữ liệu trả về.** Ví dụ `getAppData` vẫn trả `{headers, rows}`, ngày tháng vẫn ở dạng `dd/MM/yyyy`, vì giao diện đang dựa vào định dạng này.
- **Phiên đăng nhập** lưu trong bảng D1 `sessions` và hết hạn theo đúng quy tắc hiện tại. Có thêm màn hình xem và thu hồi phiên.
- **Mật khẩu:**
  - Hash cũ (`pbk1$…`) vẫn được kiểm tra bằng WebCrypto, nên người dùng không phải đặt lại mật khẩu.
  - Khi đăng nhập thành công, hash được tự nâng lên PBKDF2-SHA256 với số vòng lớn.
- **Ghi dữ liệu** dùng giao dịch (transaction/batch) của D1. Cấp số văn bản dùng bộ đếm nguyên tử, nên không còn ghi đè dòng.

## 3. Ánh xạ dịch vụ

| Apps Script hiện nay | Cloudflare | Ghi chú |
|---|---|---|
| `SpreadsheetApp` (18 sheet) | D1, mỗi sheet một bảng | Cột giữ đúng tên tiếng Việt không dấu như sheet. Hồ sơ nhân viên có cột động nên dùng cột cố định + cột `EXTRA` dạng JSON |
| `DriveApp` (ảnh, PDF, HTML) | R2 | Ảnh chỉ được tải qua API có kiểm quyền, không còn chia sẻ công khai |
| `PropertiesService` (phiên, cấu hình) | D1 `sessions`, `settings` | Bỏ được giới hạn 500 KB |
| `CacheService` | Cache API hoặc KV | Dùng cho danh mục biểu mẫu |
| `LockService` | Giao dịch D1 | |
| `MailApp` | Dịch vụ email (chọn ở mục 7) | |
| Trigger hằng ngày/tháng | Cron Triggers | |
| `Session.getActiveUser` (hàm cài đặt) | Lệnh `wrangler` chạy trên máy quản trị | Các hàm setup/reset admin thành script dòng lệnh |
| Nhật ký thực thi | Workers Logs + bảng `NHAT_KY_LOI` | |

## 4. Các đợt thực hiện

Mỗi đợt kết thúc bằng: kiểm thử tự động (tái sử dụng bộ `docs/ra-soat-2026-12/kiem-thu/` nhưng chạy trên Worker thật bằng `wrangler dev`), ảnh chụp các màn hình, commit, và triển khai lên môi trường **thử nghiệm** riêng.

| Đợt | Nội dung | Hàm máy chủ chuyển | Kết quả để duyệt |
|---|---|---|---|
| 0 | Tài khoản, tên miền, token; cấu trúc thư mục `cloudflare/`; CI (GitHub Actions) chạy test và triển khai bản thử nghiệm | — | Trang trắng chạy ở `hr-test.<tên-miền>` |
| 1 | Nền tảng: Worker + Static Assets, lược đồ D1, lớp tương thích, đăng nhập/đăng xuất/đổi mật khẩu/phiên, đọc dữ liệu `getAppData`, công cụ chuyển dữ liệu Sheets → D1 (chạy lặp lại được) | 5 hàm xác thực + `getAppData` | Đăng nhập được bằng tài khoản hiện có, **xem** được toàn bộ dữ liệu đã chuyển (chỉ đọc) |
| 2 | Nhân sự: thêm/sửa, nhập Excel, ảnh (R2), lịch sử công việc, điều chuyển, sổ lao động, văn bản nhân sự và cấp số | 11 hàm | Làm được mọi thao tác nhân sự trên bản thử nghiệm |
| 3 | Biểu mẫu: danh mục 289 mẫu, phiếu, soạn tự do (R2), PDF (R2), đổi trạng thái, nhắc hạn (cron + email) | 7 hàm + trigger | Biểu mẫu hoạt động đầy đủ |
| 4 | Nghỉ phép + Tuyển dụng | 13 hàm | Quy trình đầy đủ |
| 5 | Hệ thống: tài khoản, vai trò, phân quyền, **phạm vi dữ liệu** (Bản thân/Phòng ban/Toàn công ty), nhật ký, lưu trữ, sao lưu tự động D1 → R2, quy trình khôi phục | 14 hàm + cron | Trang Hệ thống đầy đủ; thử khôi phục từ bản sao lưu |
| 6 | Chuyển chính thức: chạy song song 1–2 tuần (dữ liệu chuyển lại mỗi đêm), đối chiếu số liệu, ngày chốt: Sheets chuyển chế độ chỉ đọc, chuyển dữ liệu lần cuối, trỏ tên miền chính | — | Ứng dụng chạy chính thức trên Cloudflare; còn đường quay lui về Apps Script |

Ghi chú về phạm vi:
- Các lỗi P1/P2 trong báo cáo rà soát được sửa ngay ở đợt có hàm tương ứng, không chép lỗi cũ sang nền tảng mới.
- Các chức năng chưa có (Chấm công, Tăng ca, Báo cáo, Danh mục CRUD) **không** nằm trong đợt chuyển. Làm sau, trên nền mới.

## 5. Rủi ro và cách giảm

| Rủi ro | Cách giảm |
|---|---|
| Định dạng dữ liệu trả về khác bản cũ, giao diện hiển thị sai | Test so sánh: cùng dữ liệu mẫu, gọi API cũ (bộ giả lập) và API mới, so từng trường |
| Dữ liệu chuyển thiếu hoặc lệch | Công cụ chuyển có báo cáo số dòng và tổng kiểm từng bảng; chạy song song và đối chiếu |
| Người dùng quen sửa tay trên Google Sheet | Giữ bản xuất Excel định kỳ; thêm màn hình Danh mục CRUD ở giai đoạn sau |
| Giới hạn CPU của gói Workers miễn phí (10 ms/lần gọi) không đủ cho băm mật khẩu và xử lý dữ liệu | Dùng gói Workers Paid (mục 7) |
| Gặp sự cố khi chuyển chính thức | Giữ nguyên bản Apps Script và Sheet (chỉ đọc) ít nhất 1 tháng; trỏ tên miền về lại được trong vài phút |

## 6. Chi phí dự kiến

Theo bảng giá công bố của Cloudflare; cần kiểm tra lại khi đăng ký.

- **Workers Paid:** khoảng 5 USD/tháng. Gói này đã bao gồm hạn mức lớn cho Workers và D1, phù hợp quy mô vài chục đến vài trăm nhân viên.
- **R2:** 10 GB đầu miễn phí. Ảnh và PDF của công ty nhỏ thường dưới mức này.
- **Email:** tùy dịch vụ. Phần lớn có gói miễn phí vài nghìn email/tháng.
- **Tên miền:** nếu chưa có, khoảng 10–15 USD/năm (hoặc dùng tên miền công ty sẵn có).

## 7. Cần bạn chốt trước khi bắt đầu

1. **Tài khoản Cloudflare:** đã có chưa? Đồng ý dùng gói **Workers Paid (5 USD/tháng)** không? Đây là đề xuất của tôi vì gói miễn phí giới hạn 10 ms CPU mỗi lần gọi.
2. **Tên miền:**
   - tên miền chính, ví dụ `hr.philong.vn`;
   - tên miền thử nghiệm, ví dụ `hr-test.philong.vn`;
   - tên miền đã quản lý DNS trên Cloudflare chưa?
3. **Email thông báo** (trình duyệt phiếu, nhắc hạn): dùng dịch vụ nào? Có thể chọn Resend, SendGrid hoặc Amazon SES. Hoặc tạm thời tắt email trong giai đoạn đầu.
4. **Sau khi chuyển, Google Sheet dùng thế nào:** để chỉ đọc làm lưu trữ, hay xuất bản sao Excel tự động hằng tuần?
5. **Cách lấy dữ liệu để chuyển:** tôi không truy cập được bảng tính thật. Chọn một trong hai cách:
   - **(a)** Tôi viết hàm `exportAllData()` để bạn chạy một lần trong trình soạn thảo Apps Script. Hàm xuất toàn bộ dữ liệu ra một tệp JSON trên Drive, bạn tải tệp đó lên; tệp ảnh/PDF được xuất kèm danh sách.
   - **(b)** Bạn cấp quyền đọc qua tài khoản dịch vụ Google để Worker tự đọc.

   Đề xuất của tôi là (a), vì đơn giản và không phải cấp quyền lâu dài.
6. **API token Cloudflare:** khi bắt đầu Đợt 0, tôi sẽ mở biểu mẫu bảo mật để bạn nhập token, quyền "Edit Cloudflare Workers" + D1 + R2. **Không dán token vào khung chat.**
