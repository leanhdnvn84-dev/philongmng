# Công việc — PHILONG BUILDING

| # | Công việc | Trạng thái | Ghi chú |
|---|---|---|---|
| 1 | Đưa nhánh bảo mật lên production | Hoàn thành (`35b548c`) | Lần đầu thất bại do sharp 0.35.6, đã sửa bằng pin sharp 0.34.5 |
| 2 | Sinh khóa VAPID cho web push | Đã sinh, chờ đặt trên Cloudflare | Khóa lưu ngoài repo; người vận hành đặt 2 biến trên Dashboard |
| 3 | Kiểm tra trực tiếp chat, trạng thái tin, email gộp, thông báo đẩy | Chờ người dùng | Không kiểm chứng được từ môi trường phát triển |
| 4 | Test phân quyền, cảnh báo, validate ID | Hoàn thành (27 test) | Chat, sao lưu, luồng end-to-end còn thiếu |
| 5 | Giới hạn tần suất đăng nhập theo IP | Hoàn thành cho đăng nhập | Quên mật khẩu theo IP: chưa, cần đổi schema |
| 6 | Nâng Next 15 → 16 | Thử nghiệm trên `claude/next16-upgrade` | Build đạt cục bộ; chờ kiểm chứng chạy thật trước khi merge |
| 7 | Tài liệu PROJECT_STATUS.md và TASKS.md | Hoàn thành | Đã sửa theo trạng thái deploy thực tế |
| 8 | Dự án giao hàng Xanh SM / CamNow | Tạm dừng | Cần tài liệu yêu cầu và quyết định phạm vi |
