import { NextRequest } from 'next/server'
import { guard, ok, fail } from '@/lib/http'
import { dataDb } from '@/lib/dataDb'
import { aiConfigured, docChungTu } from '@/lib/ai'
import { layAnh } from '@/lib/aiAnh'
import { audit } from '@/lib/crud'

export const dynamic = 'force-dynamic'
export const maxDuration = 120

/** "Đọc từ ảnh" trong form đề xuất: trả các dòng đọc được để người dùng xem lại. Không lưu gì. */
export async function POST(req: NextRequest) {
  const g = await guard('de_xuat', 'create'); if (g instanceof Response) return g
  if (!aiConfigured()) return fail('Chưa bật AI: quản trị viên cần đặt khóa ANTHROPIC_API_KEY trong Cloudflare', 503)
  const form = await req.formData().catch(() => null)
  if (!form) return fail('Dữ liệu không hợp lệ')
  const anh = await layAnh(form, 'anh', 4)
  if (typeof anh === 'string') return fail(anh)
  if (!anh.length) return fail('Chưa chọn ảnh')
  const { data: vt } = await dataDb().from('vat_tu').select('id, ten_vat_tu, dvt').limit(3000)
  try {
    const kq = await docChungTu(anh, ((vt ?? []) as any[]).map((v) => ({ id: v.id, ten: v.ten_vat_tu, dvt: v.dvt ?? null })))
    await audit(g.auth, 'de_xuat', null, 'ai_doc_anh', { so_anh: anh.length, so_dong: kq.dong.length })
    return ok({ data: kq })
  } catch (e: any) { return fail(e.message || 'AI không đọc được ảnh', 502) }
}
