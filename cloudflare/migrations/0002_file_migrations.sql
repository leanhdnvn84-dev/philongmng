-- Ghi nhớ tệp Google Drive đã chuyển sang R2 (chạy lại việc chuyển không tạo bản trùng).
CREATE TABLE IF NOT EXISTS file_migrations (drive_id TEXT PRIMARY KEY, file_id TEXT NOT NULL, kind TEXT, created TEXT);
