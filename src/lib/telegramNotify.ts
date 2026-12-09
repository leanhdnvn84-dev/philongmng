import 'server-only'
import { supabaseAdmin } from '@/lib/supabase/admin'
import { todayVN } from '@/lib/crud'
import { sendTelegram, escHtml } from '@/lib/telegram'

/** Các thông báo Telegram của Giai đoạn 1: đổi trạng thái công việc và tóm tắt việc quá hạn. */

const dmy = (iso?: string | null) => (iso ? `${iso.slice(8, 10)}/${iso.slice(5, 7)}/${iso.slice(0, 4)}` : '—')
const cut = (s: unknown, n = 90) => { const t = String(s ?? '').replace(/\s+/g, ' ').trim(); return t.length > n ? t.slice(0, n - 1) + '…' : t }

export interface StatusChange { id: string; noi_dung?: string | null; before?: string | null; after: string; by: string; deadline?: string | null; label?: string }

export function statusMessage(c: StatusChange): string {
  return [
    `🔔 ${c.label ? `${escHtml(c.label)} ` : ''}<b>${escHtml(c.id)}</b> · ${escHtml(cut(c.noi_dung, 120))}`,
    `Trạng thái: ${escHtml(c.before || '(chưa có)')} → <b>${escHtml(c.after)}</b>`,
    `Cập nhật bởi: ${escHtml(c.by)}${c.deadline ? ` · hạn ${dmy(c.deadline)}` : ''}`,
  ].join('\n')
}

/** Gửi thông báo đổi trạng thái. Không bao giờ ném lỗi: thao tác lưu chính vẫn thành công nếu Telegram lỗi. */
export async function notifyStatusChange(c: StatusChange, fetchImpl?: typeof fetch) {
  if (!c.after || c.before === c.after) return { ok: true as const, skipped: true as const }
  try { return await sendTelegram(statusMessage(c), fetchImpl) } catch (e: any) { return { ok: false as const, error: String(e?.message ?? e) } }
}

export interface OverdueRow { id: string; noi_dung: string | null; deadline: string | null; so_ngay_con_lai: number | null; phu_trach: string | null }

const LIST_LIMIT = 15

/** Tin tóm tắt việc quá hạn. Trả về null khi không có việc nào quá hạn (không gửi tin rỗng). */
export function overdueMessage(rows: OverdueRow[], day = todayVN()): string | null {
  if (!rows.length) return null
  const lines = rows.slice(0, LIST_LIMIT).map((r) =>
    `• <b>${escHtml(r.id)}</b> · ${escHtml(cut(r.noi_dung))} · hạn ${dmy(r.deadline)} (trễ ${Math.abs(r.so_ngay_con_lai ?? 0)} ngày) · ${escHtml(r.phu_trach || 'Chưa giao')}`)
  const more = rows.length > LIST_LIMIT ? `\n… và ${rows.length - LIST_LIMIT} mục khác trong hệ thống` : ''
  return [`⚠️ <b>Việc quá hạn: ${rows.length} mục</b> · ngày ${dmy(day)}`, ...lines].join('\n') + more
}

/** Đọc việc quá hạn từ hệ thống và gửi một tin. Dùng trong cron 08:00. Không bao giờ ném lỗi. */
export async function sendOverdueDigest(fetchImpl?: typeof fetch): Promise<{ sent: boolean; count: number; error?: string }> {
  try {
    const db = supabaseAdmin()
    const { data: late, error } = await db.from('v_cong_viec').select('id, noi_dung, deadline, so_ngay_con_lai, id_nguoi_thuc_hien').eq('canh_bao', 'QUÁ HẠN').order('deadline').limit(1000)
    if (error) return { sent: false, count: 0, error: error.message }
    const { data: nv } = await db.from('nhan_vien').select('id, ho_ten').limit(2000)
    const names = new Map((nv ?? []).map((x: any) => [x.id, x.ho_ten as string]))
    const rows: OverdueRow[] = (late ?? []).map((r: any) => ({
      id: r.id, noi_dung: r.noi_dung, deadline: r.deadline, so_ngay_con_lai: r.so_ngay_con_lai,
      phu_trach: names.get(r.id_nguoi_thuc_hien) ?? null,
    }))
    const text = overdueMessage(rows)
    if (!text) return { sent: false, count: 0 }
    const r = await sendTelegram(text, fetchImpl)
    return { sent: r.ok, count: rows.length, error: r.error }
  } catch (e: any) {
    return { sent: false, count: 0, error: String(e?.message ?? e) }
  }
}

export interface MorningRow { id: string; noi_dung: string | null; deadline: string | null; so_ngay_con_lai: number | null; phu_trach: string | null }

const SECTION_LIMIT = 10

/** Tóm tắt buổi sáng: việc quá hạn, việc đến hạn hôm nay, việc sắp đến hạn trong 3 ngày. Trả về null khi không có việc nào. */
export function morningSummaryMessage(rows: MorningRow[], day = todayVN()): string | null {
  const late = rows.filter((r) => (r.so_ngay_con_lai ?? 0) < 0)
  const today = rows.filter((r) => r.so_ngay_con_lai === 0)
  const soon = rows.filter((r) => (r.so_ngay_con_lai ?? -1) > 0 && (r.so_ngay_con_lai ?? 99) <= 3)
  if (!late.length && !today.length && !soon.length) return null
  const line = (r: MorningRow) => `• <b>${escHtml(r.id)}</b> · ${escHtml(cut(r.noi_dung, 70))} · ${escHtml(r.phu_trach || 'Chưa giao')}`
  const section = (title: string, list: MorningRow[]) => {
    if (!list.length) return []
    const more = list.length > SECTION_LIMIT ? `\n… và ${list.length - SECTION_LIMIT} mục khác` : ''
    return [`\n${title} (${list.length})`, ...list.slice(0, SECTION_LIMIT).map(line)].join('\n') + more
  }
  return [
    `☀️ <b>Việc cần chú ý</b> · ngày ${dmy(day)}`,
    section('⚠️ Quá hạn', late),
    section('📅 Đến hạn hôm nay', today),
    section('⏳ Sắp đến hạn (trong 3 ngày)', soon),
  ].filter(Boolean).join('\n')
}

/** Gửi tóm tắt buổi sáng lên Telegram. Không gửi tin rỗng. Không bao giờ ném lỗi. */
export async function sendMorningSummary(fetchImpl?: typeof fetch): Promise<{ sent: boolean; count: number; error?: string }> {
  try {
    const db = supabaseAdmin()
    const { data: rowsDb, error } = await db.from('v_cong_viec').select('id, noi_dung, deadline, so_ngay_con_lai, id_nguoi_thuc_hien').lte('so_ngay_con_lai', 3).neq('canh_bao', 'HOÀN THÀNH').order('deadline').limit(1000)
    if (error) return { sent: false, count: 0, error: error.message }
    const { data: nv } = await db.from('nhan_vien').select('id, ho_ten').limit(2000)
    const names = new Map((nv ?? []).map((x: any) => [x.id, x.ho_ten as string]))
    const rows: MorningRow[] = (rowsDb ?? []).map((r: any) => ({
      id: r.id, noi_dung: r.noi_dung, deadline: r.deadline, so_ngay_con_lai: r.so_ngay_con_lai,
      phu_trach: names.get(r.id_nguoi_thuc_hien) ?? null,
    }))
    const text = morningSummaryMessage(rows)
    if (!text) return { sent: false, count: 0 }
    const r = await sendTelegram(text, fetchImpl)
    return { sent: r.ok, count: rows.length, error: r.error }
  } catch (e: any) {
    return { sent: false, count: 0, error: String(e?.message ?? e) }
  }
}

const LOAI_DX: Record<string, string> = { MUA_VAT_TU: 'Mua vật tư', MUA_THIET_BI: 'Mua thiết bị', BAO_TRI: 'Bảo trì', THANH_LY: 'Thanh lý' }
const KIND: Record<string, string> = { cong_viec: 'Công việc mới', cong_viec_hang_ngay: 'Việc hằng ngày mới', nhat_ky_bao_tri: 'Ghi nhận bảo trì', de_xuat: 'Đề xuất mới' }

/** Tin báo khi có bản ghi mới. Không đưa số tiền của đề xuất vào tin. */
export function createdMessage(key: string, row: Record<string, any>, names: Map<string, string>, by: string): string | null {
  const kind = KIND[key]
  if (!kind) return null
  const who = (id: unknown) => names.get(String(id ?? '')) ?? ''
  const detail =
    key === 'de_xuat' ? `${LOAI_DX[row.loai_de_xuat] ?? row.loai_de_xuat}: ${cut(row.noi_dung, 120)}`
    : key === 'nhat_ky_bao_tri' ? cut(row.noi_dung_thuc_hien, 120) || '—'
    : cut(row.noi_dung, 120)
  const people = [
    who(row.id_nguoi_thuc_hien) && `thực hiện: ${who(row.id_nguoi_thuc_hien)}`,
    who(row.id_nguoi_de_xuat) && `người đề xuất: ${who(row.id_nguoi_de_xuat)}`,
    who(row.id_nguoi_giao) && `giao: ${who(row.id_nguoi_giao)}`,
    key === 'cong_viec' && row.deadline && `hạn ${dmy(row.deadline)}`,
    `nhập bởi ${by}`,
  ].filter(Boolean) as string[]
  return [
    `📝 <b>${kind}</b> · <b>${escHtml(row.id)}</b>`,
    escHtml(detail),
    people.map(escHtml).join(' · '),
  ].join('\n')
}

/** Báo bản ghi mới lên Telegram. Không bao giờ ném lỗi: thao tác lưu chính vẫn thành công nếu Telegram lỗi. */
export async function notifyCreated(key: string, row: Record<string, any>, by: string, fetchImpl?: typeof fetch) {
  if (!KIND[key]) return { ok: true as const, skipped: true as const }
  try {
    const ids = [row.id_nguoi_thuc_hien, row.id_nguoi_de_xuat, row.id_nguoi_giao].filter(Boolean).map(String)
    const names = new Map<string, string>()
    if (ids.length) {
      const { data } = await supabaseAdmin().from('nhan_vien').select('id, ho_ten').in('id', ids)
      for (const n of (data ?? []) as any[]) names.set(String(n.id), String(n.ho_ten ?? ''))
    }
    const text = createdMessage(key, row, names, by)
    if (!text) return { ok: true as const, skipped: true as const }
    return await sendTelegram(text, fetchImpl)
  } catch (e: any) {
    return { ok: false as const, error: String(e?.message ?? e) }
  }
}

/** Tin nhập/xuất kho. Không có đơn giá: giá không đi qua Telegram. */
export function khoMessage(loai: 'NHAP' | 'XUAT', id: string, qty: number, by: string, ghi?: string | null): string {
  return [
    `📦 <b>${loai === 'NHAP' ? 'Nhập kho' : 'Xuất kho'}</b> · ${escHtml(id)} · số lượng ${escHtml(qty)}`,
    ghi ? escHtml(cut(ghi, 120)) : '',
    `bởi ${escHtml(by)}`,
  ].filter(Boolean).join('\n')
}

export async function notifyKho(loai: 'NHAP' | 'XUAT', id: string, qty: number, by: string, ghi?: string | null, fetchImpl?: typeof fetch) {
  try { return await sendTelegram(khoMessage(loai, id, qty, by, ghi), fetchImpl) } catch (e: any) { return { ok: false as const, error: String(e?.message ?? e) } }
}

/** Đề xuất đã duyệt bị Super Admin sửa hoặc hủy duyệt. Không có số tiền. */
export function suaDeXuatMessage(loai: 'sua' | 'huy', id: string, by: string, ly_do: string, kho: string): string {
  const head = loai === 'sua' ? '✏️ <b>Sửa đề xuất đã duyệt</b>' : '↩️ <b>Hủy duyệt đề xuất</b>'
  return [`${head} ${escHtml(id)}`, `Lý do: ${escHtml(cut(ly_do, 200))}`, `Kho: ${escHtml(cut(kho, 300))}`, `Người thực hiện: ${escHtml(by)}`].join('\n')
}

export async function notifySuaDeXuat(loai: 'sua' | 'huy', id: string, by: string, ly_do: string, kho: string, fetchImpl?: typeof fetch) {
  try { return await sendTelegram(suaDeXuatMessage(loai, id, by, ly_do, kho), fetchImpl) } catch (e: any) { return { ok: false as const, error: String(e?.message ?? e) } }
}

export interface DongTraCuu { id: string; noi_dung: string | null; trang_thai: string | null; nguoi: string | null }

/** Danh sách việc trả về cho lệnh tra cứu. Tối đa 20 dòng, ghi số còn lại. */
export function danhSachMessage(title: string, rows: DongTraCuu[]): string {
  if (!rows.length) return `${escHtml(title)}: không có việc nào.`
  const max = 20
  const lines = rows.slice(0, max).map((r) => `• <b>${escHtml(r.id)}</b> · ${escHtml(cut(r.noi_dung, 70))} · ${escHtml(r.trang_thai || 'Chưa cập nhật')}${r.nguoi ? ` · ${escHtml(r.nguoi)}` : ''}`)
  const more = rows.length > max ? `\n… và ${rows.length - max} việc khác, xem trên web` : ''
  return [`<b>${escHtml(title)}</b> (${rows.length})`, ...lines].join('\n') + more
}
