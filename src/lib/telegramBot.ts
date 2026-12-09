import 'server-only'
import { supabaseAdmin } from '@/lib/supabase/admin'
import { authForUserId, can, type AuthContext } from '@/lib/auth'
import { getResource } from '@/lib/resources'
import { runAction } from '@/lib/actions'
import { escHtml } from '@/lib/telegram'
import { parseCommand, linkCode, confirmCode } from '@/lib/telegramCommands'

/**
 * Lệnh Telegram giai đoạn 2. Chỉ xử lý việc công việc (cong_viec). Tiền điện, đề xuất có số tiền và khách ra/vào không đi qua đây.
 * Chỉ nhận tin từ đúng nhóm TELEGRAM_CHAT_ID. Người gửi phải đã liên kết tài khoản và có quyền sửa công việc trên web.
 */

const botToken = () => process.env.TELEGRAM_BOT_TOKEN
const groupChat = () => process.env.TELEGRAM_CHAT_ID
const XAC_NHAN_PHUT = 10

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

async function authOf(telegramId: number | string): Promise<AuthContext | null> {
  const db = supabaseAdmin()
  const { data } = await db.from('telegram_lien_ket').select('user_id').eq('telegram_id', String(telegramId)).maybeSingle()
  if (!data?.user_id) return null
  return authForUserId(String(data.user_id))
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
  if (!auth) return reply('Bạn chưa liên kết tài khoản. Gõ <code>/lienket MÃ</code> trước.')
  if (!can(auth, 'CONG_VIEC', 'edit')) return reply('Tài khoản của bạn không có quyền sửa công việc.')
  const m = /^(\S+)\s+([\s\S]+)$/.exec(args)
  if (!m) return reply('Gõ <code>/tiendo MÃ_CV nội dung</code>.')
  try {
    await runAction(getResource('cong_viec')!, 'tien_do', m[1], auth, { noi_dung: m[2] })
    return reply(`Đã ghi tiến độ <b>${escHtml(m[1])}</b> bởi ${escHtml(auth.name)}.`)
  } catch (e: any) {
    return reply(`Không ghi được: ${escHtml(e?.message ?? 'lỗi')}`)
  }
}

async function hoanthanh(from: any, args: string, chatId: number | string) {
  const auth = await authOf(from.id)
  if (!auth) return reply('Bạn chưa liên kết tài khoản. Gõ <code>/lienket MÃ</code> trước.')
  if (!can(auth, 'CONG_VIEC', 'edit')) return reply('Tài khoản của bạn không có quyền sửa công việc.')
  const id = args.split(/\s+/)[0]
  const db = supabaseAdmin()
  const { data: cv } = await db.from('cong_viec').select('id, noi_dung, trang_thai').eq('id', id).maybeSingle()
  if (!cv) return reply(`Không tìm thấy công việc <b>${escHtml(id)}</b>.`)
  if (cv.trang_thai === 'Hoàn thành') return reply(`<b>${escHtml(id)}</b> đã hoàn thành.`)
  const ma = confirmCode(rand(8))
  const het = new Date(Date.now() + XAC_NHAN_PHUT * 60_000).toISOString()
  await db.from('telegram_xac_nhan').insert({ ma, telegram_id: String(from.id), user_id: auth.userId, id_cong_viec: id, hanh_dong: 'hoan_thanh', het_han: het })
  const text = `Xác nhận đánh dấu <b>${escHtml(id)}</b> là hoàn thành?\n${escHtml(String(cv.noi_dung ?? '').slice(0, 120))}\nChỉ <b>${escHtml(auth.name)}</b> bấm được, trong ${XAC_NHAN_PHUT} phút.`
  return telegramApi('sendMessage', {
    chat_id: chatId, text, parse_mode: 'HTML',
    reply_markup: { inline_keyboard: [[{ text: '✅ Xác nhận', callback_data: `xn:${ma}:y` }, { text: 'Hủy', callback_data: `xn:${ma}:n` }]] },
  })
}

async function xacNhan(cb: any) {
  const [, ma, choice] = String(cb.data ?? '').split(':')
  const answer = (text: string) => telegramApi('answerCallbackQuery', { callback_query_id: cb.id, text })
  const db = supabaseAdmin()
  const { data: x } = await db.from('telegram_xac_nhan').select('*').eq('ma', ma).maybeSingle()
  if (!x || String(x.telegram_id) !== String(cb.from?.id)) return answer('Nút này không dành cho bạn')
  if (x.da_dung || new Date(x.het_han).getTime() < Date.now()) return answer('Yêu cầu đã hết hạn hoặc đã xử lý')
  // đánh dấu đã dùng có điều kiện: chỉ một lần bấm được tính
  const { data: claimed } = await db.from('telegram_xac_nhan').update({ da_dung: true }).eq('ma', ma).eq('da_dung', false).select('ma')
  if (!claimed?.length) return answer('Yêu cầu đã được xử lý')
  if (choice !== 'y') {
    await telegramApi('editMessageText', { chat_id: cb.message?.chat?.id, message_id: cb.message?.message_id, text: 'Đã hủy.' })
    return answer('Đã hủy')
  }
  const auth = await authForUserId(String(x.user_id))
  if (!auth || !can(auth, 'CONG_VIEC', 'edit')) return answer('Tài khoản không còn quyền')
  try {
    await runAction(getResource('cong_viec')!, 'tien_do', x.id_cong_viec, auth, { giai_doan: 'Hoàn thành', noi_dung: 'Hoàn thành (xác nhận qua Telegram)' })
    await telegramApi('editMessageText', { chat_id: cb.message?.chat?.id, message_id: cb.message?.message_id, text: `✅ ${escHtml(x.id_cong_viec)} đã hoàn thành.`, parse_mode: 'HTML' })
    return answer('Đã cập nhật')
  } catch {
    return answer('Không cập nhật được')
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
    if (cmd.name === 'lienket') return await lienket(msg.from, cmd.args)
    if (cmd.name === 'tiendo') return await tiendo(msg.from, cmd.args)
    if (cmd.name === 'hoanthanh') return await hoanthanh(msg.from, cmd.args, msg.chat.id)
  } catch {
    // nuốt lỗi: webhook vẫn trả 200
  }
}
