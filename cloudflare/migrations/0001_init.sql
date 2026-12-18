-- Lưu dữ liệu theo đúng mô hình Google Sheets để Code.gs chạy không đổi (Đợt 1).
-- Mỗi sheet = một dòng trong `sheets` (tiêu đề cột); mỗi dòng dữ liệu = một dòng trong `rows` (mảng JSON giá trị hiển thị).
CREATE TABLE IF NOT EXISTS sheets (
  name    TEXT PRIMARY KEY,
  headers TEXT NOT NULL DEFAULT '[]',
  ver     INTEGER NOT NULL DEFAULT 1
);
CREATE TABLE IF NOT EXISTS rows (
  id    INTEGER PRIMARY KEY AUTOINCREMENT,
  sheet TEXT NOT NULL,
  pos   REAL NOT NULL,
  ver   INTEGER NOT NULL DEFAULT 1,
  data  TEXT NOT NULL
);
CREATE INDEX IF NOT EXISTS rows_sheet_pos ON rows(sheet, pos);
-- Thay Script Properties (phiên đăng nhập, cấu hình).
CREATE TABLE IF NOT EXISTS props (k TEXT PRIMARY KEY, v TEXT NOT NULL);
-- Thay Google Drive: siêu dữ liệu ở D1, nội dung ở R2 (khóa = id).
CREATE TABLE IF NOT EXISTS folders (id TEXT PRIMARY KEY, name TEXT NOT NULL, parent TEXT);
CREATE TABLE IF NOT EXISTS files (id TEXT PRIMARY KEY, name TEXT NOT NULL, mime TEXT, size INTEGER, folder TEXT, created TEXT);
-- Email tạm chưa gửi (đã chốt: tắt email giai đoạn đầu) – lưu lại để gửi sau khi có dịch vụ email.
CREATE TABLE IF NOT EXISTS mail_outbox (id INTEGER PRIMARY KEY AUTOINCREMENT, created TEXT, recipients TEXT, subject TEXT, body TEXT, status TEXT);
-- Chốt kiểm tra phiên bản: chèn 1 vào đây làm hỏng cả giao dịch khi có xung đột ghi.
CREATE TABLE IF NOT EXISTS _guard (v INTEGER CHECK (v = 0));
