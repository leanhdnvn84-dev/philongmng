import { NextRequest, NextResponse } from 'next/server'
import { runAlerts } from '@/lib/alerts'
import { sendMorningSummary } from '@/lib/telegramNotify'

export const dynamic = 'force-dynamic'
export const maxDuration = 60

/** Cron 08:00 (Việt Nam): gửi các email cảnh báo đang bật, rồi tóm tắt buổi sáng lên Telegram (quá hạn, đến hạn hôm nay, sắp đến hạn; nếu đã cấu hình). */
export async function GET(req: NextRequest) {
  const secret = process.env.CRON_SECRET
  if (!secret || req.headers.get('authorization') !== `Bearer ${secret}`) return NextResponse.json({ success: false, error: 'Không hợp lệ' }, { status: 401 })
  const r = await runAlerts({ send: true })
  const telegram = await sendMorningSummary()
  return NextResponse.json({ success: true, data: r, telegram })
}
