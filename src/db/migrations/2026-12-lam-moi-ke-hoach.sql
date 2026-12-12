-- Nút "Làm mới" ở Kế hoạch bảo trì: dựng lại kế hoạch theo đúng Nhật ký bảo trì.
-- p_chay = false: chỉ xem trước (không đổi gì). p_chay = true: thực hiện trong một giao dịch.
-- Quy tắc:
--  1. Mỗi cặp vị trí + hạng mục chỉ còn MỘT kế hoạch: giữ kế hoạch đang hoạt động, nhiều nhật ký nhất; bản trùng bị xóa.
--  2. Cặp đã có nhật ký mà chưa có kế hoạch (vị trí và hạng mục còn hoạt động): tạo kế hoạch, người phụ trách = người làm lần gần nhất.
--  3. Kế hoạch bị hệ thống tạm ngưng vì "chưa có lần bảo trì nào" mà nay đã có nhật ký: bật lại.
--     Kế hoạch do người dùng tự tạm ngưng thì giữ nguyên.
--  4. Kế hoạch của vị trí hoặc hạng mục đã ngưng hoạt động: chuyển Tạm ngưng.
--  5. Kế hoạch Tạm ngưng không có nhật ký nào: xóa (bản sao lưu vào nhật ký hệ thống).
--  6. Mọi nhật ký gắn lại đúng kế hoạch của cặp vị trí + hạng mục.
CREATE OR REPLACE FUNCTION public.lam_moi_ke_hoach_bao_tri(p_chay BOOLEAN, p_email TEXT DEFAULT NULL)
RETURNS JSONB LANGUAGE plpgsql AS $$
DECLARE
  ds_trung TEXT[]; ds_tao JSONB; ds_bat TEXT[]; ds_ngung TEXT[]; ds_xoa TEXT[]; so_gan INT;
  tu_ngung_co_nk TEXT[]; r RECORD; moi TEXT;
BEGIN
  PERFORM pg_advisory_xact_lock(hashtext('lam_moi_ke_hoach_bao_tri'));

  -- 1. kế hoạch trùng cặp (không phải bản được giữ)
  WITH xep AS (
    SELECT l.id, row_number() OVER (PARTITION BY l.id_khu_vuc, l.id_hang_muc
      ORDER BY (l.trang_thai = 'Hoạt động') DESC,
        (SELECT count(*) FROM public.nhat_ky_bao_tri n WHERE n.id_lich = l.id) DESC, l.id) AS stt
    FROM public.lich_bao_tri l)
  SELECT coalesce(array_agg(id ORDER BY id), '{}') INTO ds_trung FROM xep WHERE stt > 1;

  -- 2. cặp có nhật ký nhưng chưa có kế hoạch
  SELECT coalesce(jsonb_agg(jsonb_build_object('kv', p.id_khu_vuc, 'hm', p.id_hang_muc, 'nguoi', p.nguoi) ORDER BY p.id_khu_vuc, p.id_hang_muc), '[]')
  INTO ds_tao
  FROM (
    SELECT DISTINCT ON (n.id_khu_vuc, n.id_hang_muc) n.id_khu_vuc, n.id_hang_muc, n.id_nguoi_thuc_hien AS nguoi
    FROM public.nhat_ky_bao_tri n
    JOIN public.khu_vuc k ON k.id = n.id_khu_vuc AND coalesce(k.trang_thai, '') <> 'Ngưng hoạt động'
    JOIN public.hang_muc_bao_tri h ON h.id = n.id_hang_muc AND coalesce(h.trang_thai, '') <> 'Ngưng hoạt động'
    WHERE NOT EXISTS (SELECT 1 FROM public.lich_bao_tri l WHERE l.id_khu_vuc = n.id_khu_vuc AND l.id_hang_muc = n.id_hang_muc)
    ORDER BY n.id_khu_vuc, n.id_hang_muc, n.ngay_thuc_hien DESC, n.id DESC
  ) p;

  -- 3. hệ thống từng tạm ngưng vì chưa có nhật ký, nay đã có
  SELECT coalesce(array_agg(l.id ORDER BY l.id), '{}') INTO ds_bat
  FROM public.lich_bao_tri l
  JOIN public.khu_vuc k ON k.id = l.id_khu_vuc AND coalesce(k.trang_thai, '') <> 'Ngưng hoạt động'
  JOIN public.hang_muc_bao_tri h ON h.id = l.id_hang_muc AND coalesce(h.trang_thai, '') <> 'Ngưng hoạt động'
  WHERE l.trang_thai = 'Tạm ngưng' AND l.ghi_chu LIKE '%chưa có lần bảo trì nào%' AND l.id <> ALL (ds_trung)
    AND EXISTS (SELECT 1 FROM public.nhat_ky_bao_tri n WHERE n.id_khu_vuc = l.id_khu_vuc AND n.id_hang_muc = l.id_hang_muc);

  -- tự tạm ngưng nhưng có nhật ký: chỉ báo, không đổi
  SELECT coalesce(array_agg(l.id ORDER BY l.id), '{}') INTO tu_ngung_co_nk
  FROM public.lich_bao_tri l
  WHERE l.trang_thai = 'Tạm ngưng' AND l.id <> ALL (ds_trung) AND l.id <> ALL (ds_bat)
    AND EXISTS (SELECT 1 FROM public.nhat_ky_bao_tri n WHERE n.id_khu_vuc = l.id_khu_vuc AND n.id_hang_muc = l.id_hang_muc);

  -- 4. vị trí hoặc hạng mục đã ngưng
  SELECT coalesce(array_agg(l.id ORDER BY l.id), '{}') INTO ds_ngung
  FROM public.lich_bao_tri l
  LEFT JOIN public.khu_vuc k ON k.id = l.id_khu_vuc
  LEFT JOIN public.hang_muc_bao_tri h ON h.id = l.id_hang_muc
  WHERE l.trang_thai = 'Hoạt động' AND l.id <> ALL (ds_trung)
    AND (k.id IS NULL OR h.id IS NULL OR k.trang_thai = 'Ngưng hoạt động' OR h.trang_thai = 'Ngưng hoạt động');

  -- 5. tạm ngưng (hoặc sắp tạm ngưng ở bước 4) và không có nhật ký nào
  SELECT coalesce(array_agg(l.id ORDER BY l.id), '{}') INTO ds_xoa
  FROM public.lich_bao_tri l
  WHERE (l.trang_thai = 'Tạm ngưng' OR l.id = ANY (ds_ngung)) AND l.id <> ALL (ds_bat) AND l.id <> ALL (ds_trung)
    AND NOT EXISTS (SELECT 1 FROM public.nhat_ky_bao_tri n WHERE n.id_khu_vuc = l.id_khu_vuc AND n.id_hang_muc = l.id_hang_muc);

  -- 6. nhật ký đang gắn sai hoặc chưa gắn kế hoạch (tính trên bản được giữ)
  SELECT count(*) INTO so_gan FROM public.nhat_ky_bao_tri n
  WHERE n.id_lich IS DISTINCT FROM (
    SELECT l.id FROM public.lich_bao_tri l WHERE l.id_khu_vuc = n.id_khu_vuc AND l.id_hang_muc = n.id_hang_muc AND l.id <> ALL (ds_trung)
    ORDER BY l.id LIMIT 1);
  -- cộng nhật ký của các kế hoạch sắp tạo
  so_gan := so_gan + (SELECT count(*) FROM public.nhat_ky_bao_tri n
    JOIN jsonb_to_recordset(ds_tao) AS x(kv TEXT, hm TEXT) ON x.kv = n.id_khu_vuc AND x.hm = n.id_hang_muc);
  ds_ngung := ARRAY(SELECT unnest(ds_ngung) EXCEPT SELECT unnest(ds_xoa) ORDER BY 1);

  IF p_chay THEN
    UPDATE public.nhat_ky_bao_tri n SET id_lich = NULL WHERE n.id_lich = ANY (ds_trung);
    FOR r IN SELECT * FROM public.lich_bao_tri WHERE id = ANY (ds_trung) OR id = ANY (ds_xoa) LOOP
      INSERT INTO public.audit_logs (user_email, table_name, record_id, action, changes)
      VALUES (p_email, 'lich_bao_tri', r.id, 'delete', jsonb_build_object('ly_do', CASE WHEN r.id = ANY (ds_trung) THEN 'trùng kế hoạch' ELSE 'tạm ngưng, không có nhật ký' END, 'ban_ghi', to_jsonb(r)));
    END LOOP;
    DELETE FROM public.lich_bao_tri WHERE id = ANY (ds_trung) OR id = ANY (ds_xoa);

    FOR r IN SELECT * FROM jsonb_to_recordset(ds_tao) AS x(kv TEXT, hm TEXT, nguoi TEXT) LOOP
      INSERT INTO public.lich_bao_tri (id_khu_vuc, id_hang_muc, id_nguoi_phu_trach, trang_thai, ghi_chu)
      VALUES (r.kv, r.hm, r.nguoi, 'Hoạt động', 'Tạo khi làm mới kế hoạch theo nhật ký') RETURNING id INTO moi;
      INSERT INTO public.audit_logs (user_email, table_name, record_id, action, changes)
      VALUES (p_email, 'lich_bao_tri', moi, 'create', jsonb_build_object('ly_do', 'làm mới kế hoạch', 'id_khu_vuc', r.kv, 'id_hang_muc', r.hm));
    END LOOP;

    UPDATE public.lich_bao_tri SET trang_thai = 'Hoạt động',
      ghi_chu = nullif(trim(regexp_replace(ghi_chu, '\n?Tạm ngưng vì chưa có lần bảo trì nào[^\n]*', '', 'g')), '')
    WHERE id = ANY (ds_bat);
    UPDATE public.lich_bao_tri SET trang_thai = 'Tạm ngưng',
      ghi_chu = concat_ws(E'\n', nullif(ghi_chu, ''), 'Tạm ngưng vì vị trí hoặc hạng mục đã ngưng hoạt động')
    WHERE id = ANY (ds_ngung);

    WITH dung AS (
      SELECT n.id, (SELECT l.id FROM public.lich_bao_tri l WHERE l.id_khu_vuc = n.id_khu_vuc AND l.id_hang_muc = n.id_hang_muc ORDER BY l.id LIMIT 1) AS lich
      FROM public.nhat_ky_bao_tri n)
    UPDATE public.nhat_ky_bao_tri n SET id_lich = d.lich FROM dung d
    WHERE d.id = n.id AND n.id_lich IS DISTINCT FROM d.lich;
    GET DIAGNOSTICS so_gan = ROW_COUNT;

    INSERT INTO public.audit_logs (user_email, table_name, record_id, action, changes)
    VALUES (p_email, 'lich_bao_tri', NULL, 'lam_moi', jsonb_build_object('xoa_trung', ds_trung, 'tao', ds_tao, 'bat_lai', ds_bat, 'tam_ngung', ds_ngung, 'xoa', ds_xoa, 'gan_lai', so_gan));
  END IF;

  RETURN jsonb_build_object('chay', p_chay, 'xoa_trung', to_jsonb(ds_trung), 'tao', ds_tao, 'bat_lai', to_jsonb(ds_bat),
    'tam_ngung', to_jsonb(ds_ngung), 'xoa', to_jsonb(ds_xoa), 'gan_lai', so_gan, 'tu_ngung_co_nhat_ky', to_jsonb(tu_ngung_co_nk));
END $$;

REVOKE ALL ON FUNCTION public.lam_moi_ke_hoach_bao_tri(BOOLEAN, TEXT) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.lam_moi_ke_hoach_bao_tri(BOOLEAN, TEXT) TO service_role;
