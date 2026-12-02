import { NextResponse } from 'next/server'
import { supabaseAdmin } from '@/lib/supabase/admin'
import { chatAuth } from '@/lib/chat'

export const dynamic = 'force-dynamic'

/** Ghi nhận người dùng đang hoạt động (app đang mở, tab đang hiển thị). Gọi khoảng mỗi 60 giây. */
export async function POST() {
  const a = await chatAuth(); if (a instanceof NextResponse) return a
  const { error } = await supabaseAdmin().from('hien_dien').upsert({ user_key: a.me, last_seen: new Date().toISOString() }, { onConflict: 'user_key' })
  if (error) return NextResponse.json({ success: false, error: 'Không ghi được trạng thái' }, { status: 500 })
  return NextResponse.json({ success: true })
}
