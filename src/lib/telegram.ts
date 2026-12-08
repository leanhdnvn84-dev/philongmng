import 'server-only'

/**
 * Gửi tin nhắn tới một nhóm Telegram qua Bot API (chỉ chiều ra: app → Telegram).
 * Cấu hình bằng hai biến môi trường trên Cloudflare: TELEGRAM_BOT_TOKEN và TELEGRAM_CHAT_ID.
 * Thiếu cấu hình thì bỏ qua, không gây lỗi. Không bao giờ ném lỗi ra ngoài: thông báo lỗi không được làm hỏng thao tác chính.
 */
export const telegramConfigured = () => Boolean(process.env.TELEGRAM_BOT_TOKEN && process.env.TELEGRAM_CHAT_ID)

/** Thoát ký tự đặc biệt của HTML để Telegram hiển thị đúng nội dung do người dùng nhập. */
export const escHtml = (s: unknown) => String(s ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')

const MAX_CHARS = 4000 // giới hạn của Telegram là 4096 ký tự

export async function sendTelegram(text: string, fetchImpl: typeof fetch = fetch): Promise<{ ok: boolean; error?: string }> {
  const token = process.env.TELEGRAM_BOT_TOKEN, chat = process.env.TELEGRAM_CHAT_ID
  if (!token || !chat) return { ok: false, error: 'Chưa cấu hình Telegram' }
  try {
    const res = await fetchImpl(`https://api.telegram.org/bot${token}/sendMessage`, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ chat_id: chat, text: text.slice(0, MAX_CHARS), parse_mode: 'HTML', disable_web_page_preview: true }),
    })
    if (!res.ok) return { ok: false, error: `Telegram trả về mã ${res.status}` }
    return { ok: true }
  } catch (e: any) {
    // không đưa token ra ngoài qua thông báo lỗi
    return { ok: false, error: `Không kết nối được Telegram: ${String(e?.name ?? 'lỗi')}` }
  }
}
