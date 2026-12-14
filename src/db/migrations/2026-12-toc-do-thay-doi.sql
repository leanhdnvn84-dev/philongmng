-- Làm mới ngay khi có thay đổi + đo tốc độ.
-- 1) thay_doi: mỗi bảng một dòng, tăng phiên bản sau mỗi lệnh ghi. Trình duyệt nghe bảng này qua Supabase Realtime
--    (chỉ thấy tên bảng và số phiên bản, không thấy dữ liệu) rồi tự tải lại danh sách đang mở.
-- 2) toc_do: thời gian tải trang và gọi API đo trên máy người dùng (chỉ server ghi và đọc).

CREATE TABLE IF NOT EXISTS public.thay_doi (
  bang TEXT PRIMARY KEY,
  phien_ban BIGINT NOT NULL DEFAULT 0,
  luc TIMESTAMPTZ NOT NULL DEFAULT now()
);
ALTER TABLE public.thay_doi ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS thay_doi_doc ON public.thay_doi;
CREATE POLICY thay_doi_doc ON public.thay_doi FOR SELECT TO authenticated USING (true);
REVOKE ALL ON public.thay_doi FROM anon;
GRANT SELECT ON public.thay_doi TO authenticated;

CREATE OR REPLACE FUNCTION public.ghi_thay_doi() RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  INSERT INTO public.thay_doi (bang, phien_ban, luc) VALUES (TG_TABLE_NAME, 1, now())
  ON CONFLICT (bang) DO UPDATE SET phien_ban = public.thay_doi.phien_ban + 1, luc = now();
  RETURN NULL;
END $$;
REVOKE ALL ON FUNCTION public.ghi_thay_doi() FROM PUBLIC, anon, authenticated;

-- một trigger mỗi lệnh (không phải mỗi dòng) trên các bảng dữ liệu nghiệp vụ; bỏ qua bảng nhật ký, đăng nhập, phiên làm việc
DO $$
DECLARE t TEXT;
BEGIN
  FOR t IN SELECT tablename FROM pg_tables WHERE schemaname = 'public' AND tablename NOT IN (
    'thay_doi', 'toc_do', 'audit_logs', 'data_audit_archive', 'lich_su_dang_nhap', 'lich_su_in', 'dang_nhap_sai', 'dat_lai_mat_khau',
    'doi_ma', 'legacy_auth', 'sys_id_sequence', 'chat_doc', 'hien_dien', 'push_dang_ky', 'sao_luu', 'nhat_ky_email_canh_bao', 'canh_bao_ngay',
    'telegram_lien_ket', 'telegram_ma_lien_ket', 'telegram_xac_nhan')
  LOOP
    EXECUTE format('DROP TRIGGER IF EXISTS tg_thay_doi ON public.%I', t);
    EXECUTE format('CREATE TRIGGER tg_thay_doi AFTER INSERT OR UPDATE OR DELETE ON public.%I FOR EACH STATEMENT EXECUTE FUNCTION public.ghi_thay_doi()', t);
    INSERT INTO public.thay_doi (bang) VALUES (t) ON CONFLICT DO NOTHING;
  END LOOP;
END $$;

DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_publication_tables WHERE pubname = 'supabase_realtime' AND schemaname = 'public' AND tablename = 'thay_doi') THEN
    ALTER PUBLICATION supabase_realtime ADD TABLE public.thay_doi;
  END IF;
END $$;

CREATE TABLE IF NOT EXISTS public.toc_do (
  id BIGSERIAL PRIMARY KEY,
  luc TIMESTAMPTZ NOT NULL DEFAULT now(),
  user_id UUID,
  loai TEXT NOT NULL,          -- 'trang' | 'api'
  duong TEXT NOT NULL,         -- đường dẫn, bỏ phần ?…
  ms INTEGER NOT NULL,         -- thời gian đo trên máy người dùng
  may_chu_ms INTEGER,          -- phần thời gian ở server (Server-Timing), nếu có
  mang TEXT                    -- loại mạng trình duyệt báo (4g, wifi…)
);
CREATE INDEX IF NOT EXISTS toc_do_luc ON public.toc_do (luc);
ALTER TABLE public.toc_do ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.toc_do FROM anon, authenticated;
