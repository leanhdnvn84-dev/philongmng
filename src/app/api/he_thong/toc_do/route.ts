import { NextRequest } from 'next/server'
import { getAuth } from '@/lib/auth'
import { fail, ok } from '@/lib/http'
import { supabaseAdmin } from '@/lib/supabase/admin'
import { docHet } from '@/lib/docHet'
import { locMau, tongHop } from '@/lib/tocDo'

/** Máy người dùng gửi mẫu đo (trang và API). Chỉ cần đăng nhập. */
export async function POST(req: NextRequest) {
  const auth = await getAuth().catch(() => null)
  if (!auth) return fail('Chưa đăng nhập', 401)
  const mau = locMau((await req.json().catch(() => null))?.mau)
  if (!mau.length) return ok()
  const db = supabaseAdmin()
  const { error } = await db.from('toc_do').insert(mau.map((m) => ({ ...m, user_id: auth.userId })))
  if (error) return fail('Lỗi cơ sở dữ liệu', 500)
  // giữ 14 ngày gần nhất (dọn thỉnh thoảng, không cần lịch chạy riêng)
  if (Math.random() < 0.05) await db.from('toc_do').delete().lt('luc', new Date(Date.now() - 14 * 864e5).toISOString())
  return ok()
}

/** Bảng tổng hợp cho trang Cài đặt: chỉ Super Admin. ?gio=24 (mặc định) hoặc 168 (7 ngày). */
export async function GET(req: NextRequest) {
  const auth = await getAuth().catch(() => null)
  if (!auth) return fail('Chưa đăng nhập', 401)
  if (!auth.superAdmin) return fail('Chỉ Super Admin xem được', 403)
  const gio = Math.min(336, Math.max(1, Number(req.nextUrl.searchParams.get('gio')) || 24))
  const tu = new Date(Date.now() - gio * 3600e3).toISOString()
  const rows = await docHet<{ loai: string; duong: string; ms: number; may_chu_ms: number | null; mang: string | null }>(
    () => supabaseAdmin().from('toc_do').select('loai, duong, ms, may_chu_ms, mang').gte('luc', tu).order('id'))
  const mang: Record<string, number> = {}
  for (const r of rows) { const k = r.mang || 'không rõ'; mang[k] = (mang[k] ?? 0) + 1 }
  return ok({ gio, so_mau: rows.length, mang, data: tongHop(rows) })
}
