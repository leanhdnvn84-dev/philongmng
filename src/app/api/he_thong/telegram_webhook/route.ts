import { NextRequest, NextResponse } from 'next/server'
import 'server-only'
import { getAuth } from '@/lib/auth'
import { telegramApi } from '@/lib/telegramBot'
import { botTokenProblem, webhookSecretProblem } from '@/lib/telegramCommands'

export const dynamic = 'force-dynamic'

/** Chỉ Super Admin. Đăng ký webhook trỏ về ứng dụng, kèm bí mật để Telegram ký mỗi lần gọi. */
export async function POST(req: NextRequest) {
  const auth = await getAuth().catch(() => null)
  if (!auth) return NextResponse.json({ success: false, error: 'Chưa đăng nhập' }, { status: 401 })
  if (!auth.superAdmin) return NextResponse.json({ success: false, error: 'Chỉ Super Admin' }, { status: 403 })
  const tokenErr = botTokenProblem(process.env.TELEGRAM_BOT_TOKEN)
  if (tokenErr) return NextResponse.json({ success: false, error: tokenErr }, { status: 400 })
  const secret = process.env.TELEGRAM_WEBHOOK_SECRET ?? ''
  const secretErr = webhookSecretProblem(secret)
  if (secretErr) return NextResponse.json({ success: false, error: secretErr }, { status: 400 })
  const url = `${new URL(req.url).origin}/api/telegram/webhook`
  const j = await telegramApi('setWebhook', { url, secret_token: secret, allowed_updates: ['message', 'callback_query'] })
  if (!j) return NextResponse.json({ success: false, error: 'Không kết nối được Telegram từ máy chủ. Thử lại sau.' }, { status: 502 })
  // mô tả lỗi của Telegram không chứa token, nên hiển thị được để biết đúng nguyên nhân
  if (!j.ok) return NextResponse.json({ success: false, error: `Telegram từ chối: ${String(j.description ?? 'không rõ lý do').slice(0, 200)}` }, { status: 502 })
  return NextResponse.json({ success: true, data: { url, goi_y: 'Từ giờ, công cụ "Tìm nhóm" sẽ không đọc được tin nữa vì Telegram chuyển sang gọi về ứng dụng.' } })
}
