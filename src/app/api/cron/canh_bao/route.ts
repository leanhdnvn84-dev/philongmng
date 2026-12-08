import { NextRequest, NextResponse } from 'next/server'
import { runAlerts } from '@/lib/alerts'
import { sendOverdueDigest } from '@/lib/telegramNotify'

export const dynamic = 'force-dynamic'
export const maxDuration = 60

/** Cron 08:00 (Việt Nam): gửi các email cảnh báo đang bật, rồi tóm tắt việc quá hạn lên Telegram (nếu đã cấu hình). */
export async function GET(req: NextRequest) {
  const secret = process.env.CRON_SECRET
  if (!secret || req.headers.get('authorization') !== `Bearer ${secret}`) return NextResponse.json({ success: false, error: 'Không hợp lệ' }, { status: 401 })
  const r = await runAlerts({ send: true })
  const telegram = await sendOverdueDigest()
  return NextResponse.json({ success: true, data: r, telegram })
}
