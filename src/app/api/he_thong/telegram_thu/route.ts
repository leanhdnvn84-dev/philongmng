import { NextResponse } from 'next/server'
import 'server-only'
import { getAuth } from '@/lib/auth'
import { sendTelegram, escHtml } from '@/lib/telegram'

export const dynamic = 'force-dynamic'

/** Chỉ Super Admin. Gửi một tin thử vào nhóm để kiểm tra cấu hình Telegram. Không ghi dữ liệu. */
export async function POST() {
  const auth = await getAuth().catch(() => null)
  if (!auth) return NextResponse.json({ success: false, error: 'Chưa đăng nhập' }, { status: 401 })
  if (!auth.superAdmin) return NextResponse.json({ success: false, error: 'Chỉ Super Admin' }, { status: 403 })
  const when = new Intl.DateTimeFormat('vi-VN', { timeZone: 'Asia/Ho_Chi_Minh', hour: '2-digit', minute: '2-digit', day: '2-digit', month: '2-digit', year: 'numeric' }).format(new Date())
  const r = await sendTelegram(`✅ <b>Tin thử</b> từ hệ thống Phi Long\nGửi bởi ${escHtml(auth.name)} lúc ${escHtml(when)}. Bot đã kết nối được với nhóm.`)
  if (!r.ok) return NextResponse.json({ success: false, error: r.error }, { status: 502 })
  return NextResponse.json({ success: true })
}
