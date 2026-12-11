import { NextResponse } from 'next/server'
import { sysGuard } from '@/lib/sysGuard'
import { supabaseAdmin } from '@/lib/supabase/admin'
import { d1Binding, lanChepGanNhat } from '@/lib/d1Mirror'
import { d1Client } from '@/lib/dataDb'
import { doiChieuTruyVan } from '@/lib/d1DoiChieu'
import type { D1Db } from '@/lib/d1Query'

export const dynamic = 'force-dynamic'
export const maxDuration = 60

/** chạy cùng bộ truy vấn trên Supabase và D1 (chỉ đọc), báo truy vấn nào cho kết quả khác. Chỉ Super Admin. */
export async function POST() {
  const a = await sysGuard(true); if (a instanceof NextResponse) return a
  const db = await d1Binding()
  if (!db) return NextResponse.json({ success: false, error: 'Chưa gắn database D1 (binding "DB") cho worker' }, { status: 400 })
  try {
    const lan = await lanChepGanNhat(db)
    const kq = await doiChieuTruyVan(supabaseAdmin(), d1Client(db as unknown as D1Db, false), lan?.bat_dau ?? null)
    return NextResponse.json({ success: true, data: kq })
  } catch (e: any) {
    console.error('[d1 doi_chieu]', e)
    return NextResponse.json({ success: false, error: 'Không đối chiếu được: ' + String(e?.message ?? e).slice(0, 150) }, { status: 500 })
  }
}
