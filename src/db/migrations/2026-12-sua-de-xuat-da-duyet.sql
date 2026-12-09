-- Super Admin sửa đề xuất đã duyệt (điều chỉnh kho theo chênh lệch) và hủy duyệt (xuất điều chỉnh toàn bộ).
-- Mọi bước chạy trong một giao dịch: kiểm tra tồn, ghi phiếu kho, thay dòng chi tiết, cập nhật đề xuất.
-- Phiếu điều chỉnh có nguon_giao_dich 'DE_XUAT_SUA' hoặc 'DE_XUAT_HUY', id_chung_tu = mã đề xuất.

-- Kế hoạch điều chỉnh kho cho từng vật tư: số đang ở kho theo đề xuất (nhập − xuất), số mới, chênh lệch, tồn hiện tại.
CREATE OR REPLACE FUNCTION public.ke_hoach_sua_de_xuat(p_id TEXT, p_lines JSONB) RETURNS JSONB LANGUAGE plpgsql AS $$
DECLARE r RECORD; ket_qua JSONB := '[]'::jsonb;
BEGIN
  FOR r IN
    WITH so_kho AS (
      SELECT id_vat_tu, sum(CASE WHEN loai_giao_dich = 'NHAP' THEN so_luong ELSE -so_luong END) AS sl
      FROM public.nhap_xuat_kho WHERE id_chung_tu = p_id GROUP BY id_vat_tu),
    bo_qua AS ( -- dòng cũ đã đánh dấu không nhập kho: coi như đã có, không nhập bù khi sửa
      SELECT id_vat_tu, sum(so_luong) AS sl FROM public.de_xuat_chi_tiet
      WHERE id_de_xuat = p_id AND id_vat_tu IS NOT NULL AND extra ? 'BO_QUA_NHAP' GROUP BY id_vat_tu),
    moi AS (
      SELECT x->>'id_vat_tu' AS id_vat_tu, sum((x->>'so_luong')::numeric) AS sl,
        CASE WHEN sum((x->>'so_luong')::numeric) > 0
          THEN sum((x->>'so_luong')::numeric * coalesce((x->>'don_gia')::numeric, 0)) / sum((x->>'so_luong')::numeric) ELSE 0 END AS gia
      FROM jsonb_array_elements(coalesce(p_lines, '[]'::jsonb)) x WHERE coalesce(x->>'id_vat_tu', '') <> '' GROUP BY 1),
    tat_ca AS (SELECT id_vat_tu FROM so_kho UNION SELECT id_vat_tu FROM bo_qua UNION SELECT id_vat_tu FROM moi)
    SELECT t.id_vat_tu, coalesce(k.sl, 0) + coalesce(b.sl, 0) AS cu, coalesce(m.sl, 0) AS moi, m.gia,
      coalesce(m.sl, 0) - coalesce(k.sl, 0) - coalesce(b.sl, 0) AS chenh, v.ton_hien_tai AS ton, v.ten_vat_tu, v.dvt
    FROM tat_ca t
    LEFT JOIN so_kho k ON k.id_vat_tu = t.id_vat_tu LEFT JOIN bo_qua b ON b.id_vat_tu = t.id_vat_tu
    LEFT JOIN moi m ON m.id_vat_tu = t.id_vat_tu LEFT JOIN public.v_vat_tu v ON v.id = t.id_vat_tu
    ORDER BY t.id_vat_tu
  LOOP
    ket_qua := ket_qua || jsonb_build_object('id_vat_tu', r.id_vat_tu, 'ten', r.ten_vat_tu, 'dvt', r.dvt, 'cu', r.cu, 'moi', r.moi,
      'chenh_lech', r.chenh, 'don_gia', r.gia, 'ton', coalesce(r.ton, 0), 'ton_sau', coalesce(r.ton, 0) + r.chenh,
      'chan', r.chenh < 0 AND coalesce(r.ton, 0) < -r.chenh);
  END LOOP;
  RETURN ket_qua;
END $$;

-- p_thu = true: chỉ trả kế hoạch, không thay đổi gì. p_head: noi_dung, muc_dich_ly_do, ghi_chu, id_nguoi_de_xuat, ngay_de_xuat.
CREATE OR REPLACE FUNCTION public.sua_de_xuat_da_duyet(p_id TEXT, p_head JSONB, p_lines JSONB, p_nguoi TEXT, p_ly_do TEXT, p_thu BOOLEAN DEFAULT false)
RETURNS JSONB LANGUAGE plpgsql AS $$
DECLARE dx RECORD; ke_hoach JSONB := '[]'::jsonb; d JSONB;
BEGIN
  SELECT * INTO dx FROM public.de_xuat WHERE id = p_id FOR UPDATE;
  IF NOT FOUND THEN RAISE EXCEPTION 'DE_XUAT_KHONG_TON_TAI'; END IF;
  IF dx.trang_thai <> 'Đã duyệt' THEN RAISE EXCEPTION 'DE_XUAT_CHUA_DUYET'; END IF;
  IF coalesce(trim(p_ly_do), '') = '' THEN RAISE EXCEPTION 'THIEU_LY_DO'; END IF;
  IF jsonb_array_length(coalesce(p_lines, '[]'::jsonb)) = 0 THEN RAISE EXCEPTION 'THIEU_DONG'; END IF;

  IF dx.loai_de_xuat = 'MUA_VAT_TU' THEN
    -- khóa các vật tư theo thứ tự cố định rồi mới đọc tồn, tránh deadlock và đọc tồn cũ
    PERFORM pg_advisory_xact_lock(hashtext('kho:' || v)) FROM (
      SELECT DISTINCT id_vat_tu AS v FROM public.nhap_xuat_kho WHERE id_chung_tu = p_id
      UNION SELECT DISTINCT x->>'id_vat_tu' FROM jsonb_array_elements(p_lines) x WHERE coalesce(x->>'id_vat_tu', '') <> ''
      ORDER BY 1) s;
    ke_hoach := public.ke_hoach_sua_de_xuat(p_id, p_lines);
  END IF;
  IF p_thu THEN RETURN jsonb_build_object('ke_hoach', ke_hoach); END IF;

  FOR d IN SELECT * FROM jsonb_array_elements(ke_hoach) LOOP
    IF (d->>'chan')::boolean THEN RAISE EXCEPTION 'DA_XUAT:%:%', d->>'id_vat_tu', d->>'ton'; END IF;
  END LOOP;
  FOR d IN SELECT * FROM jsonb_array_elements(ke_hoach) LOOP
    IF (d->>'chenh_lech')::numeric > 0 THEN
      PERFORM public.kho_giao_dich(d->>'id_vat_tu', 'NHAP', (d->>'chenh_lech')::numeric, public.today_vn(),
        'Điều chỉnh tăng theo sửa đề xuất ' || p_id, 'DE_XUAT_SUA', p_id, p_nguoi, (d->>'don_gia')::numeric, p_ly_do);
    ELSIF (d->>'chenh_lech')::numeric < 0 THEN
      PERFORM public.kho_giao_dich(d->>'id_vat_tu', 'XUAT', -(d->>'chenh_lech')::numeric, public.today_vn(),
        'Điều chỉnh giảm theo sửa đề xuất ' || p_id, 'DE_XUAT_SUA', p_id, p_nguoi, coalesce((d->>'don_gia')::numeric, 0), p_ly_do);
    END IF;
    -- đơn giá mới áp lên các phiếu nhập của đề xuất để báo cáo chi phí đúng
    IF (d->>'moi')::numeric > 0 THEN
      UPDATE public.nhap_xuat_kho SET don_gia = (d->>'don_gia')::numeric
      WHERE id_chung_tu = p_id AND id_vat_tu = d->>'id_vat_tu' AND loai_giao_dich = 'NHAP' AND nguon_giao_dich IN ('DE_XUAT', 'DE_XUAT_SUA');
    END IF;
  END LOOP;

  DELETE FROM public.de_xuat_chi_tiet WHERE id_de_xuat = p_id;
  INSERT INTO public.de_xuat_chi_tiet (id_de_xuat, id_vat_tu, id_thiet_bi, ten, dvt, so_luong, don_gia, nha_cung_cap, ghi_chu)
  SELECT p_id, nullif(x->>'id_vat_tu', ''), nullif(x->>'id_thiet_bi', ''), x->>'ten', x->>'dvt',
    (x->>'so_luong')::numeric, coalesce((x->>'don_gia')::numeric, 0), x->>'nha_cung_cap', x->>'ghi_chu'
  FROM jsonb_array_elements(p_lines) x;

  UPDATE public.de_xuat SET
    noi_dung = coalesce(p_head->>'noi_dung', noi_dung), muc_dich_ly_do = p_head->>'muc_dich_ly_do', ghi_chu = p_head->>'ghi_chu',
    id_nguoi_de_xuat = coalesce(p_head->>'id_nguoi_de_xuat', id_nguoi_de_xuat),
    ngay_de_xuat = coalesce((p_head->>'ngay_de_xuat')::date, ngay_de_xuat),
    extra = jsonb_set(coalesce(extra, '{}'::jsonb), '{SUA_SAU_DUYET}',
      coalesce(extra->'SUA_SAU_DUYET', '[]'::jsonb) || jsonb_build_array(jsonb_build_object('nguoi', p_nguoi, 'ngay', public.today_vn(), 'ly_do', p_ly_do)))
  WHERE id = p_id;
  RETURN jsonb_build_object('ke_hoach', ke_hoach);
END $$;

-- Hủy duyệt: xuất điều chỉnh toàn bộ số đề xuất đang có trong kho, đưa về "Chờ duyệt". Chặn nếu hàng đã xuất.
CREATE OR REPLACE FUNCTION public.huy_duyet_de_xuat(p_id TEXT, p_nguoi TEXT, p_ly_do TEXT) RETURNS JSONB LANGUAGE plpgsql AS $$
DECLARE dx RECORD; r RECORD; ton NUMERIC; so_phieu INT := 0;
BEGIN
  SELECT * INTO dx FROM public.de_xuat WHERE id = p_id FOR UPDATE;
  IF NOT FOUND THEN RAISE EXCEPTION 'DE_XUAT_KHONG_TON_TAI'; END IF;
  IF dx.trang_thai <> 'Đã duyệt' THEN RAISE EXCEPTION 'DE_XUAT_CHUA_DUYET'; END IF;
  IF coalesce(trim(p_ly_do), '') = '' THEN RAISE EXCEPTION 'THIEU_LY_DO'; END IF;
  PERFORM pg_advisory_xact_lock(hashtext('kho:' || v)) FROM (
    SELECT DISTINCT id_vat_tu AS v FROM public.nhap_xuat_kho WHERE id_chung_tu = p_id ORDER BY 1) s;
  FOR r IN
    SELECT id_vat_tu, sum(CASE WHEN loai_giao_dich = 'NHAP' THEN so_luong ELSE -so_luong END) AS sl
    FROM public.nhap_xuat_kho WHERE id_chung_tu = p_id GROUP BY id_vat_tu ORDER BY id_vat_tu
  LOOP
    CONTINUE WHEN r.sl <= 0;
    SELECT ton_hien_tai INTO ton FROM public.v_vat_tu WHERE id = r.id_vat_tu;
    IF coalesce(ton, 0) < r.sl THEN RAISE EXCEPTION 'DA_XUAT:%:%', r.id_vat_tu, coalesce(ton, 0); END IF;
  END LOOP;
  FOR r IN
    SELECT id_vat_tu, sum(CASE WHEN loai_giao_dich = 'NHAP' THEN so_luong ELSE -so_luong END) AS sl
    FROM public.nhap_xuat_kho WHERE id_chung_tu = p_id GROUP BY id_vat_tu ORDER BY id_vat_tu
  LOOP
    CONTINUE WHEN r.sl <= 0;
    PERFORM public.kho_giao_dich(r.id_vat_tu, 'XUAT', r.sl, public.today_vn(), 'Xuất điều chỉnh do hủy duyệt đề xuất ' || p_id,
      'DE_XUAT_HUY', p_id, p_nguoi, 0, p_ly_do);
    so_phieu := so_phieu + 1;
  END LOOP;
  UPDATE public.de_xuat SET trang_thai = 'Chờ duyệt', nguoi_duyet = NULL, ngay_duyet = NULL,
    extra = jsonb_set(coalesce(extra, '{}'::jsonb) - 'DUYET_CAP_1', '{HUY_DUYET}',
      coalesce(extra->'HUY_DUYET', '[]'::jsonb) || jsonb_build_array(jsonb_build_object('nguoi', p_nguoi, 'ngay', public.today_vn(), 'ly_do', p_ly_do,
        'nguoi_duyet_cu', dx.nguoi_duyet, 'ngay_duyet_cu', dx.ngay_duyet)))
  WHERE id = p_id;
  RETURN jsonb_build_object('so_phieu', so_phieu);
END $$;

REVOKE ALL ON FUNCTION public.ke_hoach_sua_de_xuat(TEXT, JSONB) FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.sua_de_xuat_da_duyet(TEXT, JSONB, JSONB, TEXT, TEXT, BOOLEAN) FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.huy_duyet_de_xuat(TEXT, TEXT, TEXT) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.ke_hoach_sua_de_xuat(TEXT, JSONB), public.sua_de_xuat_da_duyet(TEXT, JSONB, JSONB, TEXT, TEXT, BOOLEAN),
  public.huy_duyet_de_xuat(TEXT, TEXT, TEXT) TO service_role;
