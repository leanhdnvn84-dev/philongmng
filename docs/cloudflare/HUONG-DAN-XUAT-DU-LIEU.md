# Hướng dẫn xuất dữ liệu PHI LONG HR để chuyển sang Cloudflare

Mất khoảng 10 phút. Thao tác trên máy tính, đăng nhập Google bằng **tài khoản chủ dự án Apps Script** (tài khoản sở hữu bảng tính PHI LONG HR).

> Việc xuất **không làm thay đổi ứng dụng đang chạy**: bạn chỉ thêm một tệp mới, **không sửa Code.gs và không bấm "Triển khai" (Deploy)**. Người dùng vẫn làm việc bình thường trong lúc xuất.

## Bước 1 – Mở dự án Apps Script

1. Mở bảng tính dữ liệu PHI LONG HR trên Google Sheets.
2. Chọn menu **Tiện ích mở rộng → Apps Script** (Extensions → Apps Script).
   - Nếu dự án là loại độc lập, mở https://script.google.com và chọn dự án PHI LONG HR.
3. Cột bên trái phải thấy các tệp `Code.gs` và `Index.html`.

## Bước 2 – Thêm tệp xuất dữ liệu

1. Bên cạnh chữ **Tệp** (Files), bấm dấu **+**, chọn **Tập lệnh** (Script).
2. Đặt tên `XuatDuLieuCloudflare`, rồi nhấn Enter.
3. Xóa đoạn mã mẫu `function myFunction() {…}` có sẵn trong tệp mới.
4. Mở tệp `XuatDuLieuCloudflare.gs` (gửi kèm, hoặc trong repo tại `cloudflare/apps-script/`), chọn toàn bộ nội dung, sao chép rồi dán vào.
5. Bấm **Ctrl + S** (hoặc biểu tượng đĩa mềm) để lưu.

## Bước 3 – Xuất dữ liệu các sheet

1. Trên thanh công cụ, ở ô chọn hàm (cạnh nút **Gỡ lỗi**), chọn `xuatDuLieuCloudflare`.
2. Bấm **▶ Chạy** (Run).
3. Lần đầu, Google có thể hỏi quyền:
   - Bấm **Xem xét quyền**, chọn đúng tài khoản chủ dự án.
   - Nếu thấy "Google chưa xác minh ứng dụng này": bấm **Nâng cao**, chọn **Đi tới dự án (không an toàn)**, rồi bấm **Cho phép**. Đây là dự án của chính bạn; quyền cần dùng là đọc bảng tính và tạo tệp trong Drive của bạn.
4. Chờ **Nhật ký thực thi** (Execution log) ở dưới màn hình hiện dòng **"ĐÃ XONG. Xuất … sheet"**, kèm số dòng từng sheet. Bạn có thể chụp lại để đối chiếu.

## Bước 4 – Xuất tệp văn bản và PDF của biểu mẫu

1. Ở ô chọn hàm, chọn `xuatTepBieuMauCloudflare` rồi bấm **▶ Chạy**.
2. Xem nhật ký:
   - Nếu có dòng **"ĐÃ XONG"**: xong bước này.
   - Nếu có dòng **"CHẠY LẠI…"**: bấm **▶ Chạy** lần nữa, lặp lại cho tới khi thấy "ĐÃ XONG". Mỗi lần chạy xuất tối đa khoảng 20 MB.
3. Nếu nhật ký liệt kê vài tệp lỗi (ví dụ tệp đã bị xóa khỏi Drive), không sao. Gửi cho tôi danh sách đó.

## Bước 5 – Báo cho Claude

Các tệp xuất nằm trong thư mục Drive **"PHI LONG HR - Chuyen Cloudflare"**. Thư mục này không chia sẻ cho ai.

- **Bạn không cần tải tệp về hay gửi qua chat.** Chỉ cần nhắn "đã xuất xong"; Claude đọc tệp trực tiếp qua kết nối Google Drive, rồi nhập vào bản thử nghiệm Cloudflare.
- Claude sẽ báo lại số dòng từng sheet để bạn đối chiếu với nhật ký ở Bước 3.

## Sau khi nhập xong

- Mọi người đăng nhập bản thử nghiệm bằng **tên đăng nhập và mật khẩu hiện tại**.
- Ảnh nhân viên được chuyển tự động từ Drive sang Cloudflare.
- Khi đã đối chiếu xong, **xóa thư mục "PHI LONG HR - Chuyen Cloudflare"** khỏi Drive (và xóa trong Thùng rác), vì tệp chứa dữ liệu nhân sự và mã băm mật khẩu.
- Có thể giữ tệp `XuatDuLieuCloudflare.gs` để xuất lại hằng đêm trong thời gian chạy song song, hoặc xóa nó. Xóa tệp không ảnh hưởng gì tới ứng dụng.

## Nếu gặp lỗi

| Thông báo | Cách xử lý |
|---|---|
| "Chỉ chạy hàm này trong trình soạn thảo…" | Bạn đang đăng nhập tài khoản khác chủ dự án. Đổi sang tài khoản chủ dự án. |
| "Không thấy SPREADSHEET_ID…" | Tệp được dán vào dự án khác. Hãy dán vào đúng dự án có `Code.gs` của PHI LONG HR. |
| "Exceeded maximum execution time" | Chạy lại hàm đó. Bước 4 tự xuất tiếp từ chỗ dừng. |
| Muốn xuất lại tệp biểu mẫu từ đầu | Chạy hàm `lamLaiXuatTepBieuMau`, rồi chạy lại Bước 4. |
