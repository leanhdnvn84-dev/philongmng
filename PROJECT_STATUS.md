# Tình trạng dự án — PHILONG BUILDING

Cập nhật: 2026-12-07. Nhánh production: `claude/cloudflare-nguyen-ban`. Hosting: Cloudflare Workers (worker `philong`, philong.cloud), Supabase cho dữ liệu và xác thực.

## Lịch sử deploy gần đây
- `bc862cb` và `f30b5f5`: deploy **thất bại** ở bước build OpenNext do sharp 0.35.6. Website vẫn chạy bản `ee5006a` trong thời gian đó.
- `35b548c`: đã ghim sharp 0.34.5, deploy **thành công**.

## Đã hoàn thành và kiểm chứng
- Build Next, `tsc --noEmit`, `vitest` (27 test) và `opennextjs-cloudflare build` đều đạt trên `35b548c`.
- Lỗ hổng high: còn 1 (sharp 0.34.5, xem bên dưới). Dompurify và postcss đã sửa.
- Đăng nhập: khóa theo tên đăng nhập (5 lần sai/15 phút) và giới hạn theo IP (20 lần sai/15 phút).
- Test tự động: phân quyền `can()`, `validId()`, cờ bật/tắt cảnh báo, tóm tắt kết quả cảnh báo.

## Đã triển khai, chưa kiểm chứng trên trình duyệt
- Chat: hoạt động lần cuối trong danh sách hội thoại; trạng thái Đã gửi / Đã nhận / Đã xem.
- Cảnh báo email gộp một bảng.
- Web push: code đã deploy nhưng chưa hoạt động. Cần đặt `VAPID_PUBLIC_KEY` và `VAPID_PRIVATE_KEY` trên Cloudflare Dashboard.

## Rủi ro và hạn chế đã biết
- **sharp 0.34.5 còn cảnh báo high** trong npm audit. Bản sửa (0.35.6) làm hỏng bước build OpenNext trên Next 15. App không gọi `next/image`, nên sharp không được gọi lúc chạy. Sửa triệt để cần Next 16.
- Nhánh `claude/next16-upgrade` (Next 16.5, opennext 1.20.20, sharp 0.35.6): build Next và build Cloudflare đều đạt cục bộ, chưa kiểm chứng chạy thật và chưa merge.
- Giới hạn theo IP cho "Quên mật khẩu" chưa có (cần thêm cột IP vào `dat_lai_mat_khau`).
- Test chưa bao phủ: chat, cảnh báo đầy đủ (gửi thật), sao lưu, luồng đăng nhập/đăng xuất end-to-end.
- Middleware đang dùng quy ước cũ; Next 16 cảnh báo deprecated, cần đổi sang `proxy`.
- Dự án giao hàng kiểu Xanh SM / CamNow: đã tạm dừng (chưa có tài liệu yêu cầu).
