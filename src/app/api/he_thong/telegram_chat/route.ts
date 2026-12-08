import { NextResponse } from 'next/server'
import 'server-only'
import { getAuth } from '@/lib/auth'
import { chatsFromUpdates } from '@/lib/telegramChats'

export const dynamic = 'force-dynamic'

/**
 * Chỉ Super Admin. Đọc (không ghi) các chat mà bot đã nhận tin, để lấy TELEGRAM_CHAT_ID.
 * Không truyền offset nên không xác nhận (không xóa) tin nào của bot. Token chỉ dùng ở máy chủ, không trả về.
 */
export async function GET() {
  const auth = await getAuth().catch(() => null)
  if (!auth) return NextResponse.json({ success: false, error: 'Chưa đăng nhập' }, { status: 401 })
  if (!auth.superAdmin) return NextResponse.json({ success: false, error: 'Chỉ Super Admin' }, { status: 403 })
  const token = process.env.TELEGRAM_BOT_TOKEN
  if (!token) return NextResponse.json({ success: false, error: 'Chưa có TELEGRAM_BOT_TOKEN trên Cloudflare' }, { status: 400 })
  try {
    const res = await fetch(`https://api.telegram.org/bot${token}/getUpdates?limit=100`)
    const j: any = await res.json().catch(() => null)
    if (!res.ok || !j?.ok) {
      const hint = res.status === 409 ? 'Bot đang bật webhook. Tắt webhook rồi thử lại.' : 'Telegram từ chối yêu cầu. Kiểm tra lại TELEGRAM_BOT_TOKEN.'
      return NextResponse.json({ success: false, error: hint }, { status: 502 })
    }
    const chats = chatsFromUpdates(j.result)
    return NextResponse.json({ success: true, data: { chats, goi_y: chats.length ? 'Chọn nhóm cần nhận thông báo, rồi đặt id đó vào TELEGRAM_CHAT_ID.' : 'Chưa có tin nào. Hãy gửi một tin có nhắc tên bot trong nhóm rồi thử lại.' } })
  } catch {
    return NextResponse.json({ success: false, error: 'Không kết nối được Telegram' }, { status: 502 })
  }
}
