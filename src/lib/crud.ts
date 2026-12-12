import 'server-only'
import { dataDb } from '@/lib/dataDb'
import type { AuthContext } from '@/lib/auth'
import { NV_NGHI, RESOURCES, noiDungMacDinh, type Resource } from '@/lib/resources'
import { ngayVN } from '@/lib/format'
import { KE_HOACH_TU_NGUNG, boTuNgung } from '@/lib/lamMoiKeHoach'

// ---------- Vietnam time helpers ----------
const vnParts = () => {
  const p = new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Asia/Ho_Chi_Minh', year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', hour12: false,
  }).formatToParts(new Date())
  const g = (t: string) => p.find((x) => x.type === t)?.value ?? ''
  return { y: g('year'), m: g('month'), d: g('day'), hh: g('hour') === '24' ? '00' : g('hour'), mm: g('minute') }
}
export const todayVN = () => { const p = vnParts(); return `${p.y}-${p.m}-${p.d}` }
export const timeVN = () => { const p = vnParts(); return `${p.hh}:${p.mm}` }
export const dayMonthVN = () => { const p = vnParts(); return `${p.d}/${p.m}` }

const DATE = /^\d{4}-\d{2}-\d{2}$/
const MONTH = /^\d{4}-(0[1-9]|1[0-2])$/

/** Keep only declared, writable columns and normalise form values. */
export function sanitize(res: Resource, body: any, creating: boolean) {
  const out: Record<string, any> = {}
  const errors: string[] = []
  for (const f of res.fields) {
    if (f.createOnly || f.ro || f.inForm === false) continue
    if (!(f.name in (body ?? {}))) {
      if (creating && f.required && f.default === undefined) errors.push(`${f.label} là bắt buộc`)
      continue
    }
    let v = body[f.name]
    if (f.type === 'bool') { out[f.name] = v === true || v === 'true' || v === 'on' || v === 1 || v === '1'; continue }
    if (typeof v === 'string') v = v.normalize('NFC').trim() // one spelling for Vietnamese text typed on different keyboards
    if (v === '' || v === undefined) v = null
    if (v === null) { if (f.required) errors.push(`${f.label} là bắt buộc`); else out[f.name] = null; continue }
    if (f.type === 'number' || f.type === 'money') {
      v = Number(v)
      if (!Number.isFinite(v)) { errors.push(`${f.label} phải là số`); continue }
    } else if (f.type === 'date') {
      if (!DATE.test(String(v))) { errors.push(`${f.label} không đúng định dạng ngày`); continue }
    } else if (f.type === 'month') {
      if (!MONTH.test(String(v))) { errors.push(`${f.label} phải có dạng YYYY-MM`); continue }
    } else if (f.name === 'sdt' || f.name === 'dien_thoai') {
      v = String(v).replace(/\s+/g, ' ')
      if (!/^\+?[0-9 .()\-]{6,20}$/.test(v)) { errors.push(`${f.label} không hợp lệ`); continue } // a leading + (+84…) is fine for phones
    } else {
      v = String(v).slice(0, f.type === 'textarea' ? 20000 : 500)
      // block spreadsheet formula injection when data is exported back to Sheets/Excel
      if (/^[=+@]/.test(v)) { errors.push(`${f.label} không được bắt đầu bằng = + @`); continue }
    }
    out[f.name] = v
  }
  // contractor link: "Nhà thầu chính" (when sent) is the main one and leads "Đơn vị thực hiện";
  // otherwise the first contractor code picked in "Đơn vị thực hiện" is the main one
  if ('don_vi_thuc_hien' in out && res.fields.some((f) => f.name === 'don_vi_thuc_hien' && f.multiRef === 'nha_thau') && res.fields.some((f) => f.name === 'id_nha_thau')) {
    const NT = /^NT\d{3,}$/
    const picked = String(out.don_vi_thuc_hien ?? '').split(',').map((t) => t.trim()).filter(Boolean)
    const sent = 'id_nha_thau' in out && NT.test(String(out.id_nha_thau ?? '')) ? String(out.id_nha_thau) : null
    const main = sent ?? picked.find((t) => NT.test(t)) ?? null
    out.id_nha_thau = main
    if (main && picked[0] !== main) out.don_vi_thuc_hien = [main, ...picked.filter((t) => t !== main)].join(', ')
  }
  if (creating) for (const f of res.fields) {
    if (out[f.name] === undefined && f.default !== undefined && !f.ro && !f.createOnly) out[f.name] = f.default
  }
  return { data: out, errors }
}

export async function audit(auth: AuthContext, table: string, recordId: string | null, action: string, changes: unknown) {
  await dataDb().from('audit_logs').insert({
    user_id: auth.userId, user_email: auth.email, table_name: table, record_id: recordId, action, changes,
  })
}

const isDone = (s: unknown) => /hoàn thành/i.test(String(s ?? '')) && !/chưa/i.test(String(s ?? ''))

/** Per-module business rules. May fill derived fields in `data`. Returns an error to reject. */
export async function validate(
  res: Resource, data: Record<string, any>, existing: any | null, auth: AuthContext
): Promise<string | null> {
  const admin = dataDb()
  const merged = { ...existing, ...data }
  const nghi = await nhanVienNghiTrong(res, data, existing)
  if (nghi) return nghi

  switch (res.key) {
    case 'cong_viec':
    case 'cong_viec_hang_ngay':
      if (isDone(data.trang_thai) && !merged.ngay_hoan_thanh) data.ngay_hoan_thanh = todayVN()
      if (res.key === 'cong_viec' && merged.ngay_giao && merged.deadline && merged.deadline < merged.ngay_giao)
        return 'Hạn hoàn thành không được trước ngày giao'
      if (!existing && res.key === 'cong_viec' && !data.ngay_giao) data.ngay_giao = todayVN()
      break

    case 'toa_nha':
      if ('ky_hieu' in data) {
        // ký hiệu là phần đầu mã tầng (NVL-T19): 2–5 chữ in hoa không dấu
        data.ky_hieu = String(data.ky_hieu ?? '').trim().toUpperCase() || null
        if (data.ky_hieu && !/^[A-Z]{2,5}$/.test(data.ky_hieu)) return 'Ký hiệu tòa nhà gồm 2–5 chữ cái không dấu, ví dụ NVL'
      }
      break

    case 'khu_vuc':
      if ('ma_khu_vuc' in data) {
        data.ma_khu_vuc = String(data.ma_khu_vuc ?? '').trim().toUpperCase().replace(/\s+/g, '-')
        if (!/^[A-Z]{2,5}-[A-Z0-9]+(-[A-Z0-9]+)*$/.test(data.ma_khu_vuc)) return 'Mã vị trí dạng <ký hiệu tòa>-<tầng>-<khu>, chữ không dấu, ví dụ NVL-T12-VP'
        const { data: toa } = await admin.from('toa_nha').select('ky_hieu').eq('id', merged.id_toa_nha).maybeSingle()
        if (toa?.ky_hieu && !data.ma_khu_vuc.startsWith(`${toa.ky_hieu}-`)) return `Mã vị trí của tòa này phải bắt đầu bằng ${toa.ky_hieu}-`
      }
      break

    case 'khach_ra_vao':
      if (!existing) {
        data.ngay ??= todayVN()
        if (data.trang_thai !== 'Hẹn trước') data.gio_vao ??= timeVN()
        data.nguoi_dang_ky = auth.name
      }
      break

    case 'nhat_ky_bao_tri': {
      // every area + item pair has exactly one schedule; logs link to it (as in V191)
      // nội dung bắt buộc: trống thì điền "<tên hạng mục> định kỳ"
      if (!String(merged.noi_dung_thuc_hien ?? '').trim() && merged.id_hang_muc) {
        const { data: hm } = await admin.from('hang_muc_bao_tri').select('ten_hang_muc').eq('id', merged.id_hang_muc).maybeSingle()
        data.noi_dung_thuc_hien = noiDungMacDinh(hm?.ten_hang_muc) || null
      }
      if (merged.ngay_thuc_hien) {
        // một vị trí + hạng mục chỉ ghi một lần mỗi ngày (chặn bấm lưu hai lần, nhập trùng)
        let q = admin.from('nhat_ky_bao_tri').select('id').eq('id_khu_vuc', merged.id_khu_vuc)
          .eq('id_hang_muc', merged.id_hang_muc).eq('ngay_thuc_hien', merged.ngay_thuc_hien)
        if (existing?.id) q = q.neq('id', existing.id)
        const { data: trung } = await q.limit(1)
        if (trung?.length) return `Đã có nhật ký ${trung[0].id} cho vị trí và hạng mục này ngày ${ngayVN(merged.ngay_thuc_hien)}. Hãy sửa nhật ký đó thay vì thêm mới.`
      }
      const { data: lich } = await admin.from('lich_bao_tri').select('id, trang_thai, ghi_chu')
        .eq('id_khu_vuc', merged.id_khu_vuc).eq('id_hang_muc', merged.id_hang_muc).maybeSingle()
      if (lich) {
        data.id_lich = lich.id
        // kế hoạch do hệ thống tạm ngưng vì chưa có lần nào: nay đã có nhật ký thì bật lại
        if (lich.trang_thai === 'Tạm ngưng' && KE_HOACH_TU_NGUNG.test(lich.ghi_chu ?? '')) {
          await admin.from('lich_bao_tri').update({ trang_thai: 'Hoạt động', ghi_chu: boTuNgung(lich.ghi_chu) }).eq('id', lich.id)
          await audit(auth, 'lich_bao_tri', lich.id, 'update', { trang_thai: 'Hoạt động', ly_do: 'có nhật ký bảo trì mới' })
        }
      } else {
        const { data: created, error } = await admin.from('lich_bao_tri')
          .insert({ id_khu_vuc: merged.id_khu_vuc, id_hang_muc: merged.id_hang_muc }).select('id').single()
        if (error) return 'Không tạo được lịch bảo trì cho khu vực + hạng mục này'
        data.id_lich = created.id
      }
      if (merged.ngay_thuc_hien > todayVN()) return 'Ngày thực hiện không được ở tương lai'
      break
    }

    case 'de_xuat_chi_tiet': {
      const { data: dx } = await admin.from('de_xuat').select('trang_thai, loai_de_xuat').eq('id', merged.id_de_xuat).maybeSingle()
      if (!dx) return 'Đề xuất không tồn tại'
      if (dx.trang_thai === 'Đã duyệt') return 'Đề xuất đã duyệt, không thể thay đổi chi tiết'
      if (!merged.id_vat_tu && !merged.id_thiet_bi && !merged.ten) return 'Chọn vật tư / thiết bị hoặc nhập tên'
      if (dx.loai_de_xuat === 'MUA_VAT_TU' && !merged.id_vat_tu) return 'Đề xuất mua vật tư phải chọn vật tư trong danh mục'
      break
    }

    case 'thiet_bi':
      if (data.serial) {
        let q = admin.from('thiet_bi').select('id').eq('serial', data.serial)
        if (existing) q = q.neq('id', existing.id)
        const { data: dup } = await q.limit(1)
        if (dup?.length) return `Serial đã tồn tại ở thiết bị ${dup[0].id}`
      }
      break

    case 'tien_dien':
      if (merged.chi_so_cu != null && merged.chi_so_moi != null && Number(merged.chi_so_moi) < Number(merged.chi_so_cu))
        return 'Chỉ số mới không được nhỏ hơn chỉ số cũ'
      data.nguoi_cap_nhat = auth.name
      break

    case 'vai_tro':
      if (!auth.superAdmin && ('sieu_quan_tri' in data) && data.sieu_quan_tri !== !!existing?.sieu_quan_tri)
        return 'Chỉ Super Admin được cấp quyền toàn hệ thống'
      if (!auth.superAdmin && existing?.sieu_quan_tri) return 'Chỉ Super Admin được sửa vai trò này'
      break

    case 'users':
      if (data.id_vai_tro && data.id_vai_tro !== existing?.id_vai_tro && !auth.superAdmin) {
        const { data: r } = await admin.from('vai_tro').select('sieu_quan_tri').eq('id', data.id_vai_tro).maybeSingle()
        if (r?.sieu_quan_tri) return 'Chỉ Super Admin được gán vai trò Super Admin'
      }
      break

    case 'phan_quyen':
      if (!auth.superAdmin && merged.id_vai_tro === auth.roleId) return 'Không thể tự sửa quyền của vai trò mình đang dùng'
      break
  }
  return null
}

/** Mã nhân viên trong một giá trị ô chọn một hoặc nhiều người. */
const maNhanVien = (v: unknown) => String(v ?? '').split(/\s*,\s*/).map((x) => x.trim()).filter(Boolean)

/** Báo lỗi nếu dữ liệu mới gán một nhân viên đã nghỉ việc. Chỉ xét giá trị thay đổi, nên sửa bản ghi cũ vẫn lưu được. */
export async function nhanVienNghiTrong(res: Resource, data: Record<string, any>, existing: any | null): Promise<string | null> {
  const ids = new Set<string>()
  for (const f of res.fields) {
    if (!(f.name in data) || (f.ref !== 'nhan_vien' && f.multiRef !== 'nhan_vien')) continue
    const old = new Set(maNhanVien(existing?.[f.name]))
    for (const id of maNhanVien(data[f.name])) if (!old.has(id)) ids.add(id)
  }
  return kiemTraNhanVienNghi([...ids])
}

export async function kiemTraNhanVienNghi(ids: string[]): Promise<string | null> {
  if (!ids.length) return null
  const { data } = await dataDb().from('nhan_vien').select('ho_ten').in('id', ids).eq('trang_thai', NV_NGHI)
  return data?.length ? `Nhân viên ${data.map((r: any) => r.ho_ten).join(', ')} đã nghỉ việc, không gán được` : null
}

/** Nhân viên đã xuất hiện trong bản ghi nào đó thì không xóa (tên trên dữ liệu cũ sẽ mất); dùng "Cho nghỉ việc". */
async function nhanVienDaCoDuLieu(id: string): Promise<boolean> {
  const db = dataDb()
  const checks: PromiseLike<{ count: number | null }>[] = [db.from('users').select('id', { count: 'exact', head: true }).eq('id_nhan_vien', id)]
  for (const r of RESOURCES) for (const f of r.fields) {
    if (f.ro || r.key === 'nhan_vien') continue
    if (f.ref === 'nhan_vien') checks.push(db.from(r.table).select('id', { count: 'exact', head: true }).eq(f.name, id))
    else if (f.multiRef === 'nhan_vien') checks.push(db.from(r.table).select('id', { count: 'exact', head: true }).ilike(f.name, `%${id}%`))
  }
  return (await Promise.all(checks)).some((c) => (c.count ?? 0) > 0)
}

/** Rules that must also run before deleting. */
export async function validateDelete(res: Resource, existing: any): Promise<string | null> {
  if (res.key === 'toa_nha') {
    const db = dataDb()
    const [t, v] = await Promise.all([
      db.from('tang').select('id', { count: 'exact', head: true }).eq('id_toa_nha', existing.id),
      db.from('khu_vuc').select('id', { count: 'exact', head: true }).eq('id_toa_nha', existing.id),
    ])
    if ((t.count ?? 0) + (v.count ?? 0) > 0) return `Tòa nhà còn ${t.count ?? 0} tầng và ${v.count ?? 0} vị trí, không xóa được. Chuyển hoặc xóa chúng trước.`
  }
  if (res.key === 'nhan_vien' && await nhanVienDaCoDuLieu(existing.id)) return 'Nhân viên đã có dữ liệu (công việc, thiết bị, tài khoản…), không xóa được. Dùng "Cho nghỉ việc" để ẩn.'
  if (res.key === 'de_xuat_chi_tiet') {
    const { data: dx } = await dataDb().from('de_xuat').select('trang_thai').eq('id', existing.id_de_xuat).maybeSingle()
    if (dx?.trang_thai === 'Đã duyệt') return 'Đề xuất đã duyệt, không thể xóa dòng'
  }
  return res.locked?.(existing) ?? null
}
