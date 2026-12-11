import { d1Cols } from '@/lib/d1Spec'

/* 6 view tính toán của Postgres viết lại cho SQLite (D1). Giữ đúng tên cột, thứ tự và cách tính của bản Postgres.
 * Hàm Postgres → SQLite:
 *   today_vn()      → date('now', '+7 hours')            (Việt Nam UTC+7, không đổi giờ)
 *   ngày - ngày      → CAST(julianday(a) - julianday(b) AS INTEGER)
 *   ngày + n ngày    → date(a, printf('%+d days', n))
 *   cv_is_done(...)  → biểu thức CV_XONG
 *   fmt_num(n)       → biểu thức fmtNum(n): 1,234,567 hoặc 2.5 (tối đa 3 số lẻ)
 *   string_agg(... ORDER BY ...) → group_concat(... ORDER BY ...)
 *   lower(x)        → lowerVN(x): lower() của SQLite không đổi chữ hoa có dấu nên phải đổi thêm */

const HOM_NAY = `date('now', '+7 hours')`

/** chữ hoa tiếng Việt có dấu (lower() của SQLite chỉ đổi chữ không dấu) */
const HOA_VN = 'ĐÀÁẢÃẠĂẰẮẲẴẶÂẦẤẨẪẬÈÉẺẼẸÊỀẾỂỄỆÌÍỈĨỊÒÓỎÕỌÔỒỐỔỖỘƠỜỚỞỠỢÙÚỦŨỤƯỪỨỬỮỰỲÝỶỸỴ'
/** lower() đủ cho tiếng Việt như Postgres: đổi chữ hoa có dấu trước, rồi lower() phần còn lại */
export const lowerVN = (x: string) => `lower(${[...HOA_VN].reduce((e, ch) => `replace(${e}, '${ch}', '${ch.toLowerCase()}')`, x)})`

/* Khóa sắp xếp giống collation ICU "en-US" của Supabase (ORDER BY trên cột chữ):
 *  - bỏ dấu và không phân biệt hoa thường: "Đá mài" < "Daikin" < "Dán decal"
 *  - bỏ cả dấu gõ kiểu tổ hợp (chữ + dấu rời, một số bộ gõ tạo ra) để xếp như chữ dựng sẵn
 *  - khoảng trắng và dấu câu xếp trước chữ số, chữ số trước chữ cái: "__GROUP__" < "NV0006", "NX_DXVT0005" < "NX0001"
 * SQLite chỉ so từng byte nên phải đổi chuỗi thành khóa rồi mới so. Hai chuỗi cùng khóa thì so tiếp nguyên văn. */
const BO_DAU: [string, string][] = [
  ['àáảãạăằắẳẵặâầấẩẫậ', 'a'], ['èéẻẽẹêềếểễệ', 'e'], ['ìíỉĩị', 'i'], ['òóỏõọôồốổỗộơờớởỡợ', 'o'],
  ['ùúủũụưừứửữự', 'u'], ['ỳýỷỹỵ', 'y'], ['đ', 'd'],
]
/** thứ tự dấu câu của ICU (bảng gốc CLDR), khoảng trắng đứng đầu */
const DAU_CAU = " _-,;:!?.'\"()[]{}@*/\\&#%`^+<=>|~$"
/** dấu tổ hợp tiếng Việt: huyền, sắc, mũ, ngã, trăng, hỏi, móc, nặng */
const DAU_TO_HOP = [0x300, 0x301, 0x302, 0x303, 0x306, 0x309, 0x31b, 0x323]
const sqlChu = (c: string) => `'${c.replace(/'/g, "''")}'`
export const khoaXep = (x: string) => {
  let e = [9, 10, 13].reduce((a, n) => `replace(${a}, char(${n}), ' ')`, x)
  e = DAU_TO_HOP.reduce((a, n) => `replace(${a}, char(${n}), '')`, e)
  for (const [ds, goc] of BO_DAU) for (const ch of ds) for (const c of new Set([ch, ch.toUpperCase()])) e = `replace(${e}, '${c}', '${goc}')`
  e = `lower(${e})`
  // đổi dấu câu thành ký tự điều khiển 1, 2, 3… theo đúng thứ tự trên; hai ký tự cuối ra ' ' và '!' nhưng lúc đó ' ' và '!' đã đổi xong nên không bị đổi lại
  ;[...DAU_CAU].forEach((c, i) => { e = `replace(${e}, ${sqlChu(c)}, char(${i + 1}))` })
  return e
}
const cach = (a: string, b: string) => `CAST(julianday(${a}) - julianday(${b}) AS INTEGER)`
const congNgay = (a: string, n: string) => `date(${a}, printf('%+d days', ${n}))`
const cot = (t: string, alias = '') => d1Cols(t).map((c) => (alias ? `${alias}.${c.name}` : c.name)).join(', ')

const CV_XONG = (st: string, kq: string) => `((${lowerVN(`coalesce(${st}, '')`)} LIKE '%hoàn thành%' AND ${lowerVN(`coalesce(${st}, '')`)} NOT LIKE '%chưa%')
      OR ${lowerVN(`coalesce(${st}, '')`)} IN ('xong', 'đã xong', 'da xong', 'hoan thanh')
      OR ${lowerVN(`coalesce(${kq}, '')`)} IN ('đã xong', 'da xong', 'hoàn thành'))`

/** to_char(n, 'FM999,999,999,990[.999]') rồi bỏ số 0 cuối, như fmt_num của Postgres */
export const fmtNum = (n: string) => `CASE WHEN ${n} IS NULL THEN '—'
  WHEN ${n} = CAST(${n} AS INTEGER) THEN printf('%,d', CAST(${n} AS INTEGER))
  ELSE (CASE WHEN round(${n}, 3) < 0 AND CAST(round(${n}, 3) AS INTEGER) = 0 THEN '-' ELSE '' END)
    || printf('%,d', CAST(round(${n}, 3) AS INTEGER))
    || rtrim(substr(printf('%.3f', abs(round(${n}, 3) - CAST(round(${n}, 3) AS INTEGER))), 2), '0') END`

export interface D1View { goc: string; them: string; sql: string }

export const D1_VIEWS: Record<string, D1View> = {
  v_cong_viec: {
    goc: 'cong_viec', them: 'so_ngay_con_lai:i canh_bao thu_tu_canh_bao:i',
    sql: `SELECT ${cot('cong_viec')}, so_ngay_con_lai, canh_bao,
  CASE canh_bao WHEN 'QUÁ HẠN' THEN 0 WHEN 'ĐẾN HẠN HÔM NAY' THEN 1 WHEN 'SẮP ĐẾN HẠN' THEN 2 WHEN 'CẦN LÀM NGAY' THEN 3
    WHEN 'ĐANG LÀM' THEN 4 WHEN 'CHƯA BẮT ĐẦU' THEN 5 ELSE 6 END AS thu_tu_canh_bao
FROM (SELECT ${cot('cong_viec', 'w')}, ${cach('w.deadline', HOM_NAY)} AS so_ngay_con_lai,
  CASE
    WHEN ${CV_XONG('w.trang_thai', 'w.ket_qua')} THEN 'HOÀN THÀNH'
    WHEN w.deadline IS NOT NULL AND w.deadline < ${HOM_NAY} THEN 'QUÁ HẠN'
    WHEN w.deadline = ${HOM_NAY} THEN 'ĐẾN HẠN HÔM NAY'
    WHEN coalesce(trim(w.trang_thai), '') = '' OR ${lowerVN('w.trang_thai')} IN ('chưa thực hiện', 'tạm hoãn') THEN
      CASE WHEN ${cach('w.deadline', HOM_NAY)} <= 7 THEN 'CẦN LÀM NGAY' ELSE 'CHƯA BẮT ĐẦU' END
    WHEN ${cach('w.deadline', HOM_NAY)} <= 3 THEN 'SẮP ĐẾN HẠN'
    ELSE 'ĐANG LÀM'
  END AS canh_bao
FROM cong_viec w) x`,
  },
  v_khach_thue: {
    goc: 'khach_thue', them: 'so_ngay_con_lai:i canh_bao',
    sql: `SELECT ${cot('khach_thue')}, ${cach('ngay_ket_thuc', HOM_NAY)} AS so_ngay_con_lai,
  CASE WHEN ngay_ket_thuc IS NULL THEN '' WHEN ngay_ket_thuc < ${HOM_NAY} THEN 'ĐÃ HẾT HẠN'
    WHEN ${cach('ngay_ket_thuc', HOM_NAY)} <= 60 THEN 'SẮP HẾT HẠN' ELSE '' END AS canh_bao
FROM khach_thue k`,
  },
  v_vat_tu: {
    goc: 'vat_tu', them: 'tong_nhap:r tong_xuat:r ton_hien_tai:r canh_bao',
    sql: `SELECT ${cot('vat_tu', 'v')}, coalesce(s.tong_nhap, 0) AS tong_nhap, coalesce(s.tong_xuat, 0) AS tong_xuat,
  round(v.ton_dau + coalesce(s.tong_nhap, 0) - coalesce(s.tong_xuat, 0), 6) AS ton_hien_tai,
  CASE WHEN v.ton_toi_thieu > 0 AND (v.ton_dau + coalesce(s.tong_nhap, 0) - coalesce(s.tong_xuat, 0)) < v.ton_toi_thieu THEN 'DƯỚI TỒN TỐI THIỂU' ELSE '' END AS canh_bao
FROM vat_tu v LEFT JOIN (SELECT id_vat_tu,
    round(sum(so_luong) FILTER (WHERE loai_giao_dich = 'NHAP'), 6) AS tong_nhap,
    round(sum(so_luong) FILTER (WHERE loai_giao_dich = 'XUAT'), 6) AS tong_xuat
  FROM nhap_xuat_kho GROUP BY id_vat_tu) s ON s.id_vat_tu = v.id`,
  },
  v_de_xuat: {
    goc: 'de_xuat', them: 'so_dong:i tong_tien:r ds_ten ds_nha_cung_cap ds_don_gia ds_so_luong ds_dvt ds_thanh_tien',
    sql: `SELECT ${cot('de_xuat', 'd')}, coalesce(t.so_dong, 0) AS so_dong, coalesce(t.tong_tien, 0) AS tong_tien,
  t.ds_ten, t.ds_nha_cung_cap, t.ds_don_gia, t.ds_so_luong, t.ds_dvt, t.ds_thanh_tien
FROM de_xuat d LEFT JOIN (SELECT c.id_de_xuat, count(*) AS so_dong, round(sum(c.thanh_tien), 6) AS tong_tien,
    group_concat(coalesce(v.ten_vat_tu, tb.ten_thiet_bi, nullif(c.ten, ''), '—'), char(10) ORDER BY c.created_at, c.id) AS ds_ten,
    group_concat(coalesce(nullif(c.nha_cung_cap, ''), '—'), char(10) ORDER BY c.created_at, c.id) AS ds_nha_cung_cap,
    group_concat(${fmtNum('c.don_gia')}, char(10) ORDER BY c.created_at, c.id) AS ds_don_gia,
    group_concat(${fmtNum('c.so_luong')}, char(10) ORDER BY c.created_at, c.id) AS ds_so_luong,
    group_concat(coalesce(nullif(c.dvt, ''), v.dvt, '—'), char(10) ORDER BY c.created_at, c.id) AS ds_dvt,
    group_concat(${fmtNum('c.thanh_tien')}, char(10) ORDER BY c.created_at, c.id) AS ds_thanh_tien
  FROM de_xuat_chi_tiet c LEFT JOIN vat_tu v ON v.id = c.id_vat_tu LEFT JOIN thiet_bi tb ON tb.id = c.id_thiet_bi
  GROUP BY c.id_de_xuat) t ON t.id_de_xuat = d.id`,
  },
  v_lich_bao_tri: {
    goc: 'lich_bao_tri', them: 'tang ten_khu_vuc ten_hang_muc nhom chu_ky:i canh_bao_truoc:i ngay_goc_gan_nhat ngay_ke_tiep so_ngay_con_lai:i canh_bao',
    sql: `WITH base AS (SELECT ${cot('lich_bao_tri', 'l')}, kv.tang, kv.ten_khu_vuc, hm.ten_hang_muc, hm.nhom,
    coalesce(l.chu_ky_ngay, hm.chu_ky_mac_dinh) AS chu_ky,
    coalesce(l.canh_bao_truoc_ngay, hm.canh_bao_truoc_ngay, 7) AS canh_bao_truoc,
    (SELECT max(n.ngay_thuc_hien) FROM nhat_ky_bao_tri n WHERE n.id_khu_vuc = l.id_khu_vuc AND n.id_hang_muc = l.id_hang_muc) AS ngay_goc_gan_nhat
  FROM lich_bao_tri l LEFT JOIN khu_vuc kv ON kv.id = l.id_khu_vuc LEFT JOIN hang_muc_bao_tri hm ON hm.id = l.id_hang_muc),
calc AS (SELECT b.*, ${congNgay('b.ngay_goc_gan_nhat', 'b.chu_ky')} AS ngay_ke_tiep,
    ${cach(congNgay('b.ngay_goc_gan_nhat', 'b.chu_ky'), HOM_NAY)} AS so_ngay_con_lai FROM base b)
SELECT ${cot('lich_bao_tri')}, tang, ten_khu_vuc, ten_hang_muc, nhom, chu_ky, canh_bao_truoc, ngay_goc_gan_nhat, ngay_ke_tiep, so_ngay_con_lai,
  CASE WHEN ${lowerVN("coalesce(trang_thai, '')")} LIKE '%ngưng%' THEN 'TẠM NGƯNG'
    WHEN ngay_goc_gan_nhat IS NULL THEN 'CHỜ NGÀY GỐC'
    WHEN chu_ky IS NULL THEN 'THIẾU CHU KỲ'
    WHEN so_ngay_con_lai < 0 THEN 'TRỄ LỊCH'
    WHEN so_ngay_con_lai = 0 THEN 'ĐẾN HẠN HÔM NAY'
    WHEN so_ngay_con_lai <= canh_bao_truoc THEN 'SẮP ĐẾN HẠN'
    ELSE 'CÒN LỊCH' END AS canh_bao
FROM calc c`,
  },
  v_nhat_ky_bao_tri: {
    goc: 'nhat_ky_bao_tri', them: 'ngay_ke_tiep da_co_lan_sau:b canh_bao',
    sql: `WITH base AS (SELECT ${cot('nhat_ky_bao_tri', 'n')},
    coalesce(CASE WHEN CAST(json_extract(n.extra, '$.NGAY_KE_TIEP') AS TEXT) GLOB '[0-9][0-9][0-9][0-9]-[0-9][0-9]-[0-9][0-9]*'
        THEN date(substr(CAST(json_extract(n.extra, '$.NGAY_KE_TIEP') AS TEXT), 1, 10)) END,
      ${congNgay('n.ngay_thuc_hien', `(SELECT coalesce(l.chu_ky_ngay, hm.chu_ky_mac_dinh) FROM hang_muc_bao_tri hm
        LEFT JOIN lich_bao_tri l ON l.id_khu_vuc = n.id_khu_vuc AND l.id_hang_muc = n.id_hang_muc WHERE hm.id = n.id_hang_muc LIMIT 1)`)}) AS ngay_ke_tiep,
    EXISTS (SELECT 1 FROM nhat_ky_bao_tri m WHERE m.id_khu_vuc = n.id_khu_vuc AND m.id_hang_muc = n.id_hang_muc AND m.ngay_thuc_hien > n.ngay_thuc_hien) AS da_co_lan_sau
  FROM nhat_ky_bao_tri n)
SELECT ${cot('nhat_ky_bao_tri')}, ngay_ke_tiep, da_co_lan_sau,
  CASE WHEN da_co_lan_sau THEN 'ĐÃ BẢO TRÌ' WHEN ngay_ke_tiep IS NULL THEN NULL
    WHEN ngay_ke_tiep < ${HOM_NAY} THEN 'TRỄ HẠN' WHEN ngay_ke_tiep = ${HOM_NAY} THEN 'ĐẾN HẠN'
    WHEN ${cach('ngay_ke_tiep', HOM_NAY)} <= 7 THEN 'SẮP ĐẾN HẠN' ELSE 'MỚI BẢO TRÌ' END AS canh_bao
FROM base b`,
  },
}

/** câu lệnh dựng lại view trên D1 (chạy sau khi tạo bảng, mỗi lần chép) */
export const d1ViewStmts = () => Object.entries(D1_VIEWS).flatMap(([v, d]) => [`DROP VIEW IF EXISTS ${v}`, `CREATE VIEW ${v} AS ${d.sql}`])

/** kiểu từng cột của view: cột của bảng gốc + cột tính thêm */
export const d1ViewSpec = (v: string) => `${d1Cols(D1_VIEWS[v].goc).map((c) => (c.kind === 't' ? c.name : `${c.name}:${c.kind}`)).join(' ')} ${D1_VIEWS[v].them}`
