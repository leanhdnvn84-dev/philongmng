import { NextRequest, NextResponse } from 'next/server'
import { supabaseAdmin } from '@/lib/supabase/admin'
import { GROUP, KEY, chatAuth, directory } from '@/lib/chat'
import { guiThongBaoDay } from '@/lib/push'

export const dynamic = 'force-dynamic'
const fail = (error: string, status = 400) => NextResponse.json({ success: false, error }, { status })

type Status = 'sent' | 'delivered' | 'seen'
/**
 * Trạng thái tin do mình gửi. Hội thoại riêng: "đã xem" khi người nhận đã mở hội thoại sau giờ gửi (chat_doc),
 * "đã nhận" khi người nhận còn hoạt động sau giờ gửi (hien_dien, ghi nhận lần cuối), còn lại là "đã gửi".
 * Kênh chung chỉ có "đã gửi".
 */
async function statusOf(withKey: string, me: string, msgs: { id: string; thoi_gian: string; id_nguoi_gui: string }[]) {
  const out = new Map<string, Status>()
  const mine = msgs.filter((m) => m.id_nguoi_gui === me)
  if (withKey === GROUP) { mine.forEach((m) => out.set(m.id, 'sent')); return out }
  if (!mine.length) return out
  const db = supabaseAdmin()
  const [{ data: rd }, { data: hd }] = await Promise.all([
    db.from('chat_doc').select('doc_den').eq('user_key', withKey).eq('conv', me).maybeSingle(),
    db.from('hien_dien').select('last_seen').eq('user_key', withKey).maybeSingle(),
  ])
  const readAt = rd?.doc_den ? Date.parse(rd.doc_den) : 0
  const activeAt = hd?.last_seen ? Date.parse(hd.last_seen) : 0
  for (const m of mine) {
    const t = Date.parse(m.thoi_gian)
    out.set(m.id, t <= readAt ? 'seen' : t <= activeAt ? 'delivered' : 'sent')
  }
  return out
}

export async function GET(req: NextRequest) {
  const a = await chatAuth(); if (a instanceof NextResponse) return a
  const url = new URL(req.url)
  const withKey = url.searchParams.get('with') ?? ''
  if (withKey !== GROUP && !KEY.test(withKey)) return fail('Cuộc trò chuyện không hợp lệ')
  const after = url.searchParams.get('after')
  const db = supabaseAdmin()
  let q = db.from('tin_nhan').select('id, thoi_gian, id_nguoi_gui, id_nguoi_nhan, noi_dung')
  q = withKey === GROUP ? q.eq('id_nguoi_nhan', GROUP)
    : q.or(`and(id_nguoi_gui.eq.${a.me},id_nguoi_nhan.eq.${withKey}),and(id_nguoi_gui.eq.${withKey},id_nguoi_nhan.eq.${a.me})`)
  if (after && !Number.isNaN(Date.parse(after))) q = q.gt('thoi_gian', after).order('thoi_gian', { ascending: true }).limit(200)
  else q = q.order('thoi_gian', { ascending: false }).limit(200)
  const { data, error } = await q
  if (error) return fail('Lỗi cơ sở dữ liệu', 500)
  const rows = (after ? data : (data ?? []).reverse()) ?? []
  const dir = await directory()
  if (url.searchParams.get('mark') === '1')
    await db.from('chat_doc').upsert({ user_key: a.me, conv: withKey, doc_den: new Date().toISOString() }, { onConflict: 'user_key,conv' })
  const st = await statusOf(withKey, a.me, rows)
  // lúc poll (có after): gửi lại trạng thái của tin mình gửi trong 24 giờ gần nhất để cập nhật "đã nhận/đã xem"
  let estado: { id: string; st: Status }[] | undefined
  if (after) {
    let rq = db.from('tin_nhan').select('id, thoi_gian, id_nguoi_gui').eq('id_nguoi_gui', a.me)
    rq = withKey === GROUP ? rq.eq('id_nguoi_nhan', GROUP) : rq.eq('id_nguoi_nhan', withKey)
    const { data: recent } = await rq.gte('thoi_gian', new Date(Date.now() - 86_400_000).toISOString()).order('thoi_gian', { ascending: false }).limit(200)
    estado = [...(await statusOf(withKey, a.me, (recent ?? []) as any[])).entries()].map(([id, s]) => ({ id, st: s }))
  }
  return NextResponse.json({
    success: true,
    data: rows.map((m: any) => ({
      id: m.id, at: m.thoi_gian, mine: m.id_nguoi_gui === a.me, from: dir.names.get(m.id_nguoi_gui) ?? m.id_nguoi_gui, text: m.noi_dung,
      ...(m.id_nguoi_gui === a.me ? { st: st.get(m.id) } : {}),
    })),
    ...(estado ? { estado } : {}),
  })
}

export async function POST(req: NextRequest) {
  const a = await chatAuth(); if (a instanceof NextResponse) return a
  const body = await req.json().catch(() => null)
  const to = String(body?.to ?? ''), text = String(body?.text ?? '').trim()
  if (!text) return fail('Nội dung trống')
  if (text.length > 2000) return fail('Tin nhắn tối đa 2000 ký tự')
  const dir = await directory()
  if (to !== GROUP && !dir.contacts.some((c) => c.key === to && c.key !== a.me)) return fail('Người nhận không hợp lệ')
  const { data, error } = await supabaseAdmin().from('tin_nhan').insert({ id_nguoi_gui: a.me, id_nguoi_nhan: to, noi_dung: text }).select('id, thoi_gian').single()
  if (error) return fail('Không gửi được tin nhắn', 500)
  await supabaseAdmin().from('chat_doc').upsert({ user_key: a.me, conv: to, doc_den: data.thoi_gian }, { onConflict: 'user_key,conv' })
  // thông báo đẩy cho người nhận đang không mở app (người đang online đã thấy tin trong app)
  const targets = (to === GROUP ? dir.contacts.map((c) => c.key) : [to]).filter((k) => k !== a.me)
  if (targets.length) {
    const { data: hd } = await supabaseAdmin().from('hien_dien').select('user_key').in('user_key', targets).gte('last_seen', new Date(Date.now() - 150_000).toISOString())
    const online = new Set((hd ?? []).map((r: any) => r.user_key))
    const sender = dir.names.get(a.me) ?? 'Tin nhắn mới'
    const preview = text.length > 120 ? text.slice(0, 119) + '…' : text
    await guiThongBaoDay(targets.filter((k) => !online.has(k)), {
      title: to === GROUP ? `${sender} · Cả nhóm` : sender, body: preview, url: '/chat', tag: `chat-${to === GROUP ? 'nhom' : a.me}`,
    })
  }
  return NextResponse.json({ success: true, id: data.id, at: data.thoi_gian })
}
