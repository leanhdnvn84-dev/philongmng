-- Dọn danh mục (12/2026)
-- 1. Mã nhân viên NT… trùng mã nhà thầu: đổi sang mã NV… mới, cập nhật mọi nơi đang dùng.
-- 2. "TK Elevator", "Thang máy HME" bị nhập nhầm vào danh bạ nhân viên: chuyển bản ghi sang nhà thầu, xóa khỏi danh bạ.
-- 3. Chặn mã trùng giữa hai danh mục về sau.
-- 4. Chuẩn hóa chữ, sửa nhà cung cấp ghi bằng chữ, ngưng 3 hạng mục bảo trì chung không còn dùng.

-- Đổi mã một nhân viên ở mọi cột khóa ngoại và trong danh sách "người làm cùng".
CREATE OR REPLACE FUNCTION public.doi_ma_nhan_vien(p_cu TEXT, p_moi TEXT) RETURNS VOID
LANGUAGE plpgsql SET search_path = public AS $$
DECLARE r RECORD;
BEGIN
  IF NOT EXISTS (SELECT 1 FROM nhan_vien WHERE id = p_cu) THEN RAISE EXCEPTION 'KHONG_CO:%', p_cu; END IF;
  IF EXISTS (SELECT 1 FROM nhan_vien WHERE id = p_moi) OR EXISTS (SELECT 1 FROM nha_thau WHERE id = p_moi) THEN
    RAISE EXCEPTION 'MA_DA_DUNG:%', p_moi;
  END IF;
  INSERT INTO nhan_vien SELECT (jsonb_populate_record(NULL::nhan_vien, to_jsonb(n) || jsonb_build_object('id', p_moi))).* FROM nhan_vien n WHERE n.id = p_cu;
  FOR r IN
    SELECT c.conrelid::regclass AS bang, a.attname AS cot FROM pg_constraint c
    JOIN pg_attribute a ON a.attrelid = c.conrelid AND a.attnum = ANY (c.conkey)
    WHERE c.contype = 'f' AND c.confrelid = 'public.nhan_vien'::regclass
  LOOP
    EXECUTE format('UPDATE %s SET %I = $1 WHERE %I = $2', r.bang, r.cot, r.cot) USING p_moi, p_cu;
  END LOOP;
  UPDATE cong_viec SET nguoi_lam_cung = (SELECT string_agg(CASE WHEN t = p_cu THEN p_moi ELSE t END, ', ' ORDER BY o)
    FROM unnest(regexp_split_to_array(trim(nguoi_lam_cung), '\s*,\s*')) WITH ORDINALITY x(t, o) WHERE t <> '')
  WHERE p_cu = ANY (regexp_split_to_array(trim(coalesce(nguoi_lam_cung, '')), '\s*,\s*'));
  UPDATE cong_viec_hang_ngay SET nguoi_lam_cung = (SELECT string_agg(CASE WHEN t = p_cu THEN p_moi ELSE t END, ', ' ORDER BY o)
    FROM unnest(regexp_split_to_array(trim(nguoi_lam_cung), '\s*,\s*')) WITH ORDINALITY x(t, o) WHERE t <> '')
  WHERE p_cu = ANY (regexp_split_to_array(trim(coalesce(nguoi_lam_cung, '')), '\s*,\s*'));
  DELETE FROM nhan_vien WHERE id = p_cu;
END $$;
REVOKE ALL ON FUNCTION public.doi_ma_nhan_vien(TEXT, TEXT) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.doi_ma_nhan_vien(TEXT, TEXT) TO service_role;

-- Xóa một dòng nhập nhầm vào danh bạ nhân viên: dừng lại nếu còn bản ghi nào trỏ tới (xóa sẽ làm mất tên trên bản ghi đó).
CREATE OR REPLACE FUNCTION public.bo_nhan_vien_gia(p_id TEXT) RETURNS VOID
LANGUAGE plpgsql SET search_path = public AS $$
DECLARE r RECORD; n INT;
BEGIN
  FOR r IN
    SELECT c.conrelid::regclass AS bang, a.attname AS cot FROM pg_constraint c
    JOIN pg_attribute a ON a.attrelid = c.conrelid AND a.attnum = ANY (c.conkey)
    WHERE c.contype = 'f' AND c.confrelid = 'public.nhan_vien'::regclass
  LOOP
    EXECUTE format('SELECT count(*) FROM %s WHERE %I = $1', r.bang, r.cot) INTO n USING p_id;
    IF n > 0 THEN RAISE EXCEPTION 'CON_DU_LIEU:%:%.%', p_id, r.bang, r.cot; END IF;
  END LOOP;
  UPDATE cong_viec SET nguoi_lam_cung = nullif((SELECT string_agg(t, ', ' ORDER BY o) FROM unnest(regexp_split_to_array(trim(nguoi_lam_cung), '\s*,\s*')) WITH ORDINALITY x(t, o) WHERE t NOT IN ('', p_id)), '')
    WHERE p_id = ANY (regexp_split_to_array(trim(coalesce(nguoi_lam_cung, '')), '\s*,\s*'));
  UPDATE cong_viec_hang_ngay SET nguoi_lam_cung = nullif((SELECT string_agg(t, ', ' ORDER BY o) FROM unnest(regexp_split_to_array(trim(nguoi_lam_cung), '\s*,\s*')) WITH ORDINALITY x(t, o) WHERE t NOT IN ('', p_id)), '')
    WHERE p_id = ANY (regexp_split_to_array(trim(coalesce(nguoi_lam_cung, '')), '\s*,\s*'));
  DELETE FROM nhan_vien WHERE id = p_id;
END $$;
REVOKE ALL ON FUNCTION public.bo_nhan_vien_gia(TEXT) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.bo_nhan_vien_gia(TEXT) TO service_role;

-- Một mã chỉ thuộc một danh mục.
CREATE OR REPLACE FUNCTION public.chan_ma_trung_danh_ba() RETURNS TRIGGER
LANGUAGE plpgsql SET search_path = public AS $$
BEGIN
  IF TG_TABLE_NAME = 'nhan_vien' AND EXISTS (SELECT 1 FROM nha_thau WHERE id = NEW.id)
     OR TG_TABLE_NAME = 'nha_thau' AND EXISTS (SELECT 1 FROM nhan_vien WHERE id = NEW.id) THEN
    RAISE EXCEPTION 'Mã % đã được dùng ở danh mục khác', NEW.id;
  END IF;
  RETURN NEW;
END $$;

DO $$
DECLARE m RECORD; moi TEXT;
BEGIN
  -- 2. đơn vị bảo trì bị nhập thành nhân viên → ghi sang nhà thầu (NT0007 TK Elevator, NT0008 Thang máy HME trong danh bạ nhà thầu)
  IF EXISTS (SELECT 1 FROM nhan_vien WHERE id = 'NT0008' AND ho_ten ILIKE 'TK Elevator%') THEN
    UPDATE nhat_ky_bao_tri SET id_nha_thau = coalesce(id_nha_thau, 'NT0007'), id_nguoi_thuc_hien = NULL WHERE id_nguoi_thuc_hien = 'NT0008';
    PERFORM public.bo_nhan_vien_gia('NT0008');
  END IF;
  IF EXISTS (SELECT 1 FROM nhan_vien WHERE id = 'NT0009' AND ho_ten ILIKE 'Thang máy HME%') THEN
    UPDATE nhat_ky_bao_tri SET id_nha_thau = coalesce(id_nha_thau, 'NT0008'), id_nguoi_thuc_hien = NULL WHERE id_nguoi_thuc_hien = 'NT0009';
    UPDATE cong_viec_hang_ngay SET id_nha_thau = 'NT0008', id_nguoi_thuc_hien = NULL WHERE id_nguoi_thuc_hien = 'NT0009';
    UPDATE cong_viec SET id_nha_thau = coalesce(id_nha_thau, 'NT0008'), id_nguoi_thuc_hien = NULL WHERE id_nguoi_thuc_hien = 'NT0009';
    PERFORM public.bo_nhan_vien_gia('NT0009');
  END IF;

  -- 1. các nhân viên còn lại mang mã NT… → mã NV… mới (ô "người làm cùng" chỉ chọn được nhân viên, nên NT0010 ở đó là "Thợ bên ngoài")
  FOR m IN SELECT id FROM nhan_vien WHERE id LIKE 'NT%' ORDER BY id LOOP
    LOOP
      moi := public.next_id('NV');
      EXIT WHEN NOT EXISTS (SELECT 1 FROM nhan_vien WHERE id = moi) AND NOT EXISTS (SELECT 1 FROM nha_thau WHERE id = moi);
    END LOOP;
    PERFORM public.doi_ma_nhan_vien(m.id, moi);
  END LOOP;

  -- 4. chuẩn hóa chữ
  UPDATE hang_muc_bao_tri SET nhom = 'Thiết bị tòa nhà' WHERE lower(regexp_replace(normalize(nhom, NFC), '\s+', ' ', 'g')) IN ('thiết bị tòa nhà', 'thiết bị toà nhà') AND nhom <> 'Thiết bị tòa nhà';
  UPDATE hang_muc_bao_tri SET ap_dung_loai_khu_vuc = 'Tổng thể tòa nhà' WHERE lower(regexp_replace(normalize(ap_dung_loai_khu_vuc, NFC), '\s+', ' ', 'g')) IN ('tổng thể tòa nhà', 'tổng thể toà nhà') AND ap_dung_loai_khu_vuc <> 'Tổng thể tòa nhà';
  UPDATE nhan_vien SET phong_ban = 'Quản lý' WHERE phong_ban = 'Quản Lý';
  UPDATE khu_vuc SET tang = 'Toà nhà' WHERE tang = 'Toà Nhà';
  UPDATE de_xuat_chi_tiet SET nha_cung_cap = 'NCC0003' WHERE id_de_xuat = 'DX0066' AND nha_cung_cap = 'Shoope';
  -- hạng mục chung đã có hạng mục chi tiết thay thế, chưa từng có ghi nhận
  UPDATE hang_muc_bao_tri h SET trang_thai = 'Ngưng hoạt động' WHERE h.id IN ('HM0002', 'HM0003', 'HM0008')
    AND NOT EXISTS (SELECT 1 FROM nhat_ky_bao_tri b WHERE b.id_hang_muc = h.id);
  UPDATE lich_bao_tri SET trang_thai = 'Tạm ngưng' WHERE id_hang_muc IN (SELECT id FROM hang_muc_bao_tri WHERE id IN ('HM0002', 'HM0003', 'HM0008') AND trang_thai = 'Ngưng hoạt động') AND trang_thai = 'Hoạt động';
END $$;

DROP TRIGGER IF EXISTS chan_ma_trung ON public.nhan_vien;
CREATE TRIGGER chan_ma_trung BEFORE INSERT OR UPDATE OF id ON public.nhan_vien FOR EACH ROW EXECUTE FUNCTION public.chan_ma_trung_danh_ba();
DROP TRIGGER IF EXISTS chan_ma_trung ON public.nha_thau;
CREATE TRIGGER chan_ma_trung BEFORE INSERT OR UPDATE OF id ON public.nha_thau FOR EACH ROW EXECUTE FUNCTION public.chan_ma_trung_danh_ba();
