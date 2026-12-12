import { createBackup } from '@/lib/backup'
import 'server-only'
import { ngayVN } from '@/lib/format'
import { dataDb } from '@/lib/dataDb'
import type { AuthContext } from '@/lib/auth'
import { LAM_MOI_CHAY, NV_NGHI, noiDungMacDinh, type Resource } from '@/lib/resources'
import { tomTatLamMoi } from '@/lib/lamMoiKeHoach'
import { runAlerts, summarize } from '@/lib/alerts'
import { audit, dayMonthVN, kiemTraNhanVienNghi, timeVN, todayVN } from '@/lib/crud'
import { notifyKho, notifyStatusChange, notifySuaDeXuat } from '@/lib/telegramNotify'
import { loiDeXuatSua } from '@/lib/deXuatSua'

export class ActionError extends Error { constructor(msg: string, public status = 400) { super(msg) } }
const bad = (m: string, s = 400): never => { throw new ActionError(m, s) }
const one = (s: unknown) => String(s ?? '').replace(/\s+/g, ' ').trim()

type Handler = (ctx: { res: Resource; auth: AuthContext; id: string; row: any; input: Record<string, any> }) => Promise<any>

async function loadRow(res: Resource, id: string) {
  const { data } = await dataDb().from(res.table).select('*').eq('id', id).maybeSingle()
  if (!data) bad('Không tìm thấy', 404)
  return data
}

// ── Công việc: append "- dd/mm [Giai đoạn]: nội dung" (same format as the V191 sheet) ──
const ghiTienDo: Handler = async ({ res, auth, id, row, input }) => {
  const stage = one(input.giai_doan)
  const photoIds: string[] = (Array.isArray(input.anh) ? input.anh : []).map((x: unknown) => String(x)).filter((x: string) => /^[A-Za-z0-9_-]{10,100}$/.test(x)).slice(0, 12)
  const text = one(input.noi_dung) || (photoIds.length ? `Cập nhật ${photoIds.length} hình ảnh` : '')
  if (!stage && !text) bad('Nhập nội dung, chọn giai đoạn hoặc thêm ảnh')
  const day = dayMonthVN()
  const line = `- ${day}${stage ? ` [${stage}]` : ''}${text ? `: ${text}` : ''}`
  const prev = row.giai_doan_hien_tai || ''
  const stageLine = stage && stage !== prev ? `- ${day} [${stage}] ← ${prev || '(chưa có)'}${text ? `: ${text}` : ''}` : null
  const db = dataDb()
  const { error } = await db.rpc('ghi_tien_do', {
    p_bang: res.table, p_id: id, p_dong: line, p_giai_doan: stageLine ? stage : null, p_dong_giai_doan: stageLine,
  })
  if (error) throw error
  const patch: Record<string, any> = {}
  if (stage === 'Hoàn thành') { patch.trang_thai = 'Hoàn thành'; if (!row.ngay_hoan_thanh) patch.ngay_hoan_thanh = todayVN() }
  else if (stage && (!row.trang_thai || row.trang_thai === 'Chưa thực hiện')) patch.trang_thai = 'Đang thực hiện'
  if (Object.keys(patch).length) await db.from(res.table).update(patch).eq('id', id)
  if ((res.key === 'cong_viec' || res.key === 'cong_viec_hang_ngay') && patch.trang_thai)
    await notifyStatusChange({ id, noi_dung: row.noi_dung, before: row.trang_thai, after: patch.trang_thai, by: auth.name, deadline: row.deadline, label: res.key === 'cong_viec_hang_ngay' ? 'Việc hằng ngày' : undefined })
  if (photoIds.length) {
    const { error: pe } = await db.from('hinh_anh_tien_do').insert(photoIds.map((fid) => ({
      nguon: 'WEB', id_cong_viec: id, ngay: todayVN(), gio: timeVN(), giai_doan: stage || row.giai_doan_hien_tai || null,
      dong_tien_do: line, file_id: fid, thumb_id: fid, nguoi_tai: auth.name,
    })))
    if (pe) throw pe
  }
  await audit(auth, res.table, id, 'progress', { line, photos: photoIds.length, ...patch })
  return { line }
}

const checkout: Handler = async ({ auth, id, row }) => {
  if (row.trang_thai !== 'Đang trong tòa nhà') bad('Khách không ở trạng thái đang trong tòa nhà')
  const patch = { gio_ra: timeVN(), trang_thai: 'Đã ra', nguoi_checkout: auth.name }
  const { data } = await dataDb().from('khach_ra_vao').update(patch).eq('id', id).eq('trang_thai', 'Đang trong tòa nhà').select('id')
  if (!data?.length) bad('Lượt khách vừa được cập nhật bởi người khác', 409)
  await audit(auth, 'khach_ra_vao', id, 'checkout', patch)
}

const checkIn: Handler = async ({ auth, id, row }) => {
  if (row.trang_thai !== 'Hẹn trước') bad('Chỉ khách hẹn trước mới check-in được')
  const patch = { ngay: todayVN(), gio_vao: timeVN(), trang_thai: 'Đang trong tòa nhà', nguoi_dang_ky: auth.name }
  const { data } = await dataDb().from('khach_ra_vao').update(patch).eq('id', id).eq('trang_thai', 'Hẹn trước').select('id')
  if (!data?.length) bad('Lượt khách vừa được cập nhật bởi người khác', 409)
  await audit(auth, 'khach_ra_vao', id, 'check_in', patch)
}

const huyLuot: Handler = async ({ auth, id, row }) => {
  if (!['Đang trong tòa nhà', 'Hẹn trước'].includes(row.trang_thai)) bad('Lượt khách này không hủy được')
  const { data } = await dataDb().from('khach_ra_vao').update({ trang_thai: 'Hủy' }).eq('id', id).eq('trang_thai', row.trang_thai).select('id')
  if (!data?.length) bad('Lượt khách vừa được cập nhật bởi người khác', 409)
  await audit(auth, 'khach_ra_vao', id, 'cancel', { from: row.trang_thai })
}

// ── Đề xuất ──
const LEVEL2 = 'Chờ duyệt cấp 2'
/** Proposals above this amount (đ) need a second approval by a Super Admin; 0 = one level only. */
async function level2Threshold() {
  const { data } = await dataDb().from('cau_hinh_he_thong').select('gia_tri').eq('khoa', 'nguong_duyet_2_cap').maybeSingle()
  const n = Number(data?.gia_tri ?? 0); return Number.isFinite(n) && n > 0 ? n : 0
}

const duyet: Handler = async ({ auth, id, row }) => {
  const db = dataDb()
  const { data: lines } = await db.from('de_xuat_chi_tiet').select('*').eq('id_de_xuat', id)
  if (!lines?.length) bad('Đề xuất chưa có dòng chi tiết nào')
  // two-level approval: above the threshold a non-Super-Admin approval only moves it to level 2
  if (!auth.superAdmin) {
    if (row.trang_thai === LEVEL2) bad('Đề xuất này đã qua duyệt cấp 1, cần Super Admin duyệt cấp 2', 403)
    const limit = await level2Threshold()
    const total = lines!.reduce((s, l: any) => s + (Number(l.so_luong) || 0) * (Number(l.don_gia) || 0), 0)
    if (limit && total > limit) {
      const { data: moved } = await db.from('de_xuat').update({ trang_thai: LEVEL2, extra: { ...(row.extra ?? {}), DUYET_CAP_1: { nguoi: auth.name, ngay: todayVN() } } })
        .eq('id', id).eq('trang_thai', row.trang_thai ?? 'Chờ duyệt').select('id')
      if (!moved?.length) bad('Đề xuất vừa được người khác xử lý, tải lại trang', 409)
      await audit(auth, 'de_xuat', id, 'approve_level1', { total, limit })
      await notifyStatusChange({ id, noi_dung: row.noi_dung, before: row.trang_thai, after: LEVEL2, by: auth.name, label: 'Đề xuất' })
      return { message: `Đã duyệt cấp 1. Tổng ${new Intl.NumberFormat('vi-VN').format(total)} đ vượt ngưỡng ${new Intl.NumberFormat('vi-VN').format(limit)} đ nên chờ Super Admin duyệt cấp 2.` }
    }
  }
  // conditional update = only one approver wins; no double stock entry
  const { data: done } = await db.from('de_xuat')
    .update({ trang_thai: 'Đã duyệt', nguoi_duyet: auth.name, ngay_duyet: todayVN() })
    .eq('id', id).neq('trang_thai', 'Đã duyệt').select('id')
  if (!done?.length) bad('Đề xuất đã được duyệt trước đó', 409)
  let stocked = 0
  const created: string[] = []
  if (row.loai_de_xuat === 'MUA_VAT_TU') {
    try {
      // a line already in stock under this proposal (e.g. entered before an approval was reset) is never entered twice
      // tính theo số ròng (nhập − xuất): sau khi hủy duyệt, phiếu nhập cũ đã được xuất điều chỉnh nên duyệt lại phải nhập lại
      const { data: had } = await db.from('nhap_xuat_kho').select('id_vat_tu, loai_giao_dich, so_luong').eq('id_chung_tu', id)
      const net = new Map<string, number>()
      for (const r of (had ?? []) as any[]) net.set(r.id_vat_tu, (net.get(r.id_vat_tu) ?? 0) + (r.loai_giao_dich === 'NHAP' ? 1 : -1) * Number(r.so_luong))
      for (const l of lines!) {
        if (!l.id_vat_tu || (net.get(l.id_vat_tu) ?? 0) > 0) continue
        const { data: newId, error } = await db.rpc('kho_giao_dich', {
          p_vat_tu: l.id_vat_tu, p_loai: 'NHAP', p_so_luong: l.so_luong, p_ngay: todayVN(),
          p_noi_dung: `Nhập theo đề xuất ${id}`, p_nguon: 'DE_XUAT', p_chung_tu: id, p_nguoi_tao: auth.name,
          p_don_gia: Number(l.don_gia) || 0, p_ghi_chu: null,
        })
        if (error) throw error
        created.push(String(newId)); stocked++
      }
    } catch (e) {
      // never leave a half-approved proposal: undo only the stock entries made here, then the approval
      if (created.length) await db.from('nhap_xuat_kho').delete().in('id', created)
      await db.from('de_xuat').update({ trang_thai: row.trang_thai ?? 'Chờ duyệt', nguoi_duyet: null, ngay_duyet: null }).eq('id', id)
      throw e
    }
  }
  await audit(auth, 'de_xuat', id, 'approve', { stocked })
  await notifyStatusChange({ id, noi_dung: row.noi_dung, before: row.trang_thai, after: 'Đã duyệt', by: auth.name, label: 'Đề xuất' })
  return { stocked }
}

const huyDuyet: Handler = async ({ auth, id, row, input }) => {
  const reason = one(input.ly_do)
  if (!reason) bad('Nhập lý do hủy duyệt')
  if (row.trang_thai !== 'Đã duyệt') bad('Chỉ hủy duyệt được đề xuất đã duyệt', 409)
  const db = dataDb()
  const { data, error } = await db.rpc('huy_duyet_de_xuat', { p_id: id, p_nguoi: auth.name, p_ly_do: reason })
  if (error) {
    const ids = [...error.message.matchAll(/DA_XUAT:([^:\s]+)/g)].map((m) => m[1])
    const { data: vt } = ids.length ? await db.from('vat_tu').select('id, ten_vat_tu').in('id', ids) : { data: [] as any[] }
    const msg = loiDeXuatSua(error.message, (v) => (vt ?? []).find((x: any) => x.id === v)?.ten_vat_tu)
    if (!msg) throw error
    bad(msg, 409)
  }
  const so_phieu = Number((data as any)?.so_phieu ?? 0)
  await audit(auth, 'de_xuat', id, 'cancel_approval', { ly_do: reason, so_phieu })
  await notifySuaDeXuat('huy', id, auth.name, reason, so_phieu ? `Xuất điều chỉnh ${so_phieu} vật tư` : 'Kho không thay đổi')
  return { message: so_phieu ? `Đã hủy duyệt và xuất điều chỉnh ${so_phieu} vật tư. Đề xuất về "Chờ duyệt".` : 'Đã hủy duyệt. Đề xuất về "Chờ duyệt".' }
}

const tuChoi: Handler = async ({ auth, id, row, input }) => {
  const reason = one(input.ly_do)
  if (!reason) bad('Nhập lý do từ chối')
  if (row.trang_thai === 'Đã duyệt') bad('Đề xuất đã duyệt', 409)
  if (row.trang_thai === LEVEL2 && !auth.superAdmin) bad('Đề xuất đang chờ duyệt cấp 2, chỉ Super Admin được từ chối', 403)
  const ghi_chu = [row.ghi_chu, `Từ chối ${dayMonthVN()} bởi ${auth.name}: ${reason}`].filter(Boolean).join('\n')
  await dataDb().from('de_xuat').update({ trang_thai: 'Từ chối', nguoi_duyet: auth.name, ngay_duyet: todayVN(), ghi_chu }).eq('id', id)
  await audit(auth, 'de_xuat', id, 'reject', { reason })
  await notifyStatusChange({ id, noi_dung: row.noi_dung, before: row.trang_thai, after: 'Từ chối', by: auth.name, label: 'Đề xuất' })
}

// ── Kho ──
const nhapXuat = (fixed?: 'NHAP' | 'XUAT'): Handler => async ({ auth, id: rowId, input }) => {
  const id = fixed ? String(input.id_vat_tu ?? '') : rowId
  const loai = fixed ?? String(input.loai_giao_dich ?? '')
  const qty = Number(input.so_luong)
  if (fixed && !id) bad('Chọn vật tư trong danh mục')
  if (!['NHAP', 'XUAT'].includes(loai)) bad('Chọn Nhập hoặc Xuất')
  if (!(qty > 0)) bad('Số lượng phải lớn hơn 0')
  if (input.ngay && !/^\d{4}-\d{2}-\d{2}$/.test(input.ngay)) bad('Ngày không hợp lệ')
  const price = loai === 'NHAP' && input.don_gia !== undefined && input.don_gia !== '' ? Number(input.don_gia) : 0
  if (!(price >= 0)) bad('Đơn giá không hợp lệ')
  if (loai === 'XUAT') { // issue only what is in stock
    const { data: st } = await dataDb().from('v_vat_tu').select('ton_hien_tai, ten_vat_tu').eq('id', id).maybeSingle()
    if (!st) bad('Vật tư không tồn tại', 404)
    if (!(Number(st!.ton_hien_tai) > 0)) bad(`${st!.ten_vat_tu} đã hết hàng, không thể xuất`, 409)
    if (qty > Number(st!.ton_hien_tai)) bad(`Tồn kho không đủ để xuất (còn ${st!.ton_hien_tai})`, 409)
  }
  const { data, error } = await dataDb().rpc('kho_giao_dich', {
    p_vat_tu: id, p_loai: loai, p_so_luong: qty, p_ngay: input.ngay || todayVN(),
    p_noi_dung: one(input.noi_dung) || null, p_nguon: 'THU_CONG', p_chung_tu: null, p_nguoi_tao: auth.name,
    p_don_gia: price, p_ghi_chu: one(input.ghi_chu) || null,
  })
  if (error) throw error
  await audit(auth, 'nhap_xuat_kho', data as string, 'create', { id_vat_tu: id, loai, qty, don_gia: price })
  await notifyKho(loai as 'NHAP' | 'XUAT', id, qty, auth.name, one(input.ghi_chu) || one(input.noi_dung) || null)
}

// V191 "Điều chỉnh kho": giảm / tăng / kiểm kê with a mandatory reason, written as a normal stock movement
const dieuChinh: Handler = async ({ auth, id, input }) => {
  const kind = String(input.loai ?? 'Giảm kho')
  const qty = Number(input.so_luong)
  const reason = one(input.ly_do)
  if (!reason) bad('Nhập lý do điều chỉnh')
  if (!(qty >= 0) || (kind !== 'Kiểm kê' && !(qty > 0))) bad('Số lượng phải lớn hơn 0')
  if (input.ngay && !/^\d{4}-\d{2}-\d{2}$/.test(input.ngay)) bad('Ngày không hợp lệ')
  const { data: st } = await dataDb().from('v_vat_tu').select('ton_hien_tai').eq('id', id).maybeSingle()
  if (!st) bad('Vật tư không tồn tại', 404)
  const ton = Number(st!.ton_hien_tai) || 0
  let loai: 'NHAP' | 'XUAT', amount = qty
  if (kind === 'Tăng kho') loai = 'NHAP'
  else if (kind === 'Giảm kho') { loai = 'XUAT'; if (qty > ton) bad(`Tồn kho không đủ để giảm (còn ${ton})`, 409) }
  else if (kind === 'Kiểm kê') {
    if (qty === ton) bad('Số kiểm kê bằng tồn hiện tại, không cần điều chỉnh')
    loai = qty > ton ? 'NHAP' : 'XUAT'; amount = Math.abs(qty - ton)
  } else bad('Chọn loại điều chỉnh')
  const { data, error } = await dataDb().rpc('kho_giao_dich', {
    p_vat_tu: id, p_loai: loai!, p_so_luong: amount, p_ngay: input.ngay || todayVN(),
    p_noi_dung: `${kind === 'Kiểm kê' ? `Kiểm kê (tồn ${ton} → ${qty})` : kind}: ${reason}`, p_nguon: 'DIEU_CHINH', p_chung_tu: null, p_nguoi_tao: auth.name,
    p_don_gia: 0, p_ghi_chu: reason,
  })
  if (error) throw error
  await audit(auth, 'nhap_xuat_kho', data as string, 'create', { id_vat_tu: id, kind, from: ton, amount })
}

// ── Email cảnh báo: xem trước / gửi ngay ──
const chayCanhBao: Handler = async ({ input }) => {
  const send = String(input.che_do ?? '').startsWith('Gửi')
  const r = await runAlerts({ send })
  return { message: summarize(r, send) }
}

// ── Thiết bị ──
async function names(khuVucId?: string | null, nhanVienId?: string | null) {
  const db = dataDb()
  const kv = khuVucId ? (await db.from('khu_vuc').select('tang, ten_khu_vuc').eq('id', khuVucId).maybeSingle()).data : null
  const nv = nhanVienId ? (await db.from('nhan_vien').select('ho_ten').eq('id', nhanVienId).maybeSingle()).data : null
  if (khuVucId && !kv) bad('Khu vực không tồn tại')
  if (nhanVienId && !nv) bad('Nhân viên không tồn tại')
  return { kv: kv ? [kv.tang, kv.ten_khu_vuc].filter(Boolean).join(' · ') : '', nv: nv?.ho_ten ?? '' }
}

const chuyen: Handler = async ({ auth, id, row, input }) => {
  const toKv = input.id_khu_vuc || null, toNv = input.id_nguoi_su_dung || null
  if (!toKv && !toNv) bad('Chọn khu vực hoặc người dùng mới')
  if (row.trang_thai === 'Đã thanh lý') bad('Thiết bị đã thanh lý')
  const from = await names(row.id_khu_vuc, row.id_nguoi_su_dung)
  const to = await names(toKv ?? row.id_khu_vuc, toNv ?? row.id_nguoi_su_dung)
  const db = dataDb()
  await db.from('lich_su_chuyen_thiet_bi').insert({
    id_thiet_bi: id, ten_thiet_bi: row.ten_thiet_bi, tu_khu_vuc: from.kv, den_khu_vuc: to.kv,
    tu_nguoi_dung: from.nv, den_nguoi_dung: to.nv, ly_do: one(input.ly_do) || null, ngay_chuyen: todayVN(),
  })
  const patch: Record<string, any> = {}
  if (toKv) patch.id_khu_vuc = toKv
  if (toNv) patch.id_nguoi_su_dung = toNv
  if (row.trang_thai === 'Trong kho') patch.trang_thai = 'Đang sử dụng'
  await db.from('thiet_bi').update(patch).eq('id', id)
  await audit(auth, 'thiet_bi', id, 'transfer', { from, to })
}

// ── Thiết bị: one row per machine ──
async function splitDevice(row: any): Promise<number> {
  const n = Math.floor(Number(row.so_luong) || 1)
  if (n <= 1) return 0
  if (n > 200) bad(`${row.id}: số lượng ${n} quá lớn để tách tự động`)
  const db = dataDb()
  const base = String(row.ten_thiet_bi ?? '').replace(/\s+–\s+máy\s+\d+\/\d+$/, '')
  const tag = (k: number) => `${base} – máy ${String(k).padStart(Math.max(2, String(n).length), '0')}/${n}`
  const { id, created_at, updated_at, ...rest } = row
  const copies = Array.from({ length: n - 1 }, (_, i) => ({ ...rest, ten_thiet_bi: tag(i + 2), so_luong: 1, extra: { ...(row.extra ?? {}), TACH_TU: id } }))
  const { error } = await db.from('thiet_bi').insert(copies)
  if (error) throw error
  // only after the new rows exist: the original becomes machine 01 (a failure here would leave the quantity too high, never too low)
  const { error: e2 } = await db.from('thiet_bi').update({ ten_thiet_bi: tag(1), so_luong: 1, extra: { ...(row.extra ?? {}), TACH_SL_CU: n } }).eq('id', id)
  if (e2) throw e2
  return n - 1
}
const tachMay: Handler = async ({ auth, id, row }) => {
  const made = await splitDevice(row)
  if (!made) bad('Dòng này chỉ có 1 máy, không cần tách')
  await audit(auth, 'thiet_bi', id, 'split', { new_rows: made })
  return { message: `Đã tách ${row.id} thành ${made + 1} dòng, mỗi máy một dòng.` }
}
const tachTatCa: Handler = async ({ auth }) => {
  if (!auth.superAdmin) bad('Chỉ quản trị viên cao nhất được tách tất cả', 403)
  const db = dataDb()
  const { data, error } = await db.from('thiet_bi').select('*').gt('so_luong', 1).order('id').limit(500)
  if (error) throw error
  if (!data?.length) return { message: 'Không còn dòng nào gộp nhiều máy.' }
  const backup = await createBackup(auth.name, 'Tự động', 'Trước khi tách thiết bị thành từng máy')
  let rows = 0, made = 0
  for (const r of data) { made += await splitDevice(r); rows++ }
  await audit(auth, 'thiet_bi', null, 'split_all', { rows, new_rows: made, backup: backup?.id })
  return { message: `Đã tách ${rows} dòng gộp thành từng máy, thêm ${made} dòng mới. Bản sao lưu trước khi tách: ${backup?.id}.` }
}

const RECOVER_STATES = ['Trong kho', 'Bảo trì', 'Chờ thanh lý', 'Đã thanh lý']
const thuHoi: Handler = async ({ auth, id, row, input }) => {
  const after = String(input.trang_thai_sau_thu_hoi ?? '')
  if (!RECOVER_STATES.includes(after)) bad('Chọn trạng thái sau thu hồi')
  if (row.trang_thai === 'Đã thanh lý') bad('Thiết bị đã thanh lý')
  await names(input.id_khu_vuc_sau_thu_hoi, input.id_nguoi_tra)
  const db = dataDb()
  const rec = {
    id_thiet_bi: id, ngay_thu_hoi: todayVN(),
    id_nguoi_tra: input.id_nguoi_tra || row.id_nguoi_su_dung || null,
    id_nguoi_nhan_thu_hoi: input.id_nguoi_nhan_thu_hoi || null,
    tinh_trang_khi_tra: one(input.tinh_trang_khi_tra) || null, trang_thai_sau_thu_hoi: after,
    id_khu_vuc_sau_thu_hoi: input.id_khu_vuc_sau_thu_hoi || null,
    huong_xu_ly: one(input.huong_xu_ly) || null, so_bien_ban: one(input.so_bien_ban) || null,
  }
  const { data, error } = await db.from('thu_hoi').insert(rec).select('id').single()
  if (error) throw error
  await db.from('thiet_bi').update({
    trang_thai: after, id_nguoi_su_dung: null,
    ...(input.id_khu_vuc_sau_thu_hoi ? { id_khu_vuc: input.id_khu_vuc_sau_thu_hoi } : {}),
    ...(rec.tinh_trang_khi_tra ? { tinh_trang: rec.tinh_trang_khi_tra } : {}),
  }).eq('id', id)
  await audit(auth, 'thu_hoi', data.id, 'create', rec)
  return { id: data.id }
}

// ── Kế hoạch bảo trì: ghi nhận một lần bảo trì ──
const ghiNhanBaoTri: Handler = async ({ auth, id, row, input }) => {
  if (row.trang_thai === 'Tạm ngưng') bad('Lịch này đang tạm ngưng')
  const day = one(input.ngay_thuc_hien) || todayVN()
  if (!/^\d{4}-\d{2}-\d{2}$/.test(day)) bad('Ngày thực hiện không đúng định dạng')
  if (day > todayVN()) bad('Ngày thực hiện không được ở tương lai')
  const cost = one(input.chi_phi) === '' ? null : Number(one(input.chi_phi))
  if (cost !== null && (!Number.isFinite(cost) || cost < 0)) bad('Chi phí phải là số không âm')
  let noiDung = one(input.noi_dung_thuc_hien).trim()
  if (!noiDung) {
    const { data: hm } = await dataDb().from('hang_muc_bao_tri').select('ten_hang_muc').eq('id', row.id_hang_muc).maybeSingle()
    noiDung = noiDungMacDinh(hm?.ten_hang_muc)
  }
  const { data: trung } = await dataDb().from('nhat_ky_bao_tri').select('id')
    .eq('id_khu_vuc', row.id_khu_vuc).eq('id_hang_muc', row.id_hang_muc).eq('ngay_thuc_hien', day).limit(1)
  if (trung?.length) bad(`Đã có nhật ký ${trung[0].id} cho vị trí và hạng mục này ngày ${ngayVN(day)}. Hãy sửa nhật ký đó thay vì ghi thêm.`)
  if (one(input.id_thiet_bi)) { const { data: tb } = await dataDb().from('thiet_bi').select('id').eq('id', one(input.id_thiet_bi)).maybeSingle(); if (!tb) bad('Thiết bị không tồn tại') }
  const rec = {
    id_lich: id, id_khu_vuc: row.id_khu_vuc, id_hang_muc: row.id_hang_muc, ngay_thuc_hien: day,
    id_nguoi_thuc_hien: one(input.id_nguoi_thuc_hien) || row.id_nguoi_phu_trach || null, id_nha_thau: one(input.id_nha_thau) || null,
    noi_dung_thuc_hien: noiDung || null, ket_qua: one(input.ket_qua) || null, ghi_chu: one(input.ghi_chu) || null, trang_thai: 'Hoàn thành',
    id_thiet_bi: one(input.id_thiet_bi) || null, chi_phi: cost,
  }
  const { data, error } = await dataDb().from('nhat_ky_bao_tri').insert(rec).select('id').single()
  if (error) throw error
  await audit(auth, 'nhat_ky_bao_tri', data.id, 'create', rec)
  return { id: data.id, message: `Đã ghi nhận bảo trì ${data.id} ngày ${day.slice(8, 10)}/${day.slice(5, 7)}/${day.slice(0, 4)}` }
}

// ── Kế hoạch bảo trì: làm mới theo nhật ký ──
const lamMoiKeHoach: Handler = async ({ auth, input }) => {
  const chay = one(input.che_do) === LAM_MOI_CHAY
  const { data, error } = await dataDb().rpc('lam_moi_ke_hoach_bao_tri', { p_chay: chay, p_email: auth.email ?? null })
  if (error) throw error
  return { message: tomTatLamMoi(data, chay) }
}

// ── Tiền điện ──
const MONTH = /^\d{4}-(0[1-9]|1[0-2])$/
const taoKy: Handler = async ({ auth, input }) => {
  if (!auth.superAdmin) bad('Chỉ Super Admin mới được tạo kỳ điện mới', 403)
  const ky = String(input.ky ?? '')
  if (!MONTH.test(ky)) bad('Kỳ phải có dạng YYYY-MM')
  const price = input.don_gia === '' || input.don_gia == null ? null : Number(input.don_gia)
  if (price !== null && !(price >= 0)) bad('Đơn giá không hợp lệ')
  const db = dataDb()
  const { data: last } = await db.from('tien_dien').select('ky').lt('ky', ky).order('ky', { ascending: false }).limit(1)
  if (!last?.length) bad('Chưa có kỳ trước để sao chép công tơ. Hãy thêm công tơ bằng nút Thêm.')
  const { data: prev } = await db.from('tien_dien').select('*').eq('ky', last![0].ky)
  // a meter may have several readings in one period: continue from its latest one
  const latest = new Map<string, any>()
  for (const p of prev ?? []) {
    const cur = latest.get(p.ma_cong_to)
    const later = !cur || String(p.ngay_chot ?? '') > String(cur.ngay_chot ?? '') ||
      (String(p.ngay_chot ?? '') === String(cur.ngay_chot ?? '') && Number(p.chi_so_moi ?? 0) > Number(cur.chi_so_moi ?? 0))
    if (later) latest.set(p.ma_cong_to, p)
  }
  const { data: existing } = await db.from('tien_dien').select('ma_cong_to').eq('ky', ky)
  const have = new Set((existing ?? []).map((r) => r.ma_cong_to))
  // invoice groups of the new period: same day of month as the previous one, same order (V191: yyyymmdd-KTxxxx-seq)
  const seqOf = (n: string | null) => Number(/-(\d+)$/.exec(n ?? '')?.[1] ?? 0)
  const prevGroups = [...new Set([...latest.values()].map((p) => String(p.nhom_hoa_don ?? '')).filter(Boolean))].sort((a, b) => seqOf(a) - seqOf(b))
  const dayPart = /^\d{6}(\d{2})-/.exec(prevGroups[0] ?? '')?.[1] ?? '22'
  const newGroup = new Map(prevGroups.map((g, i) => [g, `${ky.replace('-', '')}${dayPart}-${g.split('-')[1] ?? 'KT'}-${i + 1}`]))
  const rows = [...latest.values()].filter((p) => !have.has(p.ma_cong_to)).map((p) => ({
    ky, id_khach_thue: p.id_khach_thue, ten_khach_thue: p.ten_khach_thue, id_tang: p.id_tang, tang: p.tang,
    ma_cong_to: p.ma_cong_to, ten_cong_to: p.ten_cong_to, nhom_hoa_don: newGroup.get(String(p.nhom_hoa_don ?? '')) ?? p.nhom_hoa_don,
    chi_so_cu: p.chi_so_moi, chi_so_moi: null, don_gia: price ?? p.don_gia, vat: p.vat, chu_ky_thang: p.chu_ky_thang,
    trang_thai: 'Nháp', nguon: `Tạo từ kỳ ${p.ky}`, nguoi_cap_nhat: auth.name,
  }))
  if (!rows.length) bad(`Kỳ ${ky} đã có đủ công tơ`)
  const { data, error } = await db.from('tien_dien').insert(rows).select('id')
  if (error) throw error
  await audit(auth, 'tien_dien', null, 'create_period', { ky, from: last![0].ky, created: data?.length ?? 0 })
  return { message: `Đã tạo ${data?.length ?? 0} công tơ cho kỳ ${ky} (sao chép từ ${last![0].ky})` }
}

const chotKy: Handler = async ({ auth, input }) => {
  const ky = String(input.ky ?? '')
  if (!MONTH.test(ky)) bad('Kỳ phải có dạng YYYY-MM')
  const db = dataDb()
  const { count: missing } = await db.from('tien_dien').select('id', { count: 'exact', head: true }).eq('ky', ky).is('chi_so_moi', null)
  if (missing) bad(`Còn ${missing} công tơ chưa nhập chỉ số mới`)
  const { data } = await db.from('tien_dien').update({ trang_thai: 'Đã chốt', ngay_chot: todayVN(), nguoi_cap_nhat: auth.name })
    .eq('ky', ky).neq('trang_thai', 'Đã chốt').select('id')
  const n = data?.length ?? 0
  if (!n) bad('Không có công tơ nào cần chốt trong kỳ này')
  await audit(auth, 'tien_dien', null, 'lock_period', { ky, rows: n })
  return { message: `Đã chốt ${n} công tơ kỳ ${ky}` }
}

// ── Nhân viên nghỉ việc ──
const LOI_NGHI_VIEC: [RegExp, string][] = [
  [/CAN_BAN_GIAO/, 'Nhân viên còn việc đang giữ, chọn người nhận bàn giao'],
  [/NGUOI_NHAN_KHONG_HOP_LE/, 'Người nhận bàn giao không hợp lệ hoặc đã nghỉ việc'],
  [/NHAN_LA_CHINH_MINH/, 'Người nhận bàn giao phải là người khác'],
  [/NV_DA_NGHI/, 'Nhân viên này đã nghỉ việc'],
  [/THIEU_LY_DO/, 'Nhập lý do nghỉ việc'],
]

const dsBanGiao: Handler = async ({ id }) => {
  const { data, error } = await dataDb().rpc('ds_ban_giao_nhan_vien', { p_id: id })
  if (error) throw error
  return { items: (data ?? []) as any[] }
}

const nghiViec: Handler = async ({ auth, id, row, input }) => {
  if (row.trang_thai === NV_NGHI) bad('Nhân viên này đã nghỉ việc', 409)
  const ly_do = one(input.ly_do), ngay = one(input.ngay) || todayVN(), nhan = one(input.id_nguoi_nhan) || null
  if (!ly_do) bad('Nhập lý do nghỉ việc')
  if (!/^\d{4}-\d{2}-\d{2}$/.test(ngay)) bad('Ngày nghỉ không đúng định dạng')
  const { data, error } = await dataDb().rpc('nghi_viec_nhan_vien', { p_id: id, p_nhan: nhan, p_ngay: ngay, p_ly_do: ly_do, p_nguoi: auth.name })
  if (error) {
    const hit = LOI_NGHI_VIEC.find(([re]) => re.test(error.message))
    if (hit) bad(hit[1], 409)
    throw error
  }
  const so_viec = Number((data as any)?.so_viec ?? 0), tk = Number((data as any)?.tai_khoan_khoa ?? 0)
  await audit(auth, 'nhan_vien', id, 'resign', { ngay, ly_do, ban_giao_cho: nhan, so_viec, tai_khoan_khoa: tk })
  return { message: [`${row.ho_ten} đã chuyển sang nghỉ việc`, so_viec ? `bàn giao ${so_viec} việc` : '', tk ? 'đã khóa tài khoản đăng nhập' : ''].filter(Boolean).join(', ') + '.' }
}

const diLamLai: Handler = async ({ auth, id, row }) => {
  if (row.trang_thai !== NV_NGHI) bad('Nhân viên đang làm việc', 409)
  const { data } = await dataDb().from('nhan_vien').update({ trang_thai: 'Đang làm việc' }).eq('id', id).eq('trang_thai', NV_NGHI).select('id')
  if (!data?.length) bad('Nhân viên vừa được cập nhật bởi người khác', 409)
  await audit(auth, 'nhan_vien', id, 'rehire', { from: NV_NGHI })
  return { message: `${row.ho_ten} đã đi làm lại. Tài khoản đăng nhập (nếu có) vẫn khóa, mở lại trong mục Người dùng.` }
}

const HANDLERS: Record<string, Record<string, Handler>> = {
  nhan_vien: { ds_ban_giao: dsBanGiao, nghi_viec: nghiViec, di_lam_lai: diLamLai },
  cong_viec: { tien_do: ghiTienDo },
  cong_viec_hang_ngay: { tien_do: ghiTienDo },
  khach_ra_vao: { checkout, check_in: checkIn, huy: huyLuot },
  de_xuat: { duyet, tu_choi: tuChoi, huy_duyet: huyDuyet },
  vat_tu: { dieu_chinh: dieuChinh, nhap_xuat: nhapXuat(), nhap_kho: nhapXuat('NHAP'), xuat_kho: nhapXuat('XUAT') },
  thiet_bi: { chuyen, thu_hoi: thuHoi, tach: tachMay, tach_tat_ca: tachTatCa },
  tien_dien: { tao_ky: taoKy, chot_ky: chotKy },
  lich_bao_tri: { ghi_nhan: ghiNhanBaoTri, lam_moi: lamMoiKeHoach },
  cau_hinh_email_canh_bao: { chay_ngay: chayCanhBao },
}

export async function runAction(res: Resource, actionKey: string, id: string, auth: AuthContext, input: Record<string, any>) {
  const handler = HANDLERS[res.key]?.[actionKey]
  if (!handler) bad('Thao tác không tồn tại', 404)
  if (res.actions?.find((a) => a.key === actionKey)?.adminOnly && !auth.superAdmin) bad('Chỉ Super Admin được thực hiện thao tác này', 403)
  const scope = res.actions?.find((a) => a.key === actionKey)?.scope ?? 'row'
  // không gán nhân viên đã nghỉ việc qua ô chọn người trong hộp thoại thao tác (chuyển thiết bị, thu hồi…)
  const ids = (res.actions?.find((a) => a.key === actionKey)?.fields ?? []).filter((f) => f.ref === 'nhan_vien' && input[f.name]).map((f) => String(input[f.name]))
  const nghi = await kiemTraNhanVienNghi(ids)
  if (nghi) bad(nghi, 409)
  const row = scope === 'row' ? await loadRow(res, id) : null
  return handler!({ res, auth, id, row, input })
}
