import { NextRequest, NextResponse } from 'next/server'
import { createBackup } from '@/lib/backup'
import { buildV27Workbook } from '@/lib/v27Export'
import { driveConfigured, saveBackupToDrive } from '@/lib/driveUpload'
import { saveSummary, scanAll } from '@/lib/dataMaint'
import { d1Binding, dongBoD1 } from '@/lib/d1Mirror'

export const dynamic = 'force-dynamic'
export const maxDuration = 60

/** Vercel Cron (01:00 Việt Nam): daily automatic backup. */
export async function GET(req: NextRequest) {
  const secret = process.env.CRON_SECRET
  if (!secret || req.headers.get('authorization') !== `Bearer ${secret}`) return NextResponse.json({ success: false, error: 'Không hợp lệ' }, { status: 401 })
  try {
    const b = await createBackup('Hệ thống', 'TU_DONG', 'Sao lưu tự động hằng ngày')
    // also keep a V27-shaped Excel copy outside the database; a Drive problem must not fail the backup itself
    let v27: string | null = null
    if (driveConfigured()) {
      try { const w = await buildV27Workbook(); await saveBackupToDrive(w.name, 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet', w.buffer); v27 = w.name }
      catch (e: any) { console.error('[cron v27]', e); v27 = 'LỖI: ' + String(e.message ?? e).slice(0, 120) }
    }
    // nightly data-maintenance scan: the bell shows what needs fixing the next morning
    let scan: unknown = null
    try { scan = await saveSummary(await scanAll()) } catch (e: any) { console.error('[cron scan]', e); scan = 'LỖI: ' + String(e.message ?? e).slice(0, 120) }
    // bản sao D1: chép sau khi sao lưu xong; lỗi ở đây không làm hỏng sao lưu
    let d1: unknown = 'chưa gắn D1'
    try { const db = await d1Binding(); if (db) { const k = await dongBoD1(db); d1 = { so_bang: k.so_bang, so_dong: k.so_dong, loi: k.loi, cot_moi: k.cot_moi } } }
    catch (e: any) { console.error('[cron d1]', e); d1 = 'LỖI: ' + String(e.message ?? e).slice(0, 120) }
    return NextResponse.json({ success: true, data: b, v27, scan, d1 })
  } catch (e: any) { return NextResponse.json({ success: false, error: e.message }, { status: 500 }) }
}
