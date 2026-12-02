import { NextResponse } from 'next/server'
import { getAuth } from '@/lib/auth'
import { supabaseAdmin } from '@/lib/supabase/admin'

export const runtime = 'nodejs'
export const dynamic = 'force-dynamic'
const fail = (error: string, status = 400) => NextResponse.json({ success: false, error }, { status })
const MAX = 200_000
const PATTERN = /^data:image\/(jpeg|png|webp);base64,[A-Za-z0-9+/=]+$/

/** Người dùng đang đăng nhập đổi ảnh đại diện của chính mình. */
export async function POST(req: Request) {
  const auth = await getAuth()
  if (!auth) return fail('Chưa đăng nhập', 401)
  const body = await req.json().catch(() => ({}))
  const image = typeof body.image === 'string' ? body.image : ''
  if (!image) return fail('Chưa chọn ảnh')
  if (image.length > MAX || !PATTERN.test(image)) return fail('Ảnh không hợp lệ hoặc quá lớn')
  const { error } = await supabaseAdmin().from('users').update({ anh_dai_dien: image, updated_at: new Date().toISOString() }).eq('id', auth.userId)
  if (error) return fail('Không lưu được ảnh', 500)
  return NextResponse.json({ success: true })
}

/** Xóa ảnh đại diện, quay lại chữ cái đầu tên. */
export async function DELETE() {
  const auth = await getAuth()
  if (!auth) return fail('Chưa đăng nhập', 401)
  const { error } = await supabaseAdmin().from('users').update({ anh_dai_dien: null, updated_at: new Date().toISOString() }).eq('id', auth.userId)
  if (error) return fail('Không xóa được ảnh', 500)
  return NextResponse.json({ success: true })
}
