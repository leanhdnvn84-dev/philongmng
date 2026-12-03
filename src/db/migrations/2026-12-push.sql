-- Thông báo đẩy (web push): mỗi thiết bị/trình duyệt đã bật thông báo có một dòng.
-- Chỉ ghi/đọc qua API server (service role). Bảng mới, không ảnh hưởng dữ liệu hiện có.
CREATE TABLE IF NOT EXISTS public.push_dang_ky (
  id BIGSERIAL PRIMARY KEY,
  user_key TEXT NOT NULL,
  endpoint TEXT NOT NULL UNIQUE,
  p256dh TEXT NOT NULL,
  auth_key TEXT NOT NULL,
  tao_luc TIMESTAMPTZ NOT NULL DEFAULT now());
CREATE INDEX IF NOT EXISTS push_dang_ky_user_idx ON public.push_dang_ky (user_key);
ALTER TABLE public.push_dang_ky ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.push_dang_ky FROM anon, authenticated;
