import { NextRequest, NextResponse } from 'next/server'
import { chatAuth, directory } from '@/lib/chat'

export const dynamic = 'force-dynamic'

/** Ảnh đại diện của một người trong danh bạ chat. Chỉ người đã đăng nhập mới xem được. */
export async function GET(req: NextRequest) {
  const a = await chatAuth(); if (a instanceof NextResponse) return a
  const key = new URL(req.url).searchParams.get('k') ?? ''
  const data = (await directory()).photos.get(key)
  const m = data?.match(/^data:(image\/(?:jpeg|png|webp));base64,(.+)$/)
  if (!m) return new NextResponse('Không có ảnh', { status: 404 })
  const bin = Uint8Array.from(atob(m[2]), (c) => c.charCodeAt(0))
  return new NextResponse(bin, { headers: { 'Content-Type': m[1], 'Cache-Control': 'private, max-age=300' } })
}
