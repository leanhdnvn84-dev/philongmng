import { NextRequest, NextResponse } from 'next/server'
import { supabaseAdmin } from '@/lib/supabase/admin'
import { getAuth, can } from '@/lib/auth'
import { PROPOSAL_KINDS } from '@/lib/resources'

export const dynamic = 'force-dynamic'
export const maxDuration = 30

const pad = (n: number) => String(n).padStart(2, '0')
const monthEnd = (y: number, m: number) => `${y}-${pad(m)}-${pad(new Date(Date.UTC(y, m, 0)).getUTCDate())}`
const shift = (y: number, m: number, n: number) => { const d = new Date(Date.UTC(y, m - 1 + n, 1)); return [d.getUTCFullYear(), d.getUTCMonth() + 1] as const }
const ymKey = (y: number, m: number) => `${y}-${pad(m)}`
const ym7 = (d: unknown) => String(d ?? '').slice(0, 7)
const num = (v: unknown) => Number(v) || 0
async function all(q: () => any) { const out: any[] = []; for (let f = 0; ; f += 1000) { const { data, error } = await q().range(f, f + 999); if (error) throw error; out.push(...(data ?? [])); if (!data || data.length < 1000) break } return out }

/**
 * Báo cáo vận hành.
 *   ?thang=YYYY-MM            báo cáo một tháng
 *   ?nam=YYYY                 báo cáo cả năm (kèm bảng từng tháng)
 *   &nguoi=<id nhân viên>     báo cáo của một người (chỉ phần có người phụ trách)
 * Mỗi phần chỉ trả về khi người xem có quyền xem module tương ứng.
 */
export async function GET(req: NextRequest) {
  const auth = await getAuth().catch(() => null)
  if (!auth) return NextResponse.json({ success: false, error: 'Chưa đăng nhập' }, { status: 401 })
  const sp = req.nextUrl.searchParams
  const mm = /^(\d{4})-(0[1-9]|1[0-2])$/.exec(sp.get('thang') ?? '')
  const yy = mm ? null : /^(\d{4})$/.exec(sp.get('nam') ?? '')
  if (!mm && !yy) return NextResponse.json({ success: false, error: 'Kỳ báo cáo không hợp lệ' }, { status: 400 })
  const nguoi = (sp.get('nguoi') ?? '').trim()
  if (nguoi && !/^[A-Za-z0-9_-]{1,40}$/.test(nguoi)) return NextResponse.json({ success: false, error: 'Mã nhân viên không hợp lệ' }, { status: 400 })

  const y = Number(mm ? mm[1] : yy![1])
  const m = mm ? Number(mm[2]) : 12
  const from = mm ? `${mm[1]}-${mm[2]}-01` : `${y}-01-01`
  const to = monthEnd(y, m)
  const from7 = from.slice(0, 7), to7 = to.slice(0, 7)
  const person = nguoi || null
  const db = supabaseAdmin()
  const canDx = can(auth, 'DE_XUAT', 'view'), canBt = can(auth, 'BAO_TRI', 'view')

  const out: Record<string, any> = { thang: mm ? ymKey(y, m) : null, nam: mm ? null : y, nguoi: null, tu: from, den: to }
  // số liệu theo từng tháng (dùng cho bảng theo tháng của báo cáo năm)
  const mon: Record<string, Record<string, number>> = {}
  const bump = (name: string, k: string, v = 1) => { const b = (mon[name] ??= {}); b[k] = (b[k] ?? 0) + v }
  const sumOf = (name: string) => Object.values(mon[name] ?? {}).reduce((s, v) => s + v, 0)
  // lọc theo người phụ trách (công việc, công việc hằng ngày, bảo trì) hoặc người lập (đề xuất)
  const byCv = (q: any) => (person ? q.eq('id_nguoi_thuc_hien', person) : q)
  const byDx = (q: any) => (person ? q.eq('id_nguoi_de_xuat', person) : q)

  if (person) {
    const { data: nv } = await db.from('nhan_vien').select('id, ho_ten').eq('id', person).maybeSingle()
    if (!nv) return NextResponse.json({ success: false, error: 'Không tìm thấy nhân viên' }, { status: 404 })
    out.nguoi = { id: nv.id, ten: nv.ho_ten }
  }

  const jobs: Promise<void>[] = []

  // chi phí 12 tháng kết thúc ở kỳ đã chọn (năm: tháng 1 → 12)
  const [cy, cm] = shift(y, m, -11)
  const chartFrom = `${ymKey(cy, cm)}-01`
  const months = Array.from({ length: 12 }, (_, i) => ymKey(...shift(cy, cm, i)))
  const chart = months.map((k) => ({ thang: k, parts: {} as Record<string, number> }))
  if (!person) jobs.push((async () => {
    const put = (k: string, part: string, v: number) => { const c = chart.find((x) => x.thang === k); if (c && v) c.parts[part] = (c.parts[part] ?? 0) + v }
    if (canDx) {
      const dx = await all(() => db.from('v_de_xuat').select('id, loai_de_xuat, tong_tien, ngay_duyet').eq('trang_thai', 'Đã duyệt').gte('ngay_duyet', chartFrom).lte('ngay_duyet', to).order('id'))
      for (const r of dx) put(ym7(r.ngay_duyet), PROPOSAL_KINDS[r.loai_de_xuat] ?? r.loai_de_xuat, num(r.tong_tien))
    }
    if (canBt) {
      const bt = await all(() => db.from('nhat_ky_bao_tri').select('id, ngay_thuc_hien, chi_phi').gt('chi_phi', 0).gte('ngay_thuc_hien', chartFrom).lte('ngay_thuc_hien', to).order('id'))
      for (const r of bt) put(ym7(r.ngay_thuc_hien), 'Chi phí bảo trì', num(r.chi_phi))
    }
  })())
  out.chart = person ? [] : chart

  if (can(auth, 'CONG_VIEC', 'view')) jobs.push((async () => {
    const giao = await all(() => byCv(db.from('v_cong_viec').select('id, ngay_giao').gte('ngay_giao', from).lte('ngay_giao', to).order('id')))
    for (const r of giao) bump('cv_giao', ym7(r.ngay_giao))
    const xong = await all(() => byCv(db.from('cong_viec').select('id, ngay_hoan_thanh').gte('ngay_hoan_thanh', from).lte('ngay_hoan_thanh', to).order('id')))
    for (const r of xong) bump('cv_xong', ym7(r.ngay_hoan_thanh))
    // quá hạn là trạng thái tại thời điểm xem, không theo kỳ
    const late = await all(() => byCv(db.from('v_cong_viec').select('id, noi_dung, deadline').eq('canh_bao', 'QUÁ HẠN').order('deadline')))
    out.cong_viec = { giao: giao.length, xong: xong.length, qua_han: late.length, qua_han_ds: late.slice(0, 8).map((r) => ({ id: r.id, noi_dung: r.noi_dung, deadline: r.deadline })) }
  })())

  if (can(auth, 'CVHN', 'view')) jobs.push((async () => {
    const rows = await all(() => byCv(db.from('cong_viec_hang_ngay').select('id, ngay, trang_thai, id_nguoi_thuc_hien').gte('ngay', from).lte('ngay', to).order('id')))
    for (const r of rows) { bump('hn_tong', ym7(r.ngay)); if (r.trang_thai === 'Hoàn thành') bump('hn_xong', ym7(r.ngay)) }
    let theo_nguoi: { ten: string; so: number }[] = []
    if (!person) {
      const { data: nv } = await db.from('nhan_vien').select('id, ho_ten')
      const names = new Map((nv ?? []).map((x: any) => [x.id, x.ho_ten]))
      const by = new Map<string, number>(); for (const r of rows) { const n = names.get(r.id_nguoi_thuc_hien) ?? 'Chưa ghi người'; by.set(n, (by.get(n) ?? 0) + 1) }
      theo_nguoi = [...by].sort((a, b) => b[1] - a[1]).slice(0, 8).map(([ten, so]) => ({ ten, so }))
    }
    out.cvhn = { tong: rows.length, xong: rows.filter((r) => r.trang_thai === 'Hoàn thành').length, theo_nguoi }
  })())

  if (canBt) jobs.push((async () => {
    const rows = await all(() => byCv(db.from('v_nhat_ky_bao_tri').select('id, ngay_thuc_hien, id_hang_muc, chi_phi').gte('ngay_thuc_hien', from).lte('ngay_thuc_hien', to).order('id')))
    for (const r of rows) { bump('bt_lan', ym7(r.ngay_thuc_hien)); bump('bt_chi_phi', ym7(r.ngay_thuc_hien), num(r.chi_phi)) }
    const { data: hm } = await db.from('hang_muc_bao_tri').select('id, ten_hang_muc')
    const names = new Map((hm ?? []).map((x: any) => [x.id, x.ten_hang_muc]))
    const by = new Map<string, number>(); for (const r of rows) { const n = names.get(r.id_hang_muc) ?? r.id_hang_muc; by.set(n, (by.get(n) ?? 0) + 1) }
    let tre: number | null = null
    if (!person) { const { count } = await db.from('v_lich_bao_tri').select('*', { count: 'exact', head: true }).eq('canh_bao', 'TRỄ LỊCH'); tre = count ?? 0 }
    out.bao_tri = { lan: rows.length, chi_phi: rows.reduce((s, r) => s + num(r.chi_phi), 0), tre_lich: tre, theo_hang_muc: [...by].sort((a, b) => b[1] - a[1]).slice(0, 8).map(([ten, so]) => ({ ten, so })) }
  })())

  if (canDx) jobs.push((async () => {
    const rows = await all(() => byDx(db.from('v_de_xuat').select('id, loai_de_xuat, trang_thai, ngay_de_xuat').gte('ngay_de_xuat', from).lte('ngay_de_xuat', to).order('id')))
    const duyet = await all(() => byDx(db.from('v_de_xuat').select('id, loai_de_xuat, tong_tien, ngay_duyet').eq('trang_thai', 'Đã duyệt').gte('ngay_duyet', from).lte('ngay_duyet', to).order('id')))
    for (const r of rows) bump('dx_lap', ym7(r.ngay_de_xuat))
    const st: Record<string, number> = {}; for (const r of rows) st[r.trang_thai ?? '—'] = (st[r.trang_thai ?? '—'] ?? 0) + 1
    const loai: Record<string, number> = {}
    for (const r of duyet) {
      bump('dx_duyet', ym7(r.ngay_duyet)); bump('dx_duyet_tien', ym7(r.ngay_duyet), num(r.tong_tien))
      const k = PROPOSAL_KINDS[r.loai_de_xuat] ?? r.loai_de_xuat; loai[k] = (loai[k] ?? 0) + num(r.tong_tien)
    }
    out.de_xuat = { lap: rows.length, trang_thai: st, duyet_so: duyet.length, duyet_tien: duyet.reduce((s, r) => s + num(r.tong_tien), 0), theo_loai: loai }
  })())

  if (!person && can(auth, 'KHO', 'view')) jobs.push((async () => {
    const rows = await all(() => db.from('nhap_xuat_kho').select('id, ngay, loai_giao_dich, thanh_tien').gte('ngay', from).lte('ngay', to).order('id'))
    for (const r of rows) {
      if (r.loai_giao_dich === 'NHAP') { bump('kho_nhap', ym7(r.ngay)); bump('kho_nhap_tien', ym7(r.ngay), num(r.thanh_tien)) }
      else if (r.loai_giao_dich === 'XUAT') bump('kho_xuat', ym7(r.ngay))
    }
    const n = rows.filter((r) => r.loai_giao_dich === 'NHAP'), x = rows.filter((r) => r.loai_giao_dich === 'XUAT')
    out.kho = { nhap_phieu: n.length, nhap_tien: n.reduce((s, r) => s + num(r.thanh_tien), 0), xuat_phieu: x.length }
  })())

  if (!person && can(auth, 'TIEN_DIEN', 'view')) jobs.push((async () => {
    const rows = await all(() => db.from('tien_dien').select('id, ky, nhom_hoa_don, so_kwh, thanh_tien, vat, trang_thai').gte('ky', from7).lte('ky', to7).order('id'))
    const inv = new Map<string, { ky: string; sub: number; vat: number }>()
    const chot: Record<string, boolean> = {}
    for (const r of rows) {
      bump('td_kwh', r.ky, num(r.so_kwh))
      const key = `${r.ky}|${r.nhom_hoa_don ?? r.id}`
      const e = inv.get(key) ?? { ky: r.ky, sub: 0, vat: num(r.vat) }
      e.sub += num(r.thanh_tien); inv.set(key, e)
      chot[r.ky] = (chot[r.ky] ?? true) && r.trang_thai === 'Đã chốt'
    }
    inv.forEach((e) => { bump('td_tong', e.ky, e.sub + Math.round(e.sub * e.vat)); bump('td_hoa_don', e.ky) })
    const pays = await all(() => db.from('thanh_toan_dien').select('id, ky, so_tien').gte('ky', from7).lte('ky', to7).order('id'))
    for (const p of pays) bump('td_thu', p.ky, num(p.so_tien))
    const kys = Object.keys(chot)
    out.tien_dien = { kwh: sumOf('td_kwh'), tong: sumOf('td_tong'), da_thu: sumOf('td_thu'), hoa_don: sumOf('td_hoa_don'), da_chot: kys.length > 0 && kys.every((k) => chot[k]) }
  })())

  if (!person && can(auth, 'KHACH_RA_VAO', 'view')) jobs.push((async () => {
    const rows = await all(() => db.from('khach_ra_vao').select('id, ngay').gte('ngay', from).lte('ngay', to).order('id'))
    for (const r of rows) bump('khach', ym7(r.ngay))
    out.khach = { luot: rows.length }
  })())

  const errors: string[] = []
  await Promise.all(jobs.map((j) => j.catch((e) => { errors.push(String(e?.message ?? e)) })))
  // bảng theo tháng của báo cáo năm
  if (!mm) out.bang_thang = Array.from({ length: m }, (_, i) => ymKey(y, i + 1)).map((k) => ({
    thang: k,
    cv_giao: mon.cv_giao?.[k] ?? 0, cv_xong: mon.cv_xong?.[k] ?? 0,
    hn_tong: mon.hn_tong?.[k] ?? 0, hn_xong: mon.hn_xong?.[k] ?? 0,
    bt_lan: mon.bt_lan?.[k] ?? 0, bt_chi_phi: mon.bt_chi_phi?.[k] ?? 0,
    dx_lap: mon.dx_lap?.[k] ?? 0, dx_duyet: mon.dx_duyet?.[k] ?? 0, dx_duyet_tien: mon.dx_duyet_tien?.[k] ?? 0,
    kho_nhap: mon.kho_nhap?.[k] ?? 0, kho_nhap_tien: mon.kho_nhap_tien?.[k] ?? 0, kho_xuat: mon.kho_xuat?.[k] ?? 0,
    td_kwh: mon.td_kwh?.[k] ?? 0, td_tong: mon.td_tong?.[k] ?? 0, td_thu: mon.td_thu?.[k] ?? 0,
    khach: mon.khach?.[k] ?? 0,
  }))

  return NextResponse.json({ success: true, data: out, errors })
}
