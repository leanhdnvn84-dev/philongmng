# Sao lưu tự động PHI LONG HR – 3 kênh

| Kênh | Nơi lưu | Khi nào | Nội dung |
|---|---|---|---|
| 1. Cloudflare R2 | `phi-long-hr-test-files/backups/` | 02:00 hằng đêm (+ nút "Sao lưu R2 ngay") | Toàn bộ dữ liệu, giữ 30 bản. Thêm D1 Time Travel 30 ngày |
| 2. Google Sheets | Bảng tính QL_HC_NS (ghi đè từng sheet) | 02:30 hằng đêm | Mọi bảng, **bỏ mã băm mật khẩu**; sheet `_SAO_LUU` ghi lịch sử chạy |
| 3. Google Drive | Thư mục "PHI LONG HR - Sao lưu (không chia sẻ)" | 02:30 hằng đêm; ảnh/PDF mỗi Chủ nhật | `phi-long-hr-<ngày>.json.gz` (giữ 30 ngày + bản ngày 01 của 12 tháng) và thư mục "Ảnh và PDF" |

Trạng thái 4 đèn (R2, Sheets, Drive dữ liệu, Drive ảnh/PDF): **Hệ thống → Cấu hình hệ thống → Sao lưu dữ liệu**.
Kênh nào quá 36 giờ (ảnh/PDF: 8 ngày) chưa chạy được thì Quản trị thấy cảnh báo khi đăng nhập.

## Cài đặt kênh 2 và 3 (một lần)

1. Đăng nhập hcns.philong.cloud bằng tài khoản Quản trị → **Hệ thống → Cấu hình hệ thống** → **🔑 Tạo khóa sao lưu cho Apps Script** → **Sao chép**.
   Khóa chỉ hiện một lần; máy chủ chỉ giữ mã băm. Không gửi khóa qua chat/email.
2. Mở bảng tính **QL_HC_NS** → **Tiện ích mở rộng → Apps Script** → bấm **+** cạnh "Tệp" → **Tập lệnh** → đặt tên `SaoLuuTuCloudflare`.
   Dán toàn bộ nội dung tệp `cloudflare/apps-script/SaoLuuTuCloudflare.gs`.
3. Dán khóa vào dòng `var CFB_KHOA = '';` (giữa hai dấu nháy) → **Lưu** (Ctrl+S).
4. Chọn hàm **caiDatSaoLuu** → **Chạy** → cấp quyền (Xem xét quyền → chọn tài khoản → Nâng cao → Đi tới dự án → Cho phép).
   Nhật ký phải hiện "XONG"; hàm cất khóa vào Thuộc tính tập lệnh, cài lịch 02:30 và chạy thử lần đầu.
5. Xóa khóa khỏi dòng `CFB_KHOA` (để lại `''`) → **Lưu**.
6. (Nên làm) **Cài đặt dự án** → Múi giờ: (GMT+07:00) Hà Nội. **Triển khai → Quản lý bản triển khai → Lưu trữ** bản web app cũ để không ai nhập liệu vào bản Apps Script nữa – mọi sửa trên Sheet sẽ bị ghi đè lúc 02:30.

Lấy khóa mới (mất khóa, nghi lộ): bấm **Tạo lại khóa sao lưu** – khóa cũ hết hiệu lực ngay – rồi làm lại bước 3–5. **Thu hồi khóa** để dừng kênh Google.

## Khôi phục

- **Từ R2 (nhanh nhất):** `POST /admin/restore` với `{ key, confirm: "KHOI PHUC" }` (xem `cloudflare/README.md`), hoặc D1 Time Travel.
- **Từ Google Drive:** tải `phi-long-hr-<ngày>.json.gz`, giải nén; nội dung cùng định dạng bản sao lưu R2 → tải lên R2 `backups/` rồi khôi phục như trên. Ảnh/PDF lấy ở thư mục "Ảnh và PDF" (tên tệp bắt đầu bằng mã `f_…` – giữ nguyên mã khi tải lại lên R2).
- **Từ Google Sheets (cuối cùng):** tải QL_HC_NS dạng .xlsx → `scripts/xlsx2json.py` → `scripts/import.mjs` (như lần chuyển dữ liệu đầu). Mật khẩu không có trong Sheet → Quản trị đặt lại mật khẩu cho mọi tài khoản.

## An toàn

- Khóa sao lưu chỉ **đọc** dữ liệu (và báo trạng thái); không ghi, không khôi phục được.
- Sheet và thư mục Drive chứa dữ liệu nhân sự và **lương** – không chia sẻ cho người không có quyền xem lương.
