---
name: verification-evidence
description: Use before reporting any task as done, fixed, passing or working. Requires real command output from this session as evidence and a three-part status report.
---

# Bằng chứng trước khi báo xong

1. Chạy các lệnh kiểm tra liên quan và đọc đầu ra thật. Không dùng kết quả từ phiên cũ.
2. Với giao diện: chụp màn hình (Playwright, deviceScaleFactor 2 khi là ảnh để người xem); kiểm tra console lỗi.
3. Với API: gọi thật, ghi mã HTTP và thân phản hồi; kiểm tra trường hợp không có quyền.
4. Báo cáo theo ba nhóm: **Đã làm (có bằng chứng: lệnh + kết quả)**, **Chưa làm**, **Không thể làm (lý do)**.
5. Nếu không chạy được kiểm tra: nói rõ "chưa kiểm chứng" và lý do. Không suy đoán là đạt.
