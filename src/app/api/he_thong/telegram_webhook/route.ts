import { NextRequest, NextResponse } from 'next/server'
import 'server-only'
import { getAuth } from '@/lib/auth'
import { telegramApi } from '@/lib/telegramBot'

export const dynamic = 'force-dynamic'

/** Chỉ Super Admin. Đăng ký webhook trỏ về ứng dụng, kèm bí mật để Telegram ký mỗi lần gọi. */
export async function POST(req: NextRequest) {
  const auth = await getAuth().catch(() => null)
  if (!auth) return NextResponse.json({ success: false, error: 'Chưa đăng nhập' }, { status: 401 })
  if (!auth.superAdmin) return NextResponse.json({ success: false, error: 'Chỉ Super Admin' }, { status: 403 })
  const secret = process.env.TELEGRAM_WEBHOOK_SECRET
  if (!process.env.TELEGRAM_BOT_TOKEN) return NextResponse.json({ success: false, error: 'Chưa có TELEGRAM_BOT_TOKEN trên Cloudflare' }, { status: 400 })
  if (!secret || secret.length < 16) return NextResponse.json({ success: false, error: 'Chưa có TELEGRAM_WEBHOOK_SECRET (tối thiểu 16 ký tự) trên Cloudflare' }, { status: 400 })
  const url = `${new URL(req.url).origin}/api/telegram/webhook`
  const j = await telegramApi('setWebhook', { url, secret_token: secret, allowed_updates: ['message', 'callback_query'] })
  if (!j?.ok) return NextResponse.json({ success: false, error: 'Telegram không nhận webhook. Kiểm tra lại token.' }, { status: 502 })
  return NextResponse.json({ success: true, data: { url, goi_y: 'Từ giờ, công cụ "Tìm nhóm" sẽ không đọc được tin nữa vì Telegram chuyển sang gọi về ứng dụng.' } })
}
