---
name: project-memory
description: Use to read or update the business and technical memory of the current project. Keeps each project isolated; never copies facts between projects.
---

# Bộ nhớ theo dự án

- Thư mục: `~/.claude/memory/<slug>/` với `BUSINESS.md`, `TECH.md`, `DECISIONS.md`. Hook SessionStart tự tạo mẫu nếu chưa có và không ghi đè.
- Trước khi làm việc: đọc các file này nếu có.
- Khi học được thông tin mới đã xác minh: thêm vào file đúng loại, kèm nguồn (file/dòng, lệnh, hoặc người cung cấp) và ngày.
- Không bao giờ chép nội dung từ slug khác. Không lưu khóa, mật khẩu, dữ liệu cá nhân của khách.
- Tài liệu kỹ thuật chính thức nằm trong repo (`docs/`); bộ nhớ chỉ là ghi chú làm việc.
