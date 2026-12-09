import { NextRequest, NextResponse } from 'next/server'
import 'server-only'
import { isValidWebhookSecret } from '@/lib/telegramCommands'
import { handleUpdate } from '@/lib/telegramBot'

export const dynamic = 'force-dynamic'

/** Telegram gọi vào đây khi có tin hoặc bấm nút. Chỉ nhận khi đúng bí mật webhook. */
export async function POST(req: NextRequest) {
  if (!isValidWebhookSecret(req.headers.get('x-telegram-bot-api-secret-token'), process.env.TELEGRAM_WEBHOOK_SECRET)) {
    return NextResponse.json({ success: false, error: 'Không hợp lệ' }, { status: 401 })
  }
  const update = await req.json().catch(() => null)
  if (update) await handleUpdate(update)
  return NextResponse.json({ ok: true })
}
