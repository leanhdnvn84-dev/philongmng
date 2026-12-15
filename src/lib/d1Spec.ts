/* Bản sao Cloudflare D1 (giai đoạn 1): cấu trúc bảng và cách đổi dữ liệu Supabase sang câu lệnh SQLite.
 * Không có 'server-only' để test chạy được. Cột viết "ten:kiểu": i = số nguyên, r = số thực, b = đúng/sai (lưu 0/1),
 * j = JSON (lưu chuỗi), không ghi = chữ. Lấy từ cấu trúc Supabase 12/2026; thêm cột ở Supabase thì thêm ở đây
 * (bản sao tự báo cột mới chưa có để không bỏ sót).
 * Không chép: sao_luu (bản sao lưu), mật khẩu và mã đặt lại, khóa thông báo đẩy, mã Telegram tạm, trạng thái trực tuyến,
 * tín hiệu thay đổi cho Realtime (thay_doi) và số đo tốc độ (toc_do). */

export const D1_TABLES: Record<string, string> = {
  vai_tro: 'id ten_vai_tro mo_ta sieu_quan_tri:b extra:j created_at',
  phan_quyen: 'id id_vai_tro module xem:b them:b sua:b xoa:b duyet:b extra:j',
  users: 'id email ho_ten id_nhan_vien id_vai_tro trang_thai created_at updated_at ten_dang_nhap anh_dai_dien',
  nhan_vien: 'id ho_ten ten_goi_khac phong_ban chuc_vu dien_thoai email doi_pccc:b nhiem_vu_pccc trang_thai ghi_chu extra:j created_at updated_at',
  nha_thau: 'id ten_cong_ty nguoi_lien_he dien_thoai email linh_vuc ma_so_thue dia_chi trang_thai ghi_chu extra:j created_at',
  nha_cung_cap: 'id ten_nha_cung_cap nguoi_lien_he dien_thoai email ma_so_thue dia_chi trang_thai ghi_chu extra:j created_at',
  khu_vuc: 'id ma_khu_vuc tang ten_khu_vuc loai_khu_vuc trang_thai ghi_chu extra:j created_at id_toa_nha id_tang',
  hang_muc_bao_tri: 'id ten_hang_muc nhom chu_ky_mac_dinh:i canh_bao_truoc_ngay:i ap_dung_loai_khu_vuc trang_thai ghi_chu extra:j created_at',
  chi_tiet_van_hanh: 'id id_nhom stt_nhom:i nhom_he_thong hang_muc_thiet_bi noi_dung_kiem_tra tan_suat chu_ky_ngay:i van_ban_theo_doi trang_thai ghi_chu extra:j created_at',
  lich_bao_tri: 'id id_khu_vuc id_hang_muc chu_ky_ngay:i canh_bao_truoc_ngay:i id_nguoi_phu_trach trang_thai ghi_chu extra:j created_at',
  nhat_ky_bao_tri: 'id id_lich id_khu_vuc id_hang_muc id_thiet_bi ngay_thuc_hien id_nguoi_thuc_hien id_nha_thau noi_dung_thuc_hien ket_qua trang_thai ghi_chu extra:j created_at updated_at don_vi_thuc_hien chi_phi:r',
  cong_viec: 'id ngay_giao noi_dung khu_vuc id_nguoi_giao id_nguoi_thuc_hien nguoi_lam_cung id_nha_thau deadline muc_do trang_thai tien_do giai_doan giai_doan_hien_tai ngay_hoan_thanh ket_qua ghi_chu extra:j created_at updated_at cach_thuc_hien don_vi_thuc_hien',
  cong_viec_hang_ngay: 'id ngay noi_dung cach_thuc_hien id_nguoi_giao id_nguoi_thuc_hien nguoi_lam_cung id_nha_thau trang_thai tien_do giai_doan giai_doan_hien_tai ngay_hoan_thanh ghi_chu extra:j created_at updated_at don_vi_thuc_hien',
  khach_ra_vao: 'id ngay gio_vao ngay_hen gio_hen ho_ten sdt giay_to nguoi_di_cung dia_chi cong_ty nguoi_can_gap phong_ban tang cong_ty_lien_he noi_dung muc_dich bien_so_xe nguoi_dang_ky gio_ra nguoi_checkout trang_thai ghi_chu extra:j created_at updated_at',
  vat_tu: 'id ten_vat_tu nhom dvt thong_so ton_dau:r ton_toi_thieu:r vi_tri trang_thai ghi_chu extra:j created_at',
  nhap_xuat_kho: 'id ngay id_vat_tu loai_giao_dich so_luong:r nguon_giao_dich id_chung_tu id_nguoi_thuc_hien noi_dung ghi_chu nguoi_tao extra:j created_at don_gia:r thanh_tien:r',
  thiet_bi: 'id ten_thiet_bi loai_thiet_bi nhom hang model serial thong_so ngay_mua han_bao_hanh ngay_nhap_kho id_khu_vuc id_nguoi_su_dung id_nguoi_quan_ly phong_ban muc_dich_su_dung tinh_trang trang_thai ghi_chu extra:j created_at updated_at so_luong:i ngay_ban_giao ngay_du_kien_thu_hoi so_bien_ban link_bien_ban',
  thu_hoi: 'id id_thiet_bi ngay_thu_hoi id_nguoi_tra id_nguoi_nhan_thu_hoi tinh_trang_khi_tra trang_thai_sau_thu_hoi id_khu_vuc_sau_thu_hoi huong_xu_ly so_bien_ban ghi_chu extra:j created_at',
  lich_su_chuyen_thiet_bi: 'id ngay_chuyen id_thiet_bi ten_thiet_bi tu_khu_vuc den_khu_vuc tu_nguoi_dung den_nguoi_dung id_nguoi_thuc_hien ly_do ghi_chu extra:j created_at',
  de_xuat: 'id loai_de_xuat ngay_de_xuat id_nguoi_de_xuat noi_dung muc_dich_ly_do trang_thai nguoi_duyet ngay_duyet ghi_chu extra:j created_at updated_at',
  de_xuat_chi_tiet: 'id id_de_xuat id_vat_tu id_thiet_bi ten dvt so_luong:r don_gia:r thanh_tien:r nha_cung_cap muc_dich_ly_do ghi_chu extra:j created_at',
  toa_nha: 'id ten_toa_nha dia_chi_toa_nha hinh_anh_toa_nha extra:j created_at ky_hieu',
  tang: 'id id_toa_nha ten_tang ma_tang_khu_vuc dien_tich:r trang_thai_su_dung bao_gia ghi_chu extra:j created_at',
  khach_thue: 'id ten_khach_thue nguoi_lien_he dien_thoai email dia_chi ma_so_thue id_tang dien_tich:r ngay_bat_dau ngay_ket_thuc trang_thai ghi_chu extra:j created_at updated_at',
  thue_mat_bang: 'id id_tang id_khach_thue ngay_bat_dau ngay_ket_thuc dien_tich:r gia_thue trang_thai ngay_tra ghi_chu nguoi_tao created_at updated_at ma_hop_dong',
  khach_hang_tiem_nang: 'id ten_khach_hang nguoi_lien_he dien_thoai email id_khu_vuc_quan_tam dien_tich_quan_tam:r ngay_tiep_nhan ngay_hen_lien_he nguon_khach_hang trang_thai muc_do_tiem_nang id_nguoi_phu_trach ghi_chu extra:j created_at',
  tien_dien: 'id ky ngay_chot id_khach_thue ten_khach_thue id_tang tang ma_cong_to ten_cong_to nhom_hoa_don chi_so_cu:r chi_so_moi:r so_kwh:r don_gia:r thanh_tien:r vat:r chu_ky_thang:i trang_thai ghi_chu nguon nguoi_cap_nhat extra:j created_at updated_at',
  thanh_toan_dien: 'id ky nhom_hoa_don id_khach_thue ten_khach_thue ngay_thanh_toan so_tien:r hinh_thuc ghi_chu nguoi_ghi created_at',
  danh_muc: 'id loai gia_tri thu_tu:i extra:j',
  lich_su_in: 'id thoi_gian id_de_xuat loai_de_xuat nguoi_in lan_in:i extra:j',
  lich_su_dang_nhap: 'id id_nguoi_dung email thoi_gian ip_cong_cong vi_tri_gan_dung ten_thiet_bi ma_thiet_bi trinh_duyet he_dieu_hanh nguon_thong_tin extra:j',
  cau_hinh_email_canh_bao: 'id ma_canh_bao ten_canh_bao bat:b so_ngay_bao_truoc:i gio_gui email_quan_tri ghi_chu email_gui email_nhan gui_nguoi_thuc_hien gui_nguoi_lam_cung gui_nguoi_giao extra:j',
  nhat_ky_email_canh_bao: 'id ngay_gui ma_canh_bao module id_ban_ghi nguoi_nhan tieu_de trang_thai so_ngay_con_lai:i noi_dung extra:j',
  canh_bao_ngay: 'ma_canh_bao ngay giu_luc',
  data_audit_archive: 'id ngay_xu_ly sheet_nguon id_goc loai_loi ly_do data_goc trang_thai extra:j',
  hinh_anh_tien_do: 'id nguon id_cong_viec ngay gio giai_doan dong_tien_do file_id thumb_id nguoi_tai an:b extra:j',
  tep_dinh_kem: 'id bang id_ban_ghi ten mime kich_thuoc:i file_id nguoi_tai created_at',
  cau_hinh_he_thong: 'khoa gia_tri nguoi_sua updated_at',
  tin_nhan: 'id thoi_gian id_nguoi_gui id_nguoi_nhan noi_dung extra:j',
  chat_doc: 'user_key conv doc_den',
  telegram_lien_ket: 'telegram_id user_id ngay_lien_ket',
  audit_logs: 'id user_id user_email table_name record_id action changes:j created_at',
  sys_id_sequence: 'prefix last_value:i',
  doi_ma: 'bang ma_cu ma_moi ly_do created_at',
}

/** khóa chính của các bảng không dùng cột id */
/** bảng phiên/bảo mật chưa chép sang D1: khi chạy trên D1 vẫn đọc/ghi ở Supabase cho tới đợt chuyển đăng nhập */
export const D1_CHI_SUPABASE = ['legacy_auth', 'dat_lai_mat_khau', 'dang_nhap_sai', 'push_dang_ky', 'telegram_ma_lien_ket', 'telegram_xac_nhan', 'hien_dien', 'sao_luu', 'thay_doi', 'toc_do']

export const D1_PK: Record<string, string[]> = {
  cau_hinh_he_thong: ['khoa'], sys_id_sequence: ['prefix'], canh_bao_ngay: ['ma_canh_bao', 'ngay'], chat_doc: ['user_key', 'conv'], telegram_lien_ket: ['telegram_id'], doi_ma: ['bang', 'ma_cu'],
}

/** cột TEXT trên D1 nhưng trên Supabase là ngày, giờ hoặc uuid: xếp theo giá trị (so từng byte là đúng với định dạng ISO), không theo bảng chữ.
 *  Lấy từ information_schema của Supabase. */
export const D1_KHONG_CHU = new Set((
  'canh_bao_ngay.ngay cong_viec.deadline cong_viec.ngay_giao cong_viec.ngay_hoan_thanh cong_viec_hang_ngay.ngay cong_viec_hang_ngay.ngay_hoan_thanh ' +
  'de_xuat.ngay_de_xuat de_xuat.ngay_duyet hinh_anh_tien_do.ngay khach_hang_tiem_nang.ngay_hen_lien_he khach_hang_tiem_nang.ngay_tiep_nhan ' +
  'khach_ra_vao.ngay khach_ra_vao.ngay_hen khach_thue.ngay_bat_dau khach_thue.ngay_ket_thuc lich_su_chuyen_thiet_bi.ngay_chuyen nhap_xuat_kho.ngay ' +
  'nhat_ky_bao_tri.ngay_thuc_hien thanh_toan_dien.ngay_thanh_toan thiet_bi.han_bao_hanh thiet_bi.ngay_ban_giao thiet_bi.ngay_du_kien_thu_hoi ' +
  'thiet_bi.ngay_mua thiet_bi.ngay_nhap_kho thu_hoi.ngay_thu_hoi thue_mat_bang.ngay_bat_dau thue_mat_bang.ngay_ket_thuc thue_mat_bang.ngay_tra ' +
  'tien_dien.ngay_chot doi_ma.created_at v_cong_viec.deadline v_cong_viec.ngay_giao v_cong_viec.ngay_hoan_thanh v_de_xuat.ngay_de_xuat v_de_xuat.ngay_duyet ' +
  'v_khach_thue.ngay_bat_dau v_khach_thue.ngay_ket_thuc v_lich_bao_tri.ngay_goc_gan_nhat v_lich_bao_tri.ngay_ke_tiep v_nhat_ky_bao_tri.ngay_ke_tiep ' +
  'v_nhat_ky_bao_tri.ngay_thuc_hien audit_logs.created_at canh_bao_ngay.giu_luc cau_hinh_he_thong.updated_at chat_doc.doc_den ' +
  'chi_tiet_van_hanh.created_at cong_viec.created_at cong_viec.updated_at cong_viec_hang_ngay.created_at cong_viec_hang_ngay.updated_at ' +
  'data_audit_archive.ngay_xu_ly de_xuat.created_at de_xuat.updated_at de_xuat_chi_tiet.created_at hang_muc_bao_tri.created_at ' +
  'khach_hang_tiem_nang.created_at khach_ra_vao.created_at khach_ra_vao.updated_at khach_thue.created_at khach_thue.updated_at khu_vuc.created_at ' +
  'lich_bao_tri.created_at lich_su_chuyen_thiet_bi.created_at lich_su_dang_nhap.thoi_gian lich_su_in.thoi_gian nha_cung_cap.created_at ' +
  'nha_thau.created_at nhan_vien.created_at nhan_vien.updated_at nhap_xuat_kho.created_at nhat_ky_bao_tri.created_at nhat_ky_bao_tri.updated_at ' +
  'nhat_ky_email_canh_bao.ngay_gui tang.created_at telegram_lien_ket.ngay_lien_ket tep_dinh_kem.created_at thanh_toan_dien.created_at thiet_bi.created_at ' +
  'thiet_bi.updated_at thu_hoi.created_at thue_mat_bang.created_at thue_mat_bang.updated_at tien_dien.created_at tien_dien.updated_at tin_nhan.thoi_gian ' +
  'toa_nha.created_at users.created_at users.updated_at v_cong_viec.created_at v_cong_viec.updated_at v_de_xuat.created_at v_de_xuat.updated_at ' +
  'v_khach_thue.created_at v_khach_thue.updated_at v_lich_bao_tri.created_at v_nhat_ky_bao_tri.created_at v_nhat_ky_bao_tri.updated_at ' +
  'v_vat_tu.created_at vai_tro.created_at vat_tu.created_at audit_logs.id audit_logs.user_id telegram_lien_ket.user_id thanh_toan_dien.id users.id'
).split(' '))

type Kind = 't' | 'i' | 'r' | 'b' | 'j'
export interface D1Col { name: string; kind: Kind }
export const d1Cols = (table: string): D1Col[] =>
  D1_TABLES[table].split(' ').map((c) => { const [name, k] = c.split(':'); return { name, kind: (k ?? 't') as Kind } })

const SQL_TYPE: Record<Kind, string> = { t: 'TEXT', j: 'TEXT', i: 'INTEGER', b: 'INTEGER', r: 'REAL' }
export function d1CreateTable(table: string) {
  const cols = d1Cols(table).map((c) => `${c.name} ${SQL_TYPE[c.kind]}`)
  return `CREATE TABLE IF NOT EXISTS ${table} (${cols.join(', ')}, PRIMARY KEY (${(D1_PK[table] ?? ['id']).join(', ')}))`
}
/** bảng đã có sẵn trên D1 có đúng các cột của bản sao không (khác thì phải dựng lại bảng) */
export const d1BangKhop = (table: string, cotDangCo: string[]) => {
  const can = d1Cols(table).map((c) => c.name).sort().join(','), co = [...cotDangCo].sort().join(',')
  return can === co
}
/** tên cất bảng cũ không đúng cấu trúc: giữ lại dữ liệu cũ thay vì xóa */
export const d1TenBangCu = (table: string, now = new Date()) => `${table}__cu_${now.toISOString().slice(0, 19).replace(/\D/g, '')}`

/** nhật ký mỗi lần chép, đọc lại ở trang Cài đặt hệ thống */
export const D1_LOG_TABLE = 'CREATE TABLE IF NOT EXISTS _dong_bo (id INTEGER PRIMARY KEY AUTOINCREMENT, bat_dau TEXT, ket_thuc TEXT, trang_thai TEXT, so_bang INTEGER, so_dong INTEGER, chi_tiet TEXT)'

/** giá trị viết thẳng trong câu SQL (SQLite: chuỗi trong nháy đơn, nháy đơn nhân đôi, không có ký tự thoát khác) */
export function d1Literal(v: unknown, kind: Kind): string {
  if (v === null || v === undefined) return 'NULL'
  if (kind === 'b') return v === true || v === 'true' || v === 1 || v === '1' ? '1' : '0'
  if ((kind === 'i' || kind === 'r') && (typeof v === 'number' || (typeof v === 'string' && /^-?\d+(\.\d+)?(e[+-]?\d+)?$/i.test(v.trim())))) {
    const n = Number(v)
    return Number.isFinite(n) ? String(n) : 'NULL'
  }
  const s = typeof v === 'string' ? v : JSON.stringify(v)
  return `'${s.replace(/\u0000/g, '').replace(/'/g, "''")}'`
}

/** giá trị D1 sẽ trả về sau khi ghi bằng d1Literal: dùng để đối chiếu từng ô */
export function d1Value(v: unknown, kind: Kind): string | number | null {
  const lit = d1Literal(v, kind)
  if (lit === 'NULL') return null
  if (lit.startsWith("'")) {
    const s = lit.slice(1, -1).replace(/''/g, "'")
    // cột số nhận chuỗi trông như số thì SQLite tự đổi sang số
    return (kind === 'i' || kind === 'r') && /^-?\d+(\.\d+)?$/.test(s.trim()) ? Number(s) : s
  }
  return Number(lit)
}

/** dấu vân tay một dòng (theo đúng thứ tự cột) để so Supabase với D1 */
export const d1RowKey = (cols: D1Col[], vals: unknown[]) => JSON.stringify(vals.map((v, i) => (cols[i].kind === 'r' || cols[i].kind === 'i') && typeof v === 'number' ? Number(v) : v))

/** câu INSERT nhiều dòng, mỗi câu tối đa ~90 KB (giới hạn 100 KB mỗi câu của D1) */
export function d1Inserts(table: string, rows: Record<string, unknown>[], maxBytes = 90_000): string[] {
  const cols = d1Cols(table), head = `INSERT INTO ${table} (${cols.map((c) => c.name).join(', ')}) VALUES `
  const out: string[] = []
  let cur: string[] = [], size = head.length
  for (const r of rows) {
    const v = `(${cols.map((c) => d1Literal(r[c.name], c.kind)).join(', ')})`
    if (cur.length && size + v.length + 1 > maxBytes) { out.push(head + cur.join(',')); cur = []; size = head.length }
    cur.push(v); size += v.length + 1
  }
  if (cur.length) out.push(head + cur.join(','))
  return out
}

/** cột có ở Supabase nhưng chưa có trong bản sao: báo lại để bổ sung D1_TABLES */
export function d1MissingCols(table: string, rows: Record<string, unknown>[]) {
  const known = new Set(d1Cols(table).map((c) => c.name)), miss = new Set<string>()
  for (const r of rows.slice(0, 50)) for (const k of Object.keys(r)) if (!known.has(k)) miss.add(k)
  return [...miss]
}
