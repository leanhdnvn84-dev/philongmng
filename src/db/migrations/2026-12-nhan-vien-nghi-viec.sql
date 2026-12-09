-- Nhân viên nghỉ việc: trạng thái "Đang làm việc / Nghỉ việc", bàn giao việc đang mở, khóa tài khoản.

UPDATE public.nhan_vien SET trang_thai = 'Đang làm việc' WHERE trang_thai IS NULL OR trang_thai IN ('Hoạt động', '');
UPDATE public.nhan_vien SET trang_thai = 'Nghỉ việc' WHERE trang_thai = 'Ngưng hoạt động';
ALTER TABLE public.nhan_vien ALTER COLUMN trang_thai SET DEFAULT 'Đang làm việc';

-- Danh sách việc người này đang giữ, cần bàn giao trước khi nghỉ việc.
CREATE OR REPLACE FUNCTION public.ds_ban_giao_nhan_vien(p_id TEXT) RETURNS JSONB LANGUAGE sql STABLE AS $$
  SELECT coalesce(jsonb_agg(x ORDER BY x->>'thu_tu', x->>'id'), '[]'::jsonb) FROM (
    SELECT jsonb_build_object('thu_tu', '1', 'loai', 'Công việc', 'vai_tro', 'Người thực hiện', 'id', id, 'noi_dung', noi_dung, 'trang_thai', trang_thai, 'han', deadline) x
      FROM public.cong_viec WHERE id_nguoi_thuc_hien = p_id AND coalesce(trang_thai, '') <> 'Hoàn thành'
    UNION ALL
    SELECT jsonb_build_object('thu_tu', '2', 'loai', 'Công việc', 'vai_tro', 'Người làm cùng', 'id', id, 'noi_dung', noi_dung, 'trang_thai', trang_thai, 'han', deadline)
      FROM public.cong_viec WHERE p_id = ANY (regexp_split_to_array(coalesce(nguoi_lam_cung, ''), '\s*,\s*')) AND coalesce(trang_thai, '') <> 'Hoàn thành'
    UNION ALL
    SELECT jsonb_build_object('thu_tu', '3', 'loai', 'Việc hằng ngày', 'vai_tro', 'Người thực hiện', 'id', id, 'noi_dung', noi_dung, 'trang_thai', trang_thai, 'han', ngay)
      FROM public.cong_viec_hang_ngay WHERE id_nguoi_thuc_hien = p_id AND coalesce(trang_thai, '') <> 'Hoàn thành'
    UNION ALL
    SELECT jsonb_build_object('thu_tu', '4', 'loai', 'Kế hoạch bảo trì', 'vai_tro', 'Người phụ trách', 'id', l.id,
        'noi_dung', concat_ws(' · ', h.ten_hang_muc, k.ten_khu_vuc), 'trang_thai', l.trang_thai, 'han', NULL)
      FROM public.lich_bao_tri l LEFT JOIN public.hang_muc_bao_tri h ON h.id = l.id_hang_muc LEFT JOIN public.khu_vuc k ON k.id = l.id_khu_vuc
      WHERE l.id_nguoi_phu_trach = p_id
    UNION ALL
    SELECT jsonb_build_object('thu_tu', '5', 'loai', 'Thiết bị', 'vai_tro', CASE WHEN id_nguoi_su_dung = p_id THEN 'Người sử dụng' ELSE 'Người quản lý' END,
        'id', id, 'noi_dung', ten_thiet_bi, 'trang_thai', trang_thai, 'han', NULL)
      FROM public.thiet_bi WHERE id_nguoi_su_dung = p_id OR id_nguoi_quan_ly = p_id
    UNION ALL
    SELECT jsonb_build_object('thu_tu', '6', 'loai', 'Khách hàng tiềm năng', 'vai_tro', 'Người phụ trách', 'id', id, 'noi_dung', ten_khach_hang, 'trang_thai', trang_thai, 'han', ngay_hen_lien_he)
      FROM public.khach_hang_tiem_nang WHERE id_nguoi_phu_trach = p_id AND coalesce(trang_thai, '') NOT IN ('Đã ký', 'Không thành công')
  ) t
$$;

-- Cho nghỉ việc: bàn giao mọi việc đang mở cho p_nhan, khóa tài khoản, gỡ liên kết Telegram. Tất cả hoặc không gì cả.
CREATE OR REPLACE FUNCTION public.nghi_viec_nhan_vien(p_id TEXT, p_nhan TEXT, p_ngay DATE, p_ly_do TEXT, p_nguoi TEXT) RETURNS JSONB LANGUAGE plpgsql AS $$
DECLARE nv RECORD; nhan RECORD; ds JSONB; tk INT := 0;
BEGIN
  SELECT * INTO nv FROM public.nhan_vien WHERE id = p_id FOR UPDATE;
  IF NOT FOUND THEN RAISE EXCEPTION 'NV_KHONG_TON_TAI'; END IF;
  IF nv.trang_thai = 'Nghỉ việc' THEN RAISE EXCEPTION 'NV_DA_NGHI'; END IF;
  IF coalesce(trim(p_ly_do), '') = '' THEN RAISE EXCEPTION 'THIEU_LY_DO'; END IF;
  ds := public.ds_ban_giao_nhan_vien(p_id);
  IF jsonb_array_length(ds) > 0 THEN
    IF coalesce(p_nhan, '') = '' THEN RAISE EXCEPTION 'CAN_BAN_GIAO:%', jsonb_array_length(ds); END IF;
    IF p_nhan = p_id THEN RAISE EXCEPTION 'NHAN_LA_CHINH_MINH'; END IF;
    SELECT * INTO nhan FROM public.nhan_vien WHERE id = p_nhan;
    IF NOT FOUND OR nhan.trang_thai = 'Nghỉ việc' THEN RAISE EXCEPTION 'NGUOI_NHAN_KHONG_HOP_LE'; END IF;

    UPDATE public.cong_viec SET id_nguoi_thuc_hien = p_nhan WHERE id_nguoi_thuc_hien = p_id AND coalesce(trang_thai, '') <> 'Hoàn thành';
    -- người làm cùng: thay bằng người nhận (không lặp nếu người nhận đã có trong danh sách)
    UPDATE public.cong_viec SET nguoi_lam_cung = (
        SELECT string_agg(DISTINCT v, ',') FROM unnest(array_replace(regexp_split_to_array(nguoi_lam_cung, '\s*,\s*'), p_id, p_nhan)) v
        WHERE v <> '' AND v IS DISTINCT FROM id_nguoi_thuc_hien)
      WHERE p_id = ANY (regexp_split_to_array(coalesce(nguoi_lam_cung, ''), '\s*,\s*')) AND coalesce(trang_thai, '') <> 'Hoàn thành';
    UPDATE public.cong_viec_hang_ngay SET id_nguoi_thuc_hien = p_nhan WHERE id_nguoi_thuc_hien = p_id AND coalesce(trang_thai, '') <> 'Hoàn thành';
    UPDATE public.lich_bao_tri SET id_nguoi_phu_trach = p_nhan WHERE id_nguoi_phu_trach = p_id;
    INSERT INTO public.lich_su_chuyen_thiet_bi (ngay_chuyen, id_thiet_bi, ten_thiet_bi, tu_nguoi_dung, den_nguoi_dung, ly_do)
      SELECT coalesce(p_ngay, public.today_vn()), id, ten_thiet_bi, nv.ho_ten, nhan.ho_ten, 'Bàn giao do nghỉ việc: ' || p_ly_do
      FROM public.thiet_bi WHERE id_nguoi_su_dung = p_id;
    UPDATE public.thiet_bi SET id_nguoi_su_dung = p_nhan WHERE id_nguoi_su_dung = p_id;
    UPDATE public.thiet_bi SET id_nguoi_quan_ly = p_nhan WHERE id_nguoi_quan_ly = p_id;
    UPDATE public.khach_hang_tiem_nang SET id_nguoi_phu_trach = p_nhan
      WHERE id_nguoi_phu_trach = p_id AND coalesce(trang_thai, '') NOT IN ('Đã ký', 'Không thành công');
  END IF;

  UPDATE public.users SET trang_thai = 'Khóa' WHERE id_nhan_vien = p_id AND trang_thai <> 'Khóa';
  GET DIAGNOSTICS tk = ROW_COUNT;
  DELETE FROM public.telegram_lien_ket WHERE user_id IN (SELECT id FROM public.users WHERE id_nhan_vien = p_id);
  UPDATE public.nhan_vien SET trang_thai = 'Nghỉ việc',
    extra = jsonb_set(coalesce(extra, '{}'::jsonb), '{NGHI_VIEC}', jsonb_build_object('ngay', coalesce(p_ngay, public.today_vn()), 'ly_do', p_ly_do,
      'nguoi', p_nguoi, 'ban_giao_cho', nullif(p_nhan, ''), 'so_viec', jsonb_array_length(ds)))
  WHERE id = p_id;
  RETURN jsonb_build_object('so_viec', jsonb_array_length(ds), 'tai_khoan_khoa', tk);
END $$;

REVOKE ALL ON FUNCTION public.ds_ban_giao_nhan_vien(TEXT), public.nghi_viec_nhan_vien(TEXT, TEXT, DATE, TEXT, TEXT) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.ds_ban_giao_nhan_vien(TEXT), public.nghi_viec_nhan_vien(TEXT, TEXT, DATE, TEXT, TEXT) TO service_role;
