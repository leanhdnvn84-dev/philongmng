-- Giữ chỗ gửi cảnh báo email trong ngày: mỗi loại cảnh báo chỉ được giữ chỗ một lần mỗi ngày,
-- nên hai lượt chạy cùng lúc không gửi trùng. Chạy file này trong Supabase SQL Editor TRƯỚC khi deploy.
CREATE TABLE IF NOT EXISTS public.canh_bao_ngay (
  ma_canh_bao TEXT NOT NULL,
  ngay DATE NOT NULL,
  giu_luc TIMESTAMPTZ NOT NULL DEFAULT now(),
  PRIMARY KEY (ma_canh_bao, ngay));
ALTER TABLE public.canh_bao_ngay ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.canh_bao_ngay FROM anon, authenticated;
