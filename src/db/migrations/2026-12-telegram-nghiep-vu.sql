-- Telegram nghiệp vụ: xác nhận hai bước cho duyệt đề xuất và nhập/xuất kho.
-- Cột id_cong_viec giữ mã đối tượng của bất kỳ thao tác nào (tên giữ nguyên để tương thích dữ liệu cũ).
ALTER TABLE public.telegram_xac_nhan ADD COLUMN IF NOT EXISTS du_lieu JSONB NOT NULL DEFAULT '{}'::jsonb;
