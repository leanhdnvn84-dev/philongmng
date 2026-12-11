-- Danh mục vị trí theo một chuẩn (12/2026).
-- Tên theo chỗ thật (không theo tên khách), mã <ký hiệu tòa>-<tầng>-<khu>, 3 loại vị trí,
-- ô "Tầng" tự lấy theo tầng cho thuê, khách trên tầng lấy từ hợp đồng (view v_khu_vuc).
-- Mã KV giữ nguyên nên nhật ký, lịch bảo trì và thiết bị không đổi. Tên cũ ghi vào ghi chú.
-- Chạy một lần, trong một giao dịch.

BEGIN;

-- 1. dữ liệu theo chuẩn
WITH moi(id, ten, ma, loai, ghi) AS (VALUES
  ('KV0001', 'Văn phòng tầng 1',  'NVL-T01-VP', 'Văn phòng', NULL),
  ('KV0002', 'Văn phòng tầng 2',  'NVL-T02-VP', 'Văn phòng', NULL),
  ('KV0003', 'Văn phòng tầng 3',  'NVL-T03-VP', 'Văn phòng', NULL),
  ('KV0004', 'Văn phòng tầng 4',  'NVL-T04-VP', 'Văn phòng', NULL),
  ('KV0005', 'Văn phòng tầng 5 – khu A', 'NVL-T05-A', 'Văn phòng', NULL),
  ('KV0006', 'Văn phòng tầng 5 – khu B', 'NVL-T05-B', 'Văn phòng', NULL),
  ('KV0007', 'Văn phòng tầng 6',  'NVL-T06-VP', 'Văn phòng', NULL),
  ('KV0008', 'Văn phòng tầng 7',  'NVL-T07-VP', 'Văn phòng', NULL),
  ('KV0009', 'Văn phòng tầng 8',  'NVL-T08-VP', 'Văn phòng', NULL),
  ('KV0010', 'Văn phòng tầng 9',  'NVL-T09-VP', 'Văn phòng', NULL),
  ('KV0011', 'Văn phòng tầng 10 – khu A', 'NVL-T10-A', 'Văn phòng', NULL),
  ('KV0012', 'Văn phòng tầng 10 – khu B', 'NVL-T10-B', 'Văn phòng', NULL),
  ('KV0013', 'Văn phòng tầng 11', 'NVL-T11-VP', 'Văn phòng', NULL),
  ('KV0014', 'Văn phòng tầng 12', 'NVL-T12-VP', 'Văn phòng', NULL),
  ('KV0015', 'Văn phòng tầng 14', 'NVL-T14-VP', 'Văn phòng', NULL),
  ('KV0016', 'Văn phòng tầng 15', 'NVL-T15-VP', 'Văn phòng', NULL),
  ('KV0017', 'Văn phòng tầng 18', 'NVL-T18-VP', 'Văn phòng', NULL),
  ('KV0018', 'Thang máy',         'NVL-THANG-MAY',  'Kỹ thuật', NULL),
  ('KV0019', 'Thang cuốn',        'NVL-THANG-CUON', 'Kỹ thuật', NULL),
  ('KV0020', 'Máy phát điện',     'NVL-MAY-PHAT',   'Kỹ thuật', NULL),
  ('KV0021', 'Văn phòng tầng 10 – khu C', 'NVL-T10-C', 'Văn phòng', NULL),
  ('KV0022', 'Khu chung tầng 10', 'NVL-T10-CHUNG', 'Khu chung', NULL),
  ('KV0023', 'Tầng hầm',          'NVL-HAM',        'Kỹ thuật', 'Có bể xử lý nước thải'),
  ('KV0024', 'Văn phòng tầng 16', 'NVL-T16-VP', 'Văn phòng', NULL),
  ('KV0025', 'Văn phòng tầng 17', 'NVL-T17-VP', 'Văn phòng', NULL),
  ('KV0026', 'Khu chung tòa Nguyễn Văn Linh', 'NVL-CHUNG', 'Khu chung', NULL),
  ('KV0027', 'Khu chung Euro Villa',          'EV-CHUNG',  'Khu chung', NULL),
  ('KV0028', 'Khu chung tòa Hàm Nghi',        'HNG-CHUNG', 'Khu chung', NULL))
UPDATE public.khu_vuc k SET
  ten_khu_vuc = m.ten, ma_khu_vuc = m.ma, loai_khu_vuc = m.loai,
  ghi_chu = nullif(concat_ws(' · ',
    CASE WHEN lower(k.ten_khu_vuc) IS DISTINCT FROM lower(m.ten) THEN 'Tên cũ: ' || k.ten_khu_vuc END,
    m.ghi,
    CASE WHEN k.ghi_chu IN ('Nguồn từ Nhật ký bảo trì', 'Khu vực dùng chung toàn tòa nhà', 'Tổng thể toà nhà', 'Tổng thể nhà')
           OR k.ghi_chu ~* '^Tầng (5|10) - ' THEN NULL ELSE k.ghi_chu END), '')
FROM moi m WHERE k.id = m.id;

-- 2. ô "Tầng" (chữ) luôn theo tầng cho thuê; vị trí chung cả tòa ghi "Toàn tòa"
CREATE OR REPLACE FUNCTION public.khu_vuc_dong_bo_tang() RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
  NEW.tang := coalesce((SELECT ten_tang FROM public.tang WHERE id = NEW.id_tang), 'Toàn tòa');
  RETURN NEW;
END $$;
DROP TRIGGER IF EXISTS khu_vuc_dong_bo_tang ON public.khu_vuc;
CREATE TRIGGER khu_vuc_dong_bo_tang BEFORE INSERT OR UPDATE OF id_tang, tang ON public.khu_vuc
  FOR EACH ROW EXECUTE FUNCTION public.khu_vuc_dong_bo_tang();
CREATE OR REPLACE FUNCTION public.tang_doi_ten_khu_vuc() RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
  UPDATE public.khu_vuc SET tang = NEW.ten_tang WHERE id_tang = NEW.id AND tang IS DISTINCT FROM NEW.ten_tang;
  RETURN NEW;
END $$;
DROP TRIGGER IF EXISTS tang_doi_ten_khu_vuc ON public.tang;
CREATE TRIGGER tang_doi_ten_khu_vuc AFTER UPDATE OF ten_tang ON public.tang
  FOR EACH ROW EXECUTE FUNCTION public.tang_doi_ten_khu_vuc();
UPDATE public.khu_vuc SET tang = tang;   -- chạy trigger cho mọi dòng hiện có

-- 3. ràng buộc chuẩn
ALTER TABLE public.khu_vuc DROP CONSTRAINT IF EXISTS khu_vuc_loai_chuan;
ALTER TABLE public.khu_vuc ADD CONSTRAINT khu_vuc_loai_chuan CHECK (loai_khu_vuc IN ('Văn phòng', 'Khu chung', 'Kỹ thuật'));
CREATE UNIQUE INDEX IF NOT EXISTS khu_vuc_ma_khu_vuc_key ON public.khu_vuc (ma_khu_vuc);

-- 4. khách đang thuê trên tầng của vị trí, lấy từ hợp đồng
CREATE OR REPLACE VIEW public.v_khu_vuc WITH (security_invoker = true) AS
SELECT k.*,
  (SELECT string_agg(kt.ten_khach_thue, ', ' ORDER BY kt.ten_khach_thue)
     FROM public.thue_mat_bang h JOIN public.khach_thue kt ON kt.id = h.id_khach_thue
    WHERE h.id_tang = k.id_tang AND h.trang_thai = 'Đang thuê') AS khach_dang_thue
FROM public.khu_vuc k;

COMMIT;
