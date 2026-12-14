import { NextRequest, NextResponse } from 'next/server'
import { fail } from '@/lib/http'
import { GET as docDanhSach } from '../[resource]/route'
import { GOP_TOI_DA, tenGop } from '@/lib/gopDuong'

/**
 * Gộp nhiều lần đọc danh sách vào một yêu cầu: trang danh sách cần danh sách + các ô đếm cùng lúc,
 * mỗi lần đi về mạng di động tốn 100–300 ms. Mỗi URL vẫn chạy đúng route /api/<danh sách> (kiểm tra quyền như gọi riêng).
 */
export async function POST(req: NextRequest) {
  const t0 = Date.now()
  const body = await req.json().catch(() => null)
  const urls: unknown = body?.urls
  if (!Array.isArray(urls) || !urls.length || urls.length > GOP_TOI_DA) return fail('Yêu cầu không hợp lệ')
  const data = await Promise.all(urls.map(async (u) => {
    const ten = tenGop(u)
    if (!ten) return { status: 400, body: { success: false, error: 'Đường dẫn không hợp lệ' } }
    try {
      const r = await docDanhSach(new NextRequest(new URL(u as string, req.url), { headers: req.headers }), { params: Promise.resolve({ resource: ten }) })
      return { status: r.status, body: await r.json() }
    } catch (e) {
      console.error('[gop]', e)
      return { status: 500, body: { success: false, error: 'Lỗi máy chủ' } }
    }
  }))
  return NextResponse.json({ success: true, data }, { headers: { 'Server-Timing': `app;dur=${Date.now() - t0}` } })
}
