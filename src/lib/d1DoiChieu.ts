import { D1_PK, D1_TABLES, d1Cols } from '@/lib/d1Spec'
import { D1_VIEWS } from '@/lib/d1Views'

/* Chạy cùng một bộ truy vấn trên Supabase và trên lớp D1, so kết quả. Dùng để kiểm chứng lớp D1 trước khi bật công tắc.
 * Hàm thuần: nhận hai client có cùng cách gọi from()…, không tự đọc cấu hình. */

type Client = { from(t: string): any }
export interface MauTruyVan { ten: string; chay: (c: Client) => PromiseLike<{ data: unknown; error: { message: string } | null; count?: number | null }> }

const pk = (t: string) => D1_PK[t] ?? ['id']
const theoKhoa = (q: any, t: string) => pk(t).reduce((a, k) => a.order(k), q)
/** bảng có created_at: chỉ so các dòng tạo trước lần chép, vì dòng mới sau đó (nhật ký, tin nhắn…) chắc chắn chưa có trên D1 */
const truocMoc = (q: any, t: string, moc?: string) => (moc && d1Cols(t).some((c) => c.name === 'created_at') ? q.lte('created_at', moc) : q)

export function boTruyVanMau(moc?: string): MauTruyVan[] {
  const ds: MauTruyVan[] = []
  for (const t of Object.keys(D1_TABLES)) {
    ds.push({ ten: `${t}: 300 dòng đầu theo khóa`, chay: (c) => theoKhoa(truocMoc(c.from(t).select('*'), t, moc), t).limit(300) })
    ds.push({ ten: `${t}: đếm dòng`, chay: (c) => truocMoc(c.from(t).select('*', { count: 'exact', head: true }), t, moc) })
  }
  for (const v of Object.keys(D1_VIEWS)) {
    ds.push({ ten: `${v}: 300 dòng đầu`, chay: (c) => c.from(v).select('*').order('id').limit(300) })
    ds.push({ ten: `${v}: đếm dòng`, chay: (c) => c.from(v).select('*', { count: 'exact', head: true }) })
  }
  ds.push(
    { ten: 'việc quá hạn (v_cong_viec)', chay: (c) => c.from('v_cong_viec').select('id, so_ngay_con_lai, canh_bao').eq('canh_bao', 'QUÁ HẠN').order('deadline').order('id') },
    { ten: 'vật tư dưới tồn tối thiểu (v_vat_tu)', chay: (c) => c.from('v_vat_tu').select('id, ton_hien_tai').eq('canh_bao', 'DƯỚI TỒN TỐI THIỂU').order('id') },
    { ten: 'nhân viên đang làm việc', chay: (c) => c.from('nhan_vien').select('id, ho_ten, doi_pccc').eq('trang_thai', 'Đang làm việc').order('ho_ten') },
    { ten: 'việc hằng ngày từ 01/12, mới nhất trước', chay: (c) => c.from('cong_viec_hang_ngay').select('id, ngay, trang_thai').gte('ngay', '2026-12-01').order('ngay', { ascending: false }).order('id').limit(100) },
    { ten: 'công việc tìm "tầng" (or + ilike)', chay: (c) => c.from('cong_viec').select('id').or('noi_dung.ilike.*tầng*,id.eq.CV0001').order('id') },
    { ten: 'công việc chưa có hạn, xếp NULL cuối', chay: (c) => c.from('cong_viec').select('id, deadline').order('deadline', { ascending: false, nullsFirst: false }).order('id').limit(50) },
    { ten: 'đề xuất theo nhiều trạng thái (in)', chay: (c) => c.from('de_xuat').select('id, trang_thai').in('trang_thai', ['Chờ duyệt', 'Đã duyệt']).order('id') },
    { ten: 'tài khoản kèm vai trò (bảng liên kết)', chay: (c) => c.from('users').select('id, email, vai_tro(ten_vai_tro, sieu_quan_tri)').order('id') },
    { ten: 'phiếu kho có chứng từ (not is null)', chay: (c) => c.from('nhap_xuat_kho').select('id, so_luong, don_gia').not('id_chung_tu', 'is', null).order('id').limit(200) },
    { ten: 'tiền điện phân trang (range)', chay: (c) => c.from('tien_dien').select('id, so_kwh, thanh_tien').order('id').range(100, 149) },
    { ten: 'một nhân viên (maybeSingle)', chay: (c) => c.from('nhan_vien').select('*').eq('id', 'NV0001').maybeSingle() },
  )
  return ds
}

/** chuỗi so sánh ổn định: khóa đối tượng xếp theo thứ tự chữ cái */
export function chuan(v: unknown): string {
  if (Array.isArray(v)) return `[${v.map(chuan).join(',')}]`
  if (v && typeof v === 'object') return `{${Object.keys(v).sort().map((k) => `${JSON.stringify(k)}:${chuan((v as any)[k])}`).join(',')}}`
  return JSON.stringify(v ?? null)
}

export interface KetQuaDoiChieu { tong: number; khop: number; lech: { ten: string; chi_tiet: string }[]; moc?: string | null }

export async function doiChieuTruyVan(goc: Client, d1: Client, moc?: string | null, ds = boTruyVanMau(moc ?? undefined)): Promise<KetQuaDoiChieu> {
  const kq: KetQuaDoiChieu = { tong: ds.length, khop: 0, lech: [], moc: moc ?? null }
  // chạy từng nhóm 6 truy vấn song song cho nhanh mà không dồn quá nhiều kết nối
  const nhom: MauTruyVan[][] = []
  for (let i = 0; i < ds.length; i += 6) nhom.push(ds.slice(i, i + 6))
  for (const g of nhom) for (const [m, a, b] of await Promise.all(g.map(async (m) => [m, await m.chay(goc), await m.chay(d1)] as const))) {
    let chiTiet = ''
    if (a.error || b.error) chiTiet = `lỗi: Supabase ${a.error?.message ?? 'ok'} · D1 ${b.error?.message ?? 'ok'}`
    else if ((a.count ?? null) !== (b.count ?? null)) chiTiet = `số dòng: Supabase ${a.count} · D1 ${b.count}`
    else if (chuan(a.data) !== chuan(b.data)) {
      const x = Array.isArray(a.data) ? a.data : [a.data], y = Array.isArray(b.data) ? b.data : [b.data]
      const i = x.findIndex((r, k) => chuan(r) !== chuan(y[k]))
      chiTiet = `khác ở dòng ${i + 1}/${x.length}: Supabase ${chuan(x[i]).slice(0, 160)} · D1 ${chuan(y[i]).slice(0, 160)}`
    }
    if (chiTiet) kq.lech.push({ ten: m.ten, chi_tiet: chiTiet })
    else kq.khop++
  }
  return kq
}
