import { NextRequest, NextResponse } from 'next/server'
import { supabaseAdmin } from '@/lib/supabase/admin'
import { chatAuth } from '@/lib/chat'

export const dynamic = 'force-dynamic'
const fail = (error: string, status = 400) => NextResponse.json({ success: false, error }, { status })

/** Lưu đăng ký thông báo đẩy của thiết bị hiện tại cho người đang đăng nhập. */
export async function POST(req: NextRequest) {
  const a = await chatAuth(); if (a instanceof NextResponse) return a
  const body = await req.json().catch(() => null)
  const endpoint = String(body?.endpoint ?? ''), p256dh = String(body?.keys?.p256dh ?? ''), auth = String(body?.keys?.auth ?? '')
  if (!/^https:\/\/\S{8,2000}$/.test(endpoint) || p256dh.length < 20 || p256dh.length > 300 || auth.length < 8 || auth.length > 100)
    return fail('Đăng ký thông báo không hợp lệ')
  const { error } = await supabaseAdmin().from('push_dang_ky')
    .upsert({ endpoint, user_key: a.me, p256dh, auth_key: auth }, { onConflict: 'endpoint' })
  if (error) return fail('Không lưu được đăng ký', 500)
  return NextResponse.json({ success: true })
}

/** Hủy đăng ký thiết bị này (khi người dùng tắt thông báo). */
export async function DELETE(req: NextRequest) {
  const a = await chatAuth(); if (a instanceof NextResponse) return a
  const body = await req.json().catch(() => null)
  const endpoint = String(body?.endpoint ?? '')
  if (!endpoint) return fail('Thiếu thiết bị cần hủy')
  const { error } = await supabaseAdmin().from('push_dang_ky').delete().eq('endpoint', endpoint).eq('user_key', a.me)
  if (error) return fail('Không hủy được đăng ký', 500)
  return NextResponse.json({ success: true })
}
