-- Chuyển nhật ký bảo trì về đúng vị trí theo chuẩn vị trí mới.
-- Thang cuốn (HM0009, HM0010): Tầng hầm / Khu chung NVL -> NVL-THANG-CUON (KV0019)
-- Máy phát (HM0012, HM0004): Tầng hầm -> NVL-MAY-PHAT (KV0020)
-- PCCC Hàm Nghi (HM0015): Euro Villa -> HNG-CHUNG (KV0028)
-- Kế hoạch: kế hoạch ở vị trí mới nhận chu kỳ, cảnh báo, người phụ trách của kế hoạch cũ và chuyển Hoạt động;
-- kế hoạch cũ chuyển Tạm ngưng (không xóa). Ngày thực hiện giữ nguyên.
CREATE TEMP TABLE chuyen (hm text, kv_cu text, kv_moi text, lb_cu text, lb_moi text) ON COMMIT DROP;
INSERT INTO chuyen VALUES
  ('HM0009', 'KV0023', 'KV0019', 'LB0390', 'LB0378'),
  ('HM0010', 'KV0023', 'KV0019', 'LB0391', 'LB0379'),
  ('HM0010', 'KV0026', 'KV0019', 'LB0413', 'LB0379'),
  ('HM0012', 'KV0023', 'KV0020', 'LB0385', 'LB0381'),
  ('HM0004', 'KV0023', 'KV0020', 'LB0384', 'LB0380'),
  ('HM0015', 'KV0027', 'KV0028', NULL, 'LB0461');

-- kế hoạch mới lấy thiết lập từ kế hoạch cũ có nhiều nhật ký nhất
UPDATE public.lich_bao_tri m SET
  chu_ky_ngay = c.chu_ky_ngay, canh_bao_truoc_ngay = c.canh_bao_truoc_ngay,
  id_nguoi_phu_trach = coalesce(m.id_nguoi_phu_trach, c.id_nguoi_phu_trach), trang_thai = 'Hoạt động'
FROM (
  SELECT DISTINCT ON (ch.lb_moi) ch.lb_moi, l.chu_ky_ngay, l.canh_bao_truoc_ngay, l.id_nguoi_phu_trach
  FROM chuyen ch JOIN public.lich_bao_tri l ON l.id = ch.lb_cu
  ORDER BY ch.lb_moi, (SELECT count(*) FROM public.nhat_ky_bao_tri n WHERE n.id_lich = l.id) DESC
) c
WHERE m.id = c.lb_moi;

UPDATE public.nhat_ky_bao_tri n SET id_khu_vuc = ch.kv_moi, id_lich = ch.lb_moi
FROM chuyen ch WHERE n.id_hang_muc = ch.hm AND n.id_khu_vuc = ch.kv_cu;

UPDATE public.lich_bao_tri l SET trang_thai = 'Tạm ngưng',
  ghi_chu = concat_ws(E'\n', nullif(l.ghi_chu, ''), 'Đã chuyển sang ' || k.ma_khu_vuc || ' (' || ch.lb_moi || ')')
FROM chuyen ch JOIN public.khu_vuc k ON k.id = ch.kv_moi
WHERE l.id = ch.lb_cu;
