import 'server-only'
import { supabaseAdmin } from '@/lib/supabase/admin'
import { authForUserId, can, type AuthContext } from '@/lib/auth'
import { getResource, type Perm } from '@/lib/resources'
import { runAction, ActionError } from '@/lib/actions'
import { escHtml } from '@/lib/telegram'
import { todayVN } from '@/lib/crud'
import { danhSachMessage, type DongTraCuu } from '@/lib/telegramNotify'
import { parseCommand, linkCode, confirmCode, parseKhoArgs, parseTuChoiArgs, hasAmount, bangTheoMa, parseNgay, tuKhoa } from '@/lib/telegramCommands'

/**
 * Lệnh Telegram trong nhóm chung. Mọi thao tác ghi đều đi qua runAction (cùng quyền, ngưỡng và kiểm tra như trên web)
 * và phải xác nhận bằng nút, chỉ người gửi lệnh bấm được, trong 10 phút.
 * Đề xuất có số tiền không duyệt được qua Telegram: phải duyệt trên web để đúng ngưỡng 2 cấp.
 */

const botToken = () => process.env.TELEGRAM_BOT_TOKEN
const groupChat = () => process.env.TELEGRAM_CHAT_ID
const XAC_NHAN_PHUT = 10
const cut = (s: unknown, n = 90) => { const t = String(s ?? '').replace(/\s+/g, ' ').trim(); return t.length > n ? t.slice(0, n - 1) + '…' : t }

export async function telegramApi(method: string, body: Record<string, unknown>, fetchImpl: typeof fetch = fetch): Promise<any> {
  const token = botToken()
  if (!token) return null
  try {
    const res = await fetchImpl(`https://api.telegram.org/bot${token}/${method}`, {
      method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(body),
    })
    return await res.json().catch(() => null)
  } catch {
    return null // không đưa token hay chi tiết mạng ra ngoài
  }
}

const reply = (text: string) => telegramApi('sendMessage', { chat_id: groupChat(), text: text.slice(0, 4000), parse_mode: 'HTML', disable_web_page_preview: true })
const rand = (n: number) => crypto.getRandomValues(new Uint8Array(n))

/** Thao tác được phép qua Telegram: quyền cần có, cách gọi runAction, nội dung xác nhận và thông báo sau khi xong. */
const HANH_DONG: Record<string, {
  module: string; perm: Perm; resource: string; action: string
  input: (du: Record<string, any>, id: string) => Record<string, any>
  done: (id: string) => string
}> = {
  hoan_thanh: {
    module: 'CONG_VIEC', perm: 'edit', resource: 'cong_viec', action: 'tien_do',
    input: () => ({ giai_doan: 'Hoàn thành', noi_dung: 'Hoàn thành (xác nhận qua Telegram)' }),
    done: (id) => `${escHtml(id)} đã hoàn thành.`,
  },
  hoan_thanh_hn: {
    module: 'CVHN', perm: 'edit', resource: 'cong_viec_hang_ngay', action: 'tien_do',
    input: () => ({ giai_doan: 'Hoàn thành', noi_dung: 'Hoàn thành (xác nhận qua Telegram)' }),
    done: (id) => `${escHtml(id)} đã hoàn thành.`,
  },
  'de_xuat.duyet': {
    module: 'DE_XUAT', perm: 'approve', resource: 'de_xuat', action: 'duyet',
    input: () => ({}),
    done: (id) => `Đề xuất ${escHtml(id)} đã được xử lý (xem trạng thái trên web).`,
  },
  'de_xuat.tu_choi': {
    module: 'DE_XUAT', perm: 'approve', resource: 'de_xuat', action: 'tu_choi',
    input: (du) => ({ ly_do: du.ly_do }),
    done: (id) => `Đã từ chối đề xuất ${escHtml(id)}.`,
  },
  'vat_tu.nhap_kho': {
    module: 'KHO', perm: 'edit', resource: 'vat_tu', action: 'nhap_kho',
    input: (du, id) => ({ id_vat_tu: id, so_luong: du.so_luong, noi_dung: 'Nhập kho qua Telegram', ghi_chu: du.ghi_chu }),
    done: (id) => `Đã nhập kho ${escHtml(id)}.`,
  },
  'vat_tu.xuat_kho': {
    module: 'KHO', perm: 'edit', resource: 'vat_tu', action: 'xuat_kho',
    input: (du, id) => ({ id_vat_tu: id, so_luong: du.so_luong, noi_dung: 'Xuất kho qua Telegram', ghi_chu: du.ghi_chu }),
    done: (id) => `Đã xuất kho ${escHtml(id)}.`,
  },
}

async function authOf(telegramId: number | string): Promise<AuthContext | null> {
  const db = supabaseAdmin()
  const { data } = await db.from('telegram_lien_ket').select('user_id').eq('telegram_id', String(telegramId)).maybeSingle()
  if (!data?.user_id) return null
  return authForUserId(String(data.user_id))
}

const CHUA_LIEN_KET = 'Bạn chưa liên kết tài khoản. Gõ <code>/lienket MÃ</code> trước.'
const MODULE_CUA = { cong_viec: 'CONG_VIEC', cong_viec_hang_ngay: 'CVHN' } as const
const TEN_CUA = { cong_viec: 'công việc', cong_viec_hang_ngay: 'việc hằng ngày' } as const
const dmy = (iso: string) => `${iso.slice(8, 10)}/${iso.slice(5, 7)}/${iso.slice(0, 4)}`

/** Đổi id người thực hiện thành tên, cho các dòng tra cứu. */
async function kemTen(rows: any[]): Promise<DongTraCuu[]> {
  const ids = [...new Set(rows.map((r) => r.id_nguoi_thuc_hien).filter(Boolean).map(String))]
  const names = new Map<string, string>()
  if (ids.length) {
    const { data } = await supabaseAdmin().from('nhan_vien').select('id, ho_ten').in('id', ids)
    for (const n of (data ?? []) as any[]) names.set(String(n.id), String(n.ho_ten ?? ''))
  }
  return rows.map((r) => ({ id: r.id, noi_dung: r.noi_dung, trang_thai: r.trang_thai, nguoi: names.get(String(r.id_nguoi_thuc_hien ?? '')) ?? null }))
}

/** Gửi tin hỏi xác nhận có hai nút. Lưu yêu cầu vào bảng để chỉ bấm được đúng một lần, trong thời hạn. */
async function hoiXacNhan(from: any, auth: AuthContext, hanh_dong: string, id: string, text: string, du_lieu: Record<string, unknown>, chatId: number | string) {
  const ma = confirmCode(rand(8))
  const het = new Date(Date.now() + XAC_NHAN_PHUT * 60_000).toISOString()
  const { error } = await supabaseAdmin().from('telegram_xac_nhan').insert({
    ma, telegram_id: String(from.id), user_id: auth.userId, id_cong_viec: id, hanh_dong, het_han: het, du_lieu,
  })
  if (error) return reply('Không tạo được yêu cầu xác nhận. Thử lại sau.')
  return telegramApi('sendMessage', {
    chat_id: chatId, parse_mode: 'HTML',
    text: `${text}\nChỉ <b>${escHtml(auth.name)}</b> bấm được, trong ${XAC_NHAN_PHUT} phút.`,
    reply_markup: { inline_keyboard: [[{ text: '✅ Xác nhận', callback_data: `xn:${ma}:y` }, { text: 'Hủy', callback_data: `xn:${ma}:n` }]] },
  })
}

async function lienket(from: any, args: string) {
  const code = args.trim()
  if (!/^\d{6}$/.test(code)) return reply('Gõ <code>/lienket 6 chữ số</code>. Lấy mã trong mục Cài đặt hệ thống trên web.')
  const db = supabaseAdmin()
  const { data: ma } = await db.from('telegram_ma_lien_ket').select('user_id, het_han').eq('ma', code).maybeSingle()
  await db.from('telegram_ma_lien_ket').delete().eq('ma', code)
  if (!ma || new Date(ma.het_han).getTime() < Date.now()) return reply('Mã đã hết hạn hoặc không đúng. Tạo mã mới trên web.')
  const { error } = await db.from('telegram_lien_ket').upsert({ telegram_id: String(from.id), user_id: ma.user_id, ngay_lien_ket: new Date().toISOString() })
  if (error) return reply('Không liên kết được. Thử lại sau.')
  return reply(`Đã liên kết ${escHtml(from.first_name ?? 'bạn')} với tài khoản hệ thống.`)
}

async function tiendo(from: any, args: string) {
  const auth = await authOf(from.id)
  if (!auth) return reply(CHUA_LIEN_KET)
  const m = /^(\S+)\s+([\s\S]+)$/.exec(args)
  if (!m) return reply('Gõ <code>/tiendo MÃ nội dung</code>. Mã là CV… (công việc) hoặc HN… (việc hằng ngày).')
  const bang = bangTheoMa(m[1])
  if (!can(auth, MODULE_CUA[bang], 'edit')) return reply(`Tài khoản của bạn không có quyền sửa ${TEN_CUA[bang]}.`)
  try {
    await runAction(getResource(bang)!, 'tien_do', m[1], auth, { noi_dung: m[2] })
    return reply(`Đã ghi tiến độ <b>${escHtml(m[1])}</b> bởi ${escHtml(auth.name)}.`)
  } catch (e: any) {
    return reply(`Không ghi được: ${escHtml(e instanceof ActionError ? e.message : 'lỗi')}`)
  }
}

async function hoanthanh(from: any, args: string, chatId: number | string) {
  const auth = await authOf(from.id)
  if (!auth) return reply(CHUA_LIEN_KET)
  const id = args.split(/\s+/)[0]
  if (!id) return reply('Gõ <code>/hoanthanh MÃ</code>. Mã là CV… hoặc HN….')
  const bang = bangTheoMa(id)
  if (!can(auth, MODULE_CUA[bang], 'edit')) return reply(`Tài khoản của bạn không có quyền sửa ${TEN_CUA[bang]}.`)
  const { data: cv } = await supabaseAdmin().from(bang).select('id, noi_dung, trang_thai').eq('id', id).maybeSingle()
  if (!cv) return reply(`Không tìm thấy ${TEN_CUA[bang]} <b>${escHtml(id)}</b>.`)
  if (cv.trang_thai === 'Hoàn thành') return reply(`<b>${escHtml(id)}</b> đã hoàn thành.`)
  return hoiXacNhan(from, auth, bang === 'cong_viec' ? 'hoan_thanh' : 'hoan_thanh_hn', id, `Xác nhận đánh dấu <b>${escHtml(id)}</b> là hoàn thành?\n${escHtml(cut(cv.noi_dung, 120))}`, {}, chatId)
}

async function duyet(from: any, args: string, chatId: number | string) {
  const auth = await authOf(from.id)
  if (!auth) return reply(CHUA_LIEN_KET)
  if (!can(auth, 'DE_XUAT', 'approve')) return reply('Tài khoản của bạn không có quyền duyệt đề xuất.')
  const id = args.split(/\s+/)[0]
  if (!id) return reply('Gõ <code>/duyet MÃ_ĐX</code>.')
  const db = supabaseAdmin()
  const { data: dx } = await db.from('de_xuat').select('id, trang_thai, noi_dung').eq('id', id).maybeSingle()
  if (!dx) return reply(`Không tìm thấy đề xuất <b>${escHtml(id)}</b>.`)
  if (dx.trang_thai === 'Đã duyệt' || dx.trang_thai === 'Từ chối') return reply(`<b>${escHtml(id)}</b> đã ${escHtml(dx.trang_thai.toLowerCase())}.`)
  const { data: lines } = await db.from('de_xuat_chi_tiet').select('don_gia').eq('id_de_xuat', id)
  if (hasAmount(lines ?? [])) return reply(`<b>${escHtml(id)}</b> có số tiền nên duyệt trên web, để kiểm tra đúng ngưỡng duyệt 2 cấp.`)
  return hoiXacNhan(from, auth, 'de_xuat.duyet', id, `Duyệt đề xuất <b>${escHtml(id)}</b>?\n${escHtml(cut(dx.noi_dung, 120))}`, {}, chatId)
}

async function tuChoi(from: any, args: string, chatId: number | string) {
  const auth = await authOf(from.id)
  if (!auth) return reply(CHUA_LIEN_KET)
  if (!can(auth, 'DE_XUAT', 'approve')) return reply('Tài khoản của bạn không có quyền duyệt đề xuất.')
  const p = parseTuChoiArgs(args)
  if (!p) return reply('Gõ <code>/tuchoi MÃ_ĐX lý do</code>. Lý do là bắt buộc.')
  const db = supabaseAdmin()
  const { data: dx } = await db.from('de_xuat').select('id, trang_thai, noi_dung').eq('id', p.id).maybeSingle()
  if (!dx) return reply(`Không tìm thấy đề xuất <b>${escHtml(p.id)}</b>.`)
  if (dx.trang_thai === 'Đã duyệt' || dx.trang_thai === 'Từ chối') return reply(`<b>${escHtml(p.id)}</b> đã ${escHtml(dx.trang_thai.toLowerCase())}.`)
  const { data: lines } = await db.from('de_xuat_chi_tiet').select('don_gia').eq('id_de_xuat', p.id)
  if (hasAmount(lines ?? [])) return reply(`<b>${escHtml(p.id)}</b> có số tiền nên xử lý trên web.`)
  return hoiXacNhan(from, auth, 'de_xuat.tu_choi', p.id, `Từ chối đề xuất <b>${escHtml(p.id)}</b>?\nLý do: ${escHtml(cut(p.ly_do, 200))}`, { ly_do: p.ly_do }, chatId)
}

async function kho(from: any, args: string, loai: 'NHAP' | 'XUAT', chatId: number | string) {
  const auth = await authOf(from.id)
  if (!auth) return reply(CHUA_LIEN_KET)
  if (!can(auth, 'KHO', 'edit')) return reply('Tài khoản của bạn không có quyền nhập/xuất kho.')
  const p = parseKhoArgs(args)
  const cu = loai === 'NHAP' ? '/nhapkho' : '/xuatkho'
  if (!p) return reply(`Gõ <code>${cu} MÃ_VT SỐ_LƯỢNG ghi chú</code>, ví dụ <code>${cu} VT0001 10</code>. Không nhập đơn giá qua Telegram.`)
  const ten = loai === 'NHAP' ? 'nhập' : 'xuất'
  return hoiXacNhan(from, auth, loai === 'NHAP' ? 'vat_tu.nhap_kho' : 'vat_tu.xuat_kho', p.id,
    `Xác nhận ${ten} kho <b>${escHtml(p.id)}</b>, số lượng <b>${escHtml(p.qty)}</b>?${p.ghi_chu ? `\nGhi chú: ${escHtml(cut(p.ghi_chu, 120))}` : ''}`,
    { so_luong: p.qty, ghi_chu: p.ghi_chu }, chatId)
}

async function hangNgay(from: any, args: string) {
  const auth = await authOf(from.id)
  if (!auth) return reply(CHUA_LIEN_KET)
  if (!can(auth, 'CVHN', 'view')) return reply('Tài khoản của bạn không có quyền xem việc hằng ngày.')
  const day = parseNgay(args, todayVN())
  if (!day) return reply('Gõ <code>/hangngay</code> (hôm nay) hoặc <code>/hangngay 8/12</code>.')
  const { data } = await supabaseAdmin().from('cong_viec_hang_ngay').select('id, noi_dung, trang_thai, id_nguoi_thuc_hien').eq('ngay', day).order('id').limit(200)
  return reply(danhSachMessage(`Việc hằng ngày ${dmy(day)}`, await kemTen(data ?? [])))
}

async function tim(from: any, args: string) {
  const auth = await authOf(from.id)
  if (!auth) return reply(CHUA_LIEN_KET)
  const q = tuKhoa(args)
  if (!q) return reply('Gõ <code>/tim từ khóa</code> (ít nhất 2 ký tự) hoặc mã, ví dụ <code>/tim thấm tầng 15</code>.')
  const parts: string[] = []
  for (const bang of ['cong_viec', 'cong_viec_hang_ngay'] as const) {
    if (!can(auth, MODULE_CUA[bang], 'view')) continue
    const { data } = await supabaseAdmin().from(bang).select('id, noi_dung, trang_thai, id_nguoi_thuc_hien')
      .or(`id.eq.${q.toUpperCase()},noi_dung.ilike.*${q}*`).order('id', { ascending: false }).limit(5)
    parts.push(danhSachMessage(bang === 'cong_viec' ? 'Công việc' : 'Việc hằng ngày', await kemTen(data ?? [])))
  }
  if (!parts.length) return reply('Tài khoản của bạn không có quyền xem công việc.')
  return reply(`Kết quả cho "${escHtml(q)}" (tối đa 5 mỗi loại, mới nhất trước)\n\n${parts.join('\n\n')}`)
}

async function xacNhan(cb: any) {
  const [, ma, choice] = String(cb.data ?? '').split(':')
  const chat = cb.message?.chat?.id, mid = cb.message?.message_id
  const answer = (text: string) => telegramApi('answerCallbackQuery', { callback_query_id: cb.id, text: text.slice(0, 180) })
  const sua = (text: string) => telegramApi('editMessageText', { chat_id: chat, message_id: mid, text, parse_mode: 'HTML' })
  const db = supabaseAdmin()
  const { data: x } = await db.from('telegram_xac_nhan').select('*').eq('ma', ma).maybeSingle()
  if (!x || String(x.telegram_id) !== String(cb.from?.id)) return answer('Nút này không dành cho bạn')
  if (x.da_dung || new Date(x.het_han).getTime() < Date.now()) return answer('Yêu cầu đã hết hạn hoặc đã xử lý')
  // đánh dấu đã dùng có điều kiện: chỉ một lần bấm được tính
  const { data: claimed } = await db.from('telegram_xac_nhan').update({ da_dung: true }).eq('ma', ma).eq('da_dung', false).select('ma')
  if (!claimed?.length) return answer('Yêu cầu đã được xử lý')
  if (choice !== 'y') {
    await sua('Đã hủy.')
    return answer('Đã hủy')
  }
  const spec = HANH_DONG[x.hanh_dong]
  if (!spec) return answer('Thao tác này không còn hỗ trợ')
  const auth = await authForUserId(String(x.user_id))
  if (!auth || !can(auth, spec.module, spec.perm)) return answer('Tài khoản không còn quyền')
  try {
    await runAction(getResource(spec.resource)!, spec.action, x.id_cong_viec, auth, spec.input(x.du_lieu ?? {}, x.id_cong_viec))
    await sua(`✅ ${spec.done(x.id_cong_viec)}`)
    return answer('Đã cập nhật')
  } catch (e) {
    return answer(e instanceof ActionError ? e.message : 'Không cập nhật được')
  }
}

/** Xử lý một update của Telegram. Luôn trả về, không ném lỗi, để Telegram không gửi lại. */
export async function handleUpdate(update: any) {
  try {
    if (update?.callback_query) {
      if (String(update.callback_query.message?.chat?.id) !== String(groupChat())) return
      return await xacNhan(update.callback_query)
    }
    const msg = update?.message
    if (!msg || String(msg.chat?.id) !== String(groupChat())) return
    const cmd = parseCommand(msg.text)
    if (!cmd) return
    const chat = msg.chat.id
    switch (cmd.name) {
      case 'lienket': return await lienket(msg.from, cmd.args)
      case 'tiendo': return await tiendo(msg.from, cmd.args)
      case 'hoanthanh': return await hoanthanh(msg.from, cmd.args, chat)
      case 'duyet': return await duyet(msg.from, cmd.args, chat)
      case 'tuchoi': return await tuChoi(msg.from, cmd.args, chat)
      case 'nhapkho': return await kho(msg.from, cmd.args, 'NHAP', chat)
      case 'xuatkho': return await kho(msg.from, cmd.args, 'XUAT', chat)
      case 'hangngay': return await hangNgay(msg.from, cmd.args)
      case 'tim': return await tim(msg.from, cmd.args)
    }
  } catch {
    // nuốt lỗi: webhook vẫn trả 200
  }
}
