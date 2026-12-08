import { NextResponse } from 'next/server'
import 'server-only'
import { getAuth } from '@/lib/auth'
import { supabaseAdmin } from '@/lib/supabase/admin'
import { linkCode } from '@/lib/telegramCommands'

export const dynamic = 'force-dynamic'

const HET_PHUT = 10

/** Tạo mã 6 số để gõ /lienket MÃ trong nhóm Telegram. Mỗi tài khoản chỉ giữ một mã còn hiệu lực. */
export async function POST() {
  const auth = await getAuth().catch(() => null)
  if (!auth) return NextResponse.json({ success: false, error: 'Chưa đăng nhập' }, { status: 401 })
  const db = supabaseAdmin()
  await db.from('telegram_ma_lien_ket').delete().eq('user_id', auth.userId)
  const het = new Date(Date.now() + HET_PHUT * 60_000).toISOString()
  for (let i = 0; i < 5; i++) {
    const ma = linkCode(crypto.getRandomValues(new Uint8Array(4)))
    const { error } = await db.from('telegram_ma_lien_ket').insert({ ma, user_id: auth.userId, het_han: het })
    if (!error) return NextResponse.json({ success: true, data: { ma, het_han: het } })
  }
  return NextResponse.json({ success: false, error: 'Không tạo được mã, thử lại' }, { status: 500 })
}
