-- Chuẩn hóa bảo trì (mục A, C, D, E, F của bản phân tích 12/2026).

-- A. Kế hoạch chưa từng có nhật ký nào: chuyển Tạm ngưng (không xóa), bật lại khi cần.
UPDATE public.lich_bao_tri l SET trang_thai = 'Tạm ngưng',
  ghi_chu = concat_ws(E'\n', nullif(l.ghi_chu, ''), 'Tạm ngưng vì chưa có lần bảo trì nào (chuẩn hóa 12/2026)')
WHERE coalesce(l.trang_thai, '') <> 'Tạm ngưng'
  AND NOT EXISTS (SELECT 1 FROM public.nhat_ky_bao_tri n WHERE n.id_khu_vuc = l.id_khu_vuc AND n.id_hang_muc = l.id_hang_muc);

-- C. Trạng thái kế hoạch chỉ còn Hoạt động / Tạm ngưng ("chờ ngày gốc" là cảnh báo, không phải trạng thái).
UPDATE public.lich_bao_tri SET trang_thai = 'Hoạt động' WHERE trang_thai IS NULL OR trang_thai NOT IN ('Hoạt động', 'Tạm ngưng');
ALTER TABLE public.lich_bao_tri ALTER COLUMN trang_thai SET DEFAULT 'Hoạt động';
ALTER TABLE public.lich_bao_tri DROP CONSTRAINT IF EXISTS lich_bao_tri_trang_thai_chuan;
ALTER TABLE public.lich_bao_tri ADD CONSTRAINT lich_bao_tri_trang_thai_chuan CHECK (trang_thai IN ('Hoạt động', 'Tạm ngưng'));

-- D. Chu kỳ: hạng mục lấy chu kỳ mà các kế hoạch dùng nhiều nhất nếu chỉ lệch 1 ngày (30/31, 90/91),
--    rồi bỏ chu kỳ / số ngày cảnh báo riêng của kế hoạch khi trùng hoặc chỉ lệch 1 ngày so với hạng mục.
UPDATE public.hang_muc_bao_tri h SET chu_ky_mac_dinh = m.ck
FROM (
  SELECT DISTINCT ON (id_hang_muc) id_hang_muc, chu_ky_ngay AS ck
  FROM public.lich_bao_tri WHERE chu_ky_ngay IS NOT NULL
  GROUP BY id_hang_muc, chu_ky_ngay ORDER BY id_hang_muc, count(*) DESC, chu_ky_ngay
) m
WHERE h.id = m.id_hang_muc AND h.chu_ky_mac_dinh IS NOT NULL AND abs(h.chu_ky_mac_dinh - m.ck) = 1;

UPDATE public.lich_bao_tri l SET chu_ky_ngay = NULL
FROM public.hang_muc_bao_tri h
WHERE h.id = l.id_hang_muc AND l.chu_ky_ngay IS NOT NULL AND h.chu_ky_mac_dinh IS NOT NULL
  AND abs(l.chu_ky_ngay - h.chu_ky_mac_dinh) <= 1;

UPDATE public.lich_bao_tri l SET canh_bao_truoc_ngay = NULL
FROM public.hang_muc_bao_tri h
WHERE h.id = l.id_hang_muc AND l.canh_bao_truoc_ngay = coalesce(h.canh_bao_truoc_ngay, 7);

-- E. Đơn vị thực hiện: một ô duy nhất là nhà thầu; gắn nhà thầu cho nhật ký mới ghi bằng chữ.
UPDATE public.nhat_ky_bao_tri n SET id_nha_thau = t.id
FROM public.nha_thau t
WHERE n.id_nha_thau IS NULL AND nullif(trim(n.don_vi_thuc_hien), '') IS NOT NULL
  AND lower(trim(t.ten_cong_ty)) = lower(CASE WHEN trim(n.don_vi_thuc_hien) = 'Nội bộ' THEN 'Nhân viên Phi Long' ELSE trim(n.don_vi_thuc_hien) END);

-- F. Ngày kế tiếp của nhật ký luôn tính theo chu kỳ của kế hoạch (bỏ ngày nhập sẵn từ file cũ),
--    cảnh báo "sắp đến hạn" dùng cùng số ngày cảnh báo với kế hoạch.
CREATE OR REPLACE VIEW public.v_nhat_ky_bao_tri WITH (security_invoker = true) AS
WITH base AS (
  SELECT n.id, n.id_lich, n.id_khu_vuc, n.id_hang_muc, n.id_thiet_bi, n.ngay_thuc_hien, n.id_nguoi_thuc_hien, n.id_nha_thau,
    n.noi_dung_thuc_hien, n.ket_qua, n.trang_thai, n.ghi_chu, n.extra, n.created_at, n.updated_at, n.don_vi_thuc_hien, n.chi_phi,
    n.ngay_thuc_hien + ck.chu_ky AS ngay_ke_tiep, ck.canh_bao_truoc,
    EXISTS (SELECT 1 FROM public.nhat_ky_bao_tri m
      WHERE m.id_khu_vuc = n.id_khu_vuc AND m.id_hang_muc = n.id_hang_muc AND m.ngay_thuc_hien > n.ngay_thuc_hien) AS da_co_lan_sau
  FROM public.nhat_ky_bao_tri n
  LEFT JOIN LATERAL (
    SELECT coalesce(l.chu_ky_ngay, hm.chu_ky_mac_dinh) AS chu_ky,
      coalesce(l.canh_bao_truoc_ngay, hm.canh_bao_truoc_ngay, 7) AS canh_bao_truoc
    FROM public.hang_muc_bao_tri hm
    LEFT JOIN public.lich_bao_tri l ON l.id = (
      SELECT p.id FROM public.lich_bao_tri p
      WHERE p.id_khu_vuc = n.id_khu_vuc AND p.id_hang_muc = n.id_hang_muc
      ORDER BY (p.id = n.id_lich) DESC, (p.trang_thai = 'Hoạt động') DESC, p.id LIMIT 1)
    WHERE hm.id = n.id_hang_muc
  ) ck ON true
)
SELECT id, id_lich, id_khu_vuc, id_hang_muc, id_thiet_bi, ngay_thuc_hien, id_nguoi_thuc_hien, id_nha_thau,
  noi_dung_thuc_hien, ket_qua, trang_thai, ghi_chu, extra, created_at, updated_at, don_vi_thuc_hien, chi_phi,
  ngay_ke_tiep, da_co_lan_sau,
  CASE
    WHEN da_co_lan_sau THEN 'ĐÃ BẢO TRÌ'
    WHEN ngay_ke_tiep IS NULL THEN NULL
    WHEN ngay_ke_tiep < public.today_vn() THEN 'TRỄ HẠN'
    WHEN ngay_ke_tiep = public.today_vn() THEN 'ĐẾN HẠN'
    WHEN ngay_ke_tiep - public.today_vn() <= canh_bao_truoc THEN 'SẮP ĐẾN HẠN'
    ELSE 'MỚI BẢO TRÌ'
  END AS canh_bao
FROM base;
