# Tình trạng dự án — PHILONG BUILDING

Cập nhật: 2026-12-07. Nhánh production: `claude/cloudflare-nguyen-ban`. Hosting: Cloudflare Workers (worker `philong`, philong.cloud), Supabase cho dữ liệu và xác thực.

## Đã hoàn thành và kiểm chứng
- Build, typecheck (`tsc --noEmit`) và test (`vitest`, 27 test) đều đạt trên nhánh production sau khi merge.
- Lỗ hổng high trong dependency: 3 → 0 (overrides `dompurify`, `sharp`, `postcss`).
- Đăng nhập: khóa theo tên đăng nhập (5 lần sai/15 phút) và giới hạn theo IP (20 lần sai/15 phút).
- Test tự động: phân quyền `can()`, `validId()`, cờ bật/tắt cảnh báo, tóm tắt kết quả cảnh báo.

## Đã triển khai, chưa kiểm chứng trên production
- Chat: hoạt động lần cuối trong danh sách hội thoại; trạng thái Đã gửi / Đã nhận / Đã xem.
- Cảnh báo email gộp một bảng.
- Web push: code đã deploy nhưng chưa hoạt động. Cần đặt `VAPID_PUBLIC_KEY` và `VAPID_PRIVATE_KEY` trên Cloudflare Dashboard.

## Còn thiếu / hạn chế đã biết
- Giới hạn tần suất theo IP cho "Quên mật khẩu" chưa có (cần thêm cột IP vào `dat_lai_mat_khau`, đổi schema).
- 7 lỗ hổng moderate còn lại trong dependency, phần lớn nằm ở Next 15. Cần nâng Next 16 trên nhánh riêng.
- Test chưa bao phủ: chat, cảnh báo đầy đủ (gửi thật), sao lưu, luồng đăng nhập/đăng xuất end-to-end.
- Đã bỏ qua: dự án giao hàng kiểu Xanh SM / CamNow (chưa có tài liệu yêu cầu, chưa xác định phạm vi).
