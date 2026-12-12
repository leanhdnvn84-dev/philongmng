import { NextRequest, NextResponse } from 'next/server'
import { dataDb } from '@/lib/dataDb'
import { getAuth, type AuthContext } from '@/lib/auth'
import { audit, todayVN } from '@/lib/crud'
import { DG_KHOA_CHON, TIEU_CHI_TAY, laQuanLy, dgKhoaKy, hanBaoTri, kyRange, tinhDanhGia, type ChamTay } from '@/lib/danhGia'

export const dynamic = 'force-dynamic'
export const maxDuration = 30

const loi = (error: string, status = 400) => NextResponse.json({ success: false, error }, { status })
const NHOM_MAC_DINH = /kỹ thuật/i
const KHONG_MAC_DINH = /quản lý|giám đốc|thợ ngoài|khách thuê|lễ tân/i

async function all(q: () => any) { const out: any[] = []; for (let f = 0; ; f += 1000) { const { data, error } = await q().range(f, f + 999); if (error) throw error; out.push(...(data ?? [])); if (!data || data.length < 1000) break } return out }
async function docCauHinh(khoa: string) {
  const { data } = await dataDb().from('cau_hinh_he_thong').select('gia_tri').eq('khoa', khoa).maybeSingle()
  try { return data?.gia_tri ? JSON.parse(data.gia_tri) : null } catch { return null }
}
async function ghiCauHinh(khoa: string, v: unknown, a: AuthContext) {
  const { error } = await dataDb().from('cau_hinh_he_thong').upsert({ khoa, gia_tri: JSON.stringify(v), nguoi_sua: a.email, updated_at: new Date().toISOString() })
  if (error) throw error
}

export async function GET(req: NextRequest) {
  const auth = await getAuth().catch(() => null)
  if (!auth) return loi('Chưa đăng nhập', 401)
  if (!laQuanLy(auth)) return loi('Chỉ Super Admin và Quản lý được xem đánh giá', 403)
  const ky = req.nextUrl.searchParams.get('ky') ?? ''
  const r = kyRange(ky)
  if (!r) return loi('Kỳ đánh giá không hợp lệ')
  const db = dataDb(), homNay = todayVN(), chot = r.to < homNay ? r.to : homNay

  const nhanVien = (await all(() => db.from('nhan_vien').select('id, ho_ten, chuc_vu, phong_ban').eq('trang_thai', 'Đang làm việc').order('id')))
  const daChon: string[] | null = await docCauHinh(DG_KHOA_CHON)
  const ids = (daChon ?? nhanVien.filter((n) => NHOM_MAC_DINH.test(`${n.phong_ban} ${n.chuc_vu}`) && !KHONG_MAC_DINH.test(`${n.chuc_vu}`)).map((n) => n.id))
    .filter((id) => nhanVien.some((n) => n.id === id))

  const [viec, hangNgay, logs, lich, cham] = await Promise.all([
    all(() => db.from('v_cong_viec').select('id, id_nguoi_thuc_hien, nguoi_lam_cung, muc_do, deadline, ngay_hoan_thanh, canh_bao').gte('ngay_giao', r.from).lte('ngay_giao', r.to).order('id')),
    all(() => db.from('cong_viec_hang_ngay').select('id, id_nguoi_thuc_hien, trang_thai, ngay, ngay_hoan_thanh').gte('ngay', r.from).lte('ngay', r.to).order('id')),
    all(() => db.from('nhat_ky_bao_tri').select('id, id_khu_vuc, id_hang_muc, ngay_thuc_hien, id_nguoi_thuc_hien').lte('ngay_thuc_hien', r.to).order('id')),
    all(() => db.from('v_lich_bao_tri').select('id_khu_vuc, id_hang_muc, chu_ky, canh_bao, id_nguoi_phu_trach, trang_thai').order('id')),
    docCauHinh(dgKhoaKy(ky)),
  ])
  const chuKy = new Map(lich.map((l) => [`${l.id_khu_vuc}|${l.id_hang_muc}`, l.chu_ky as number | null]))
  const han = hanBaoTri(logs, (kv, hm) => chuKy.get(`${kv}|${hm}`) ?? null)
  // kế hoạch đang trễ chỉ phản ánh hôm nay: chỉ trừ điểm khi kỳ có hôm nay
  const keHoachTre: Record<string, number> = {}
  if (r.from <= homNay && homNay <= r.to) for (const l of lich) if (l.canh_bao === 'TRỄ LỊCH' && l.id_nguoi_phu_trach) keHoachTre[l.id_nguoi_phu_trach] = (keHoachTre[l.id_nguoi_phu_trach] ?? 0) + 1

  const rows = tinhDanhGia({
    ids, chot, keHoachTre, cham: cham ?? {},
    viec: viec.map((v) => ({ ...v, xong: v.canh_bao === 'HOÀN THÀNH' })),
    hangNgay: hangNgay.map((h) => ({ id_nguoi_thuc_hien: h.id_nguoi_thuc_hien, ngay: h.ngay, ngay_hoan_thanh: h.ngay_hoan_thanh, xong: /hoàn thành/i.test(h.trang_thai ?? '') && !/chưa/i.test(h.trang_thai ?? '') })),
    baoTri: logs.filter((l) => l.ngay_thuc_hien >= r.from).map((l) => ({ id_nguoi_thuc_hien: l.id_nguoi_thuc_hien, ngay_thuc_hien: l.ngay_thuc_hien, han: han.get(l.id) ?? null })),
  })
  return NextResponse.json({ success: true, ky, ...r, chot, macDinh: daChon === null, ids, nhanVien, rows })
}

export async function POST(req: NextRequest) {
  const auth = await getAuth().catch(() => null)
  if (!auth) return loi('Chưa đăng nhập', 401)
  if (!laQuanLy(auth)) return loi('Chỉ Super Admin và Quản lý được chấm đánh giá', 403)
  const body = await req.json().catch(() => ({}))

  if (body.loai === 'chon') {
    const ids = Array.isArray(body.ids) ? [...new Set<string>(body.ids.map(String))].filter((s) => /^[A-Za-z0-9_-]{1,40}$/.test(s)) : null
    if (!ids) return loi('Danh sách nhân viên không hợp lệ')
    await ghiCauHinh(DG_KHOA_CHON, ids, auth)
    await audit(auth, 'cau_hinh_he_thong', DG_KHOA_CHON, 'update', { ids })
    return NextResponse.json({ success: true, message: `Đã lưu ${ids.length} nhân viên được đánh giá` })
  }

  if (body.loai === 'cham') {
    const ky = String(body.ky ?? ''), id = String(body.id_nhan_vien ?? '')
    if (!kyRange(ky)) return loi('Kỳ đánh giá không hợp lệ')
    if (!/^[A-Za-z0-9_-]{1,40}$/.test(id)) return loi('Mã nhân viên không hợp lệ')
    const diem: ChamTay = {}
    for (const t of TIEU_CHI_TAY) {
      const v = Number(body[t.key])
      if (!Number.isInteger(v) || v < 1 || v > 5) return loi(`${t.label}: chấm từ 1 đến 5`)
      diem[t.key] = v
    }
    const nhanXet = String(body.nhan_xet ?? '').trim().slice(0, 1000)
    const khoa = dgKhoaKy(ky)
    const cu = (await docCauHinh(khoa)) ?? {}
    cu[id] = { ...diem, nhan_xet: nhanXet || undefined, nguoi_cham: auth.name || auth.email, luc: new Date().toISOString() }
    await ghiCauHinh(khoa, cu, auth)
    await audit(auth, 'cau_hinh_he_thong', khoa, 'update', { id_nhan_vien: id, ...diem, nhan_xet: nhanXet })
    return NextResponse.json({ success: true, message: `Đã lưu điểm chấm ${id}` })
  }
  return loi('Yêu cầu không hợp lệ')
}
