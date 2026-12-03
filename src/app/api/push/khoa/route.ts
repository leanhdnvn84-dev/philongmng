import { NextResponse } from 'next/server'
import { chatAuth } from '@/lib/chat'
import { pushConfigured } from '@/lib/push'

export const dynamic = 'force-dynamic'

/** Khóa công khai VAPID để trình duyệt đăng ký thông báo. */
export async function GET() {
  const a = await chatAuth(); if (a instanceof NextResponse) return a
  if (!pushConfigured()) return NextResponse.json({ success: false, error: 'Máy chủ chưa bật thông báo đẩy' }, { status: 503 })
  return NextResponse.json({ success: true, key: process.env.VAPID_PUBLIC_KEY })
}
