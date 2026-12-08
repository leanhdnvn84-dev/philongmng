-- Telegram giai đoạn 2: liên kết tài khoản, mã xác nhận nút bấm. Chỉ server (service role) đọc ghi.
CREATE TABLE IF NOT EXISTS public.telegram_ma_lien_ket (
  ma TEXT PRIMARY KEY,
  user_id UUID NOT NULL REFERENCES public.users(id) ON DELETE CASCADE,
  het_han TIMESTAMPTZ NOT NULL);
CREATE TABLE IF NOT EXISTS public.telegram_lien_ket (
  telegram_id TEXT PRIMARY KEY,
  user_id UUID NOT NULL REFERENCES public.users(id) ON DELETE CASCADE,
  ngay_lien_ket TIMESTAMPTZ NOT NULL DEFAULT now());
CREATE TABLE IF NOT EXISTS public.telegram_xac_nhan (
  ma TEXT PRIMARY KEY,
  telegram_id TEXT NOT NULL,
  user_id UUID NOT NULL REFERENCES public.users(id) ON DELETE CASCADE,
  id_cong_viec TEXT NOT NULL,
  hanh_dong TEXT NOT NULL,
  het_han TIMESTAMPTZ NOT NULL,
  da_dung BOOLEAN NOT NULL DEFAULT false);
ALTER TABLE public.telegram_ma_lien_ket ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.telegram_lien_ket ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.telegram_xac_nhan ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.telegram_ma_lien_ket, public.telegram_lien_ket, public.telegram_xac_nhan FROM anon, authenticated;
