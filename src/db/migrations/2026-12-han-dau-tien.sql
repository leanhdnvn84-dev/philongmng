-- Kế hoạch bảo trì chưa có lần nào: hạn đầu tiên = ngày tạo kế hoạch + chu kỳ (bỏ cảnh báo "CHỜ NGÀY GỐC").
BEGIN;
CREATE OR REPLACE VIEW public.v_lich_bao_tri WITH (security_invoker = true) AS
WITH base AS (
  SELECT l.*, kv.tang, kv.ten_khu_vuc, hm.ten_hang_muc, hm.nhom,
    COALESCE(l.chu_ky_ngay, hm.chu_ky_mac_dinh) AS chu_ky,
    COALESCE(l.canh_bao_truoc_ngay, hm.canh_bao_truoc_ngay, 7) AS canh_bao_truoc,
    (SELECT max(n.ngay_thuc_hien) FROM public.nhat_ky_bao_tri n
      WHERE n.id_khu_vuc = l.id_khu_vuc AND n.id_hang_muc = l.id_hang_muc) AS ngay_goc_gan_nhat
  FROM public.lich_bao_tri l
  LEFT JOIN public.khu_vuc kv ON kv.id = l.id_khu_vuc
  LEFT JOIN public.hang_muc_bao_tri hm ON hm.id = l.id_hang_muc
), calc AS (
  -- chưa có lần bảo trì nào: hạn đầu tiên = ngày tạo kế hoạch + chu kỳ (kế hoạch đang chạy)
  SELECT b.*, (coalesce(b.ngay_goc_gan_nhat, CASE WHEN lower(coalesce(b.trang_thai,'')) NOT LIKE '%ngưng%'
      THEN (b.created_at AT TIME ZONE 'Asia/Ho_Chi_Minh')::date END) + b.chu_ky) AS ngay_ke_tiep
  FROM base b
), con AS (
  SELECT c.*, c.ngay_ke_tiep - public.today_vn() AS so_ngay_con_lai FROM calc c
)
SELECT c.*, CASE
  WHEN lower(coalesce(c.trang_thai,'')) LIKE '%ngưng%' THEN 'TẠM NGƯNG'
  WHEN c.chu_ky IS NULL THEN 'THIẾU CHU KỲ'
  WHEN c.so_ngay_con_lai < 0 THEN 'TRỄ LỊCH'
  WHEN c.so_ngay_con_lai = 0 THEN 'ĐẾN HẠN HÔM NAY'
  WHEN c.so_ngay_con_lai <= c.canh_bao_truoc THEN 'SẮP ĐẾN HẠN'
  ELSE 'CÒN LỊCH' END AS canh_bao
FROM con c;
COMMIT;
