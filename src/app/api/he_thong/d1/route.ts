import { NextResponse } from 'next/server'
import { sysGuard } from '@/lib/sysGuard'
import { audit } from '@/lib/crud'
import { d1Binding, dongBoD1, lanChepGanNhat } from '@/lib/d1Mirror'

export const dynamic = 'force-dynamic'
export const maxDuration = 60

const CHUA_GAN = 'Chưa gắn database D1 (binding "DB") cho worker'

/** trạng thái bản sao D1: lần chép gần nhất */
export async function GET() {
  const a = await sysGuard(false); if (a instanceof NextResponse) return a
  const db = await d1Binding()
  if (!db) return NextResponse.json({ success: true, data: { gan: false, lan_chep: null }, canManage: a.superAdmin })
  return NextResponse.json({ success: true, data: { gan: true, lan_chep: await lanChepGanNhat(db) }, canManage: a.superAdmin })
}

/** chép ngay (chỉ Super Admin) */
export async function POST() {
  const a = await sysGuard(true); if (a instanceof NextResponse) return a
  const db = await d1Binding()
  if (!db) return NextResponse.json({ success: false, error: CHUA_GAN }, { status: 400 })
  try {
    const kq = await dongBoD1(db)
    await audit(a, 'd1', null, 'chep_sang_d1', { so_bang: kq.so_bang, so_dong: kq.so_dong, loi: Object.keys(kq.loi) })
    return NextResponse.json({ success: true, data: kq })
  } catch (e: any) {
    console.error('[d1]', e)
    return NextResponse.json({ success: false, error: 'Không chép được sang D1: ' + String(e?.message ?? e).slice(0, 150) }, { status: 500 })
  }
}
