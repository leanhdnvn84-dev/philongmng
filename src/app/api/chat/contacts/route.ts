import { NextResponse } from 'next/server'
import { GROUP, chatAuth, directory, summary } from '@/lib/chat'
import { supabaseAdmin } from '@/lib/supabase/admin'

export const dynamic = 'force-dynamic'
/** Quá khoảng này kể từ heartbeat cuối thì coi là ngoại tuyến (heartbeat gửi ~60 giây). */
const ONLINE_MS = 150_000

export async function GET() {
  const a = await chatAuth(); if (a instanceof NextResponse) return a
  const since = new Date(Date.now() - 86_400_000).toISOString()
  const [dir, conv, { data: hd }] = await Promise.all([
    directory(), summary(a.me),
    supabaseAdmin().from('hien_dien').select('user_key, last_seen').gte('last_seen', since),
  ])
  const seenAt = new Map((hd ?? []).map((r: any) => [r.user_key, r.last_seen as string]))
  const row = (key: string, name: string, role: string) => {
    const c = conv.get(key), seen = seenAt.get(key) ?? null
    return {
      key, name, role, unread: c?.unread ?? 0,
      online: !!seen && Date.now() - Date.parse(seen) < ONLINE_MS, seen,
      avatar: dir.photos.has(key) ? `/api/chat/avatar?k=${encodeURIComponent(key)}` : null,
      last: c ? { text: c.last.noi_dung, at: c.last.thoi_gian, mine: c.last.id_nguoi_gui === a.me, from: dir.names.get(c.last.id_nguoi_gui) ?? c.last.id_nguoi_gui } : null,
    }
  }
  const people = dir.contacts.filter((c) => c.key !== a.me).map((c) => row(c.key, c.name, c.role))
    .sort((x, y) => (y.last?.at ?? '').localeCompare(x.last?.at ?? '') || x.name.localeCompare(y.name, 'vi'))
  return NextResponse.json({ success: true, me: a.me, group: row(GROUP, 'Cả nhóm', 'Kênh chung'), data: people })
}
