-- Trạng thái online: mỗi người dùng đang mở app ghi thời điểm "còn hoạt động" (heartbeat ~60 giây).
-- Chỉ ghi/đọc qua API server (service role). Bảng mới, không ảnh hưởng dữ liệu hiện có.
CREATE TABLE IF NOT EXISTS public.hien_dien (
  user_key TEXT PRIMARY KEY,
  last_seen TIMESTAMPTZ NOT NULL DEFAULT now());
ALTER TABLE public.hien_dien ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.hien_dien FROM anon, authenticated;
