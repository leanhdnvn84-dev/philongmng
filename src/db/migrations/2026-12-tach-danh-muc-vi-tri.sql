-- Tách danh mục: tòa nhà riêng, khách thuê riêng, danh mục vị trí (khu_vuc) gắn với tòa nhà và tầng.
-- Chạy được nhiều lần.

-- 1. Vị trí gắn tòa nhà (bắt buộc trên form) và tầng cho thuê (không bắt buộc)
ALTER TABLE public.khu_vuc ADD COLUMN IF NOT EXISTS id_toa_nha TEXT REFERENCES public.toa_nha(id) ON DELETE RESTRICT;
ALTER TABLE public.khu_vuc ADD COLUMN IF NOT EXISTS id_tang TEXT REFERENCES public.tang(id) ON DELETE SET NULL;
CREATE INDEX IF NOT EXISTS khu_vuc_id_toa_nha_idx ON public.khu_vuc (id_toa_nha);
CREATE INDEX IF NOT EXISTS khu_vuc_id_tang_idx ON public.khu_vuc (id_tang);

-- 2. Gán chắc chắn: "Tầng N" và "Tầng Hầm" là tầng của tòa Nguyễn Văn Linh (mọi văn phòng cho thuê đều ở đó);
--    "Tầng 10 chung 3 VP" là tầng 10; khu "152 Hàm Nghi" thuộc tòa Hàm Nghi.
--    Không tự gán: "Toà nhà" (thang máy, thang cuốn, máy phát, dùng chung) và "Nhà" (villa) để người dùng chọn.
UPDATE public.khu_vuc k SET id_toa_nha = t.id_toa_nha, id_tang = t.id
FROM public.tang t
WHERE k.id_toa_nha IS NULL AND t.id_toa_nha = '52nguyenvanlinh'
  AND t.id = CASE
    WHEN k.tang ~ '^Tầng [0-9]+$' THEN 'NVL-T' || lpad(substring(k.tang from '[0-9]+'), 2, '0')
    WHEN k.tang = 'Tầng 10 chung 3 VP' THEN 'NVL-T10'
    WHEN k.tang = 'Tầng Hầm' THEN 'NVL-HAM'
  END;
UPDATE public.khu_vuc SET id_toa_nha = '152hamnghi' WHERE id_toa_nha IS NULL AND tang = '152 Hàm Nghi'
  AND EXISTS (SELECT 1 FROM public.toa_nha WHERE id = '152hamnghi');

-- 3. Khách đang thuê chưa có tầng: lấy tầng của hợp đồng đang thuê tạo sớm nhất (giống cách trang Mặt bằng đồng bộ)
UPDATE public.khach_thue k SET id_tang = h.id_tang
FROM (SELECT DISTINCT ON (id_khach_thue) id_khach_thue, id_tang FROM public.thue_mat_bang
      WHERE trang_thai = 'Đang thuê' AND id_tang IS NOT NULL ORDER BY id_khach_thue, created_at, id) h
WHERE k.id = h.id_khach_thue AND k.id_tang IS NULL AND k.trang_thai = 'Đang thuê';

-- 4. Danh sách mọi tầng khách đang thuê (một khách có thể thuê nhiều tầng)
CREATE OR REPLACE VIEW public.v_khach_thue WITH (security_invoker = true) AS
 SELECT id, ten_khach_thue, nguoi_lien_he, dien_thoai, email, dia_chi, ma_so_thue, id_tang, dien_tich, ngay_bat_dau, ngay_ket_thuc,
    trang_thai, ghi_chu, extra, created_at, updated_at,
    ngay_ket_thuc - today_vn() AS so_ngay_con_lai,
    CASE
      WHEN ngay_ket_thuc IS NULL THEN ''::text
      WHEN ngay_ket_thuc < today_vn() THEN 'ĐÃ HẾT HẠN'::text
      WHEN (ngay_ket_thuc - today_vn()) <= 60 THEN 'SẮP HẾT HẠN'::text
      ELSE ''::text
    END AS canh_bao,
    (SELECT string_agg(t.ten_tang, ', ' ORDER BY t.id) FROM public.thue_mat_bang h JOIN public.tang t ON t.id = h.id_tang
      WHERE h.id_khach_thue = k.id AND h.trang_thai = 'Đang thuê') AS cac_tang
   FROM public.khach_thue k;
