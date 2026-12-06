---
name: safe-change-backup
description: Use before modifying any existing project file, migration, or configuration. Verifies the current state, confirms a backup exists, and checks that existing features still work afterward.
---

# Sửa an toàn trên dự án đang chạy

Trước khi sửa:
1. `git status` và `git log --oneline -5`. Ghi lại thay đổi chưa commit.
2. Tạo git tag sao lưu (không ghi đè): `git tag backup/<topic>-$(date +%Y%m%d-%H%M)`. Nếu không phải repo git, copy thư mục vào `~/.claude/backups/manual/`.
3. Chạy lệnh kiểm tra có sẵn của dự án (build, test, lint) để có đường cơ sở. Ghi kết quả.
4. Liệt kê chức năng đang hoạt động sẽ bị ảnh hưởng.

Sau khi sửa:
1. Chạy lại đúng các lệnh ở bước 3. So sánh với đường cơ sở.
2. Nếu có chức năng mới hỏng: khôi phục từ bản sao lưu cho phần đó, không `git reset --hard`.
3. Hook `pretool-backup.sh` cũng lưu bản trước mỗi lần Edit/Write tại `~/.claude/backups/projects/`.
