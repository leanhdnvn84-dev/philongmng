-- Tách bạch hệ thống mã (12/2026).
-- A. Bộ đếm mã: đủ mọi tiền tố, tạo lại 3 bộ đếm bị mất (IN, CB, AUD), hàm kiểm tra bộ đếm thấp hơn mã đang có.
-- B. Mỗi tiền tố chỉ thuộc một bảng:
--    - 6 tin nhắn cũ TN000x -> MSG…, để TN chỉ còn là tòa nhà;
--    - 7 tầng Hàm Nghi HN-T0x -> HNG-T0x, để HN chỉ còn là việc hằng ngày;
--    - tòa nhà có ký hiệu (NVL, HNG, EV); tầng mới tự cấp mã <ký hiệu>-T<số> thay vì TANG0001;
--    - hợp đồng thuê có mã ngắn HD0001… (khóa uuid giữ nguyên);
--    - ràng buộc: mỗi bảng chỉ nhận mã đúng kiểu của nó (vẫn nhận các kiểu mã cũ đang có).
-- Mã đã đổi ghi vào bảng doi_ma để khôi phục bản sao lưu cũ tự đổi theo.
-- Chạy một lần, trong một giao dịch.

BEGIN;

-- ---------- A. Bộ đếm ----------
-- danh sách duy nhất: bảng, cột chứa mã, tiền tố do next_id cấp
CREATE OR REPLACE FUNCTION public.ds_tien_to_ma() RETURNS TABLE(bang TEXT, cot TEXT, tien_to TEXT) LANGUAGE sql IMMUTABLE AS $$
  VALUES
    ('vai_tro','id','VR'),('phan_quyen','id','PQ'),('nhan_vien','id','NV'),('nha_thau','id','NT'),('nha_cung_cap','id','NCC'),
    ('khu_vuc','id','KV'),('hang_muc_bao_tri','id','HM'),('chi_tiet_van_hanh','id','VH'),('lich_bao_tri','id','LB'),
    ('nhat_ky_bao_tri','id','NB'),('cong_viec','id','CV'),('cong_viec_hang_ngay','id','HN'),('khach_ra_vao','id','K'),
    ('vat_tu','id','VT'),('nhap_xuat_kho','id','NX'),('thiet_bi','id','TB'),('thu_hoi','id','TH'),('lich_su_chuyen_thiet_bi','id','CTB'),
    ('de_xuat','id','DX'),('de_xuat_chi_tiet','id','DXCT'),('toa_nha','id','TN'),('tang','id','TANG'),('khach_thue','id','KT'),
    ('khach_hang_tiem_nang','id','KHTN'),('tien_dien','id','TD'),('tin_nhan','id','MSG'),('lich_su_in','id','IN'),
    ('danh_muc','id','DM'),('cau_hinh_email_canh_bao','id','CB'),('nhat_ky_email_canh_bao','id','EM'),
    ('data_audit_archive','id','AUD'),('sao_luu','id','SL'),('thue_mat_bang','ma_hop_dong','HD')
$$;

-- số lớn nhất đang dùng của từng tiền tố (chỉ tính mã đúng dạng <tiền tố><số>)
CREATE OR REPLACE FUNCTION public.ma_lon_nhat() RETURNS TABLE(bang TEXT, tien_to TEXT, lon_nhat BIGINT) LANGUAGE plpgsql STABLE AS $$
DECLARE r RECORD; mx BIGINT;
BEGIN
  FOR r IN SELECT * FROM public.ds_tien_to_ma() LOOP
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns c
      WHERE c.table_schema = 'public' AND c.table_name = r.bang AND c.column_name = r.cot) THEN CONTINUE; END IF;
    EXECUTE format('SELECT max((substring(%I FROM %L))::BIGINT) FROM public.%I WHERE %I ~ %L',
      r.cot, '^' || r.tien_to || '(\d+)$', r.bang, r.cot, '^' || r.tien_to || '\d+$') INTO mx;
    bang := r.bang; tien_to := r.tien_to; lon_nhat := coalesce(mx, 0); RETURN NEXT;
  END LOOP;
END $$;

-- đẩy mọi bộ đếm lên ít nhất bằng mã lớn nhất (không bao giờ hạ xuống)
CREATE OR REPLACE FUNCTION public.sync_id_sequences() RETURNS VOID LANGUAGE plpgsql AS $$
BEGIN
  INSERT INTO public.sys_id_sequence(prefix, last_value)
    SELECT m.tien_to, m.lon_nhat FROM public.ma_lon_nhat() m
  ON CONFLICT (prefix) DO UPDATE SET last_value = GREATEST(public.sys_id_sequence.last_value, EXCLUDED.last_value);
END $$;

-- bộ đếm thiếu hoặc thấp hơn mã đang có: mã cấp tiếp theo sẽ trùng (Bảo trì dữ liệu dùng)
CREATE OR REPLACE FUNCTION public.kiem_tra_bo_dem() RETURNS TABLE(bang TEXT, tien_to TEXT, bo_dem BIGINT, lon_nhat BIGINT) LANGUAGE sql STABLE AS $$
  SELECT m.bang, m.tien_to, s.last_value, m.lon_nhat
  FROM public.ma_lon_nhat() m LEFT JOIN public.sys_id_sequence s ON s.prefix = m.tien_to
  WHERE m.lon_nhat > coalesce(s.last_value, 0)
$$;

-- ---------- B. Bảng ghi mã đã đổi ----------
CREATE TABLE IF NOT EXISTS public.doi_ma (
  bang TEXT NOT NULL, ma_cu TEXT NOT NULL, ma_moi TEXT NOT NULL, ly_do TEXT, created_at TIMESTAMPTZ DEFAULT now(),
  PRIMARY KEY (bang, ma_cu));
ALTER TABLE public.doi_ma ENABLE ROW LEVEL SECURITY;

-- B1. tin nhắn TN000x -> MSG (không bảng nào tham chiếu mã tin nhắn)
DO $$ DECLARE r RECORD; moi TEXT;
BEGIN
  PERFORM public.sync_id_sequences();
  FOR r IN SELECT id FROM public.tin_nhan WHERE id ~ '^TN\d+$' ORDER BY id LOOP
    moi := public.next_id('MSG', 6);
    UPDATE public.tin_nhan SET id = moi WHERE id = r.id;
    INSERT INTO public.doi_ma(bang, ma_cu, ma_moi, ly_do) VALUES ('tin_nhan', r.id, moi, 'TN dành cho tòa nhà');
  END LOOP;
END $$;

-- B2. ký hiệu tòa nhà
ALTER TABLE public.toa_nha ADD COLUMN IF NOT EXISTS ky_hieu TEXT;
CREATE UNIQUE INDEX IF NOT EXISTS toa_nha_ky_hieu_key ON public.toa_nha (ky_hieu);
UPDATE public.toa_nha SET ky_hieu = 'NVL' WHERE id = '52nguyenvanlinh' AND ky_hieu IS NULL;
UPDATE public.toa_nha SET ky_hieu = 'HNG' WHERE id = '152hamnghi' AND ky_hieu IS NULL;
UPDATE public.toa_nha SET ky_hieu = 'EV' WHERE id = 'TN0001' AND ky_hieu IS NULL;
ALTER TABLE public.toa_nha DROP CONSTRAINT IF EXISTS toa_nha_ky_hieu_dang;
ALTER TABLE public.toa_nha ADD CONSTRAINT toa_nha_ky_hieu_dang CHECK (ky_hieu IS NULL OR ky_hieu ~ '^[A-Z]{2,5}$');

-- B3. tầng Hàm Nghi HN-T0x -> HNG-T0x: chép dòng mới, chuyển mọi tham chiếu, xóa dòng cũ
DO $$ DECLARE r RECORD; moi TEXT;
BEGIN
  FOR r IN SELECT id FROM public.tang WHERE id ~ '^HN-' ORDER BY id LOOP
    moi := 'HNG-' || substring(r.id FROM 4);
    INSERT INTO public.tang SELECT (jsonb_populate_record(t, jsonb_build_object('id', moi))).* FROM public.tang t WHERE t.id = r.id;
    UPDATE public.khach_thue SET id_tang = moi WHERE id_tang = r.id;
    UPDATE public.khu_vuc SET id_tang = moi WHERE id_tang = r.id;
    UPDATE public.tien_dien SET id_tang = moi WHERE id_tang = r.id;
    UPDATE public.thue_mat_bang SET id_tang = moi WHERE id_tang = r.id;
    UPDATE public.khach_hang_tiem_nang SET id_khu_vuc_quan_tam = moi WHERE id_khu_vuc_quan_tam = r.id;
    DELETE FROM public.tang WHERE id = r.id;
    INSERT INTO public.doi_ma(bang, ma_cu, ma_moi, ly_do) VALUES ('tang', r.id, moi, 'HN dành cho việc hằng ngày');
  END LOOP;
END $$;

-- B4. tầng mới tự cấp mã theo ký hiệu tòa nhà: "Tầng 19" -> NVL-T19, "Tầng hầm" -> NVL-HAM;
--     trùng hoặc không đọc được số thì lấy số kế tiếp của tòa đó; tòa chưa có ký hiệu thì TANG0001…
CREATE OR REPLACE FUNCTION public.tang_cap_ma() RETURNS trigger LANGUAGE plpgsql AS $$
DECLARE kh TEXT; so TEXT; ma TEXT; n INT;
BEGIN
  IF NEW.id IS NOT NULL AND NEW.id <> '' THEN RETURN NEW; END IF;
  SELECT ky_hieu INTO kh FROM public.toa_nha WHERE id = NEW.id_toa_nha;
  IF kh IS NULL THEN NEW.id := public.next_id('TANG'); RETURN NEW; END IF;
  so := substring(lower(coalesce(NEW.ten_tang, '')) FROM 't[ầa]ng\s*0*(\d+)');
  IF so IS NOT NULL THEN ma := kh || '-T' || lpad(so, 2, '0');
  ELSIF lower(coalesce(NEW.ten_tang, '')) ~ 'h[ầa]m' THEN ma := kh || '-HAM';
  END IF;
  IF ma IS NULL OR EXISTS (SELECT 1 FROM public.tang WHERE id = ma) THEN
    SELECT coalesce(max((substring(id FROM '-T(\d+)$'))::INT), 0) + 1 INTO n FROM public.tang WHERE id ~ ('^' || kh || '-T\d+$');
    ma := kh || '-T' || lpad(n::TEXT, 2, '0');
  END IF;
  NEW.id := ma;
  RETURN NEW;
END $$;
ALTER TABLE public.tang ALTER COLUMN id DROP DEFAULT;
DROP TRIGGER IF EXISTS tang_cap_ma ON public.tang;
CREATE TRIGGER tang_cap_ma BEFORE INSERT ON public.tang FOR EACH ROW EXECUTE FUNCTION public.tang_cap_ma();

-- B5. mã hợp đồng HD0001… theo thứ tự tạo
ALTER TABLE public.thue_mat_bang ADD COLUMN IF NOT EXISTS ma_hop_dong TEXT;
UPDATE public.thue_mat_bang h SET ma_hop_dong = 'HD' || lpad(x.n::TEXT, 4, '0')
  FROM (SELECT id, row_number() OVER (ORDER BY created_at, id) n FROM public.thue_mat_bang) x
  WHERE h.id = x.id AND h.ma_hop_dong IS NULL;
SELECT public.sync_id_sequences();
ALTER TABLE public.thue_mat_bang ALTER COLUMN ma_hop_dong SET DEFAULT public.next_id('HD');
ALTER TABLE public.thue_mat_bang ALTER COLUMN ma_hop_dong SET NOT NULL;
CREATE UNIQUE INDEX IF NOT EXISTS thue_mat_bang_ma_hop_dong_key ON public.thue_mat_bang (ma_hop_dong);

-- ---------- B6. mỗi bảng chỉ nhận mã đúng kiểu của nó (gồm các kiểu mã cũ đang có) ----------
DO $$ DECLARE r RECORD;
BEGIN
  FOR r IN SELECT * FROM (VALUES
    ('vai_tro','id','^VR\d+$'),('phan_quyen','id','^PQ\d+$'),('nhan_vien','id','^NV\d+$'),('nha_thau','id','^NT\d+$'),
    ('nha_cung_cap','id','^NCC\d+$'),('khu_vuc','id','^KV\d+$'),('hang_muc_bao_tri','id','^HM\d+$'),
    ('chi_tiet_van_hanh','id','^VH[0-9-]+$'),('lich_bao_tri','id','^LB\d+$'),('nhat_ky_bao_tri','id','^NB\d+$'),
    ('cong_viec','id','^CV\d+$'),('cong_viec_hang_ngay','id','^HN\d+$'),('khach_ra_vao','id','^K\d+$'),('vat_tu','id','^VT\d+$'),
    ('nhap_xuat_kho','id','^NX(\d+|_[A-Z]+\d+)$'),('thiet_bi','id','^TB\d+$'),('thu_hoi','id','^TH\d+$'),
    ('lich_su_chuyen_thiet_bi','id','^CTB\d+$'),('de_xuat','id','^DX\d+$'),('de_xuat_chi_tiet','id','^(DXCT|DXVT|DXM)\d+$'),
    ('toa_nha','id','^(TN\d+|[0-9a-z]+)$'),('tang','id','^([A-Z]{2,5}-[A-Z0-9]+|TANG\d+)$'),('khach_thue','id','^KT\d+$'),
    ('khach_hang_tiem_nang','id','^KHTN\d+$'),('tien_dien','id','^TD\d+$'),('tin_nhan','id','^MSG\d+$'),('lich_su_in','id','^IN\d+$'),
    ('danh_muc','id','^DM\d+$'),('cau_hinh_email_canh_bao','id','^(CB|EMAIL)\d+$'),('nhat_ky_email_canh_bao','id','^EM[0-9-]+$'),
    ('data_audit_archive','id','^AUD\d+$'),('sao_luu','id','^SL\d+$'),('thue_mat_bang','ma_hop_dong','^HD\d+$')
  ) AS t(bang, cot, mau) LOOP
    EXECUTE format('ALTER TABLE public.%I DROP CONSTRAINT IF EXISTS %I', r.bang, r.bang || '_ma_dung_kieu');
    EXECUTE format('ALTER TABLE public.%I ADD CONSTRAINT %I CHECK (%I ~ %L)', r.bang, r.bang || '_ma_dung_kieu', r.cot, r.mau);
  END LOOP;
END $$;

-- A. tạo lại các bộ đếm bị mất (IN, CB, AUD) và kiểm tra không còn bộ đếm nào thấp
SELECT public.sync_id_sequences();
DO $$ BEGIN
  IF EXISTS (SELECT 1 FROM public.kiem_tra_bo_dem()) THEN RAISE EXCEPTION 'Còn bộ đếm thấp hơn mã đang có'; END IF;
END $$;

COMMIT;
