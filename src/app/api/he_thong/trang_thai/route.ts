import { NextResponse } from 'next/server'
import { supabaseAdmin } from '@/lib/supabase/admin'
import { getAuth, can } from '@/lib/auth'
import { integrationChecks } from '@/lib/systemStatus'

export const dynamic = 'force-dynamic'

/** Trạng thái hệ thống cho trang Cài đặt hệ thống: tích hợp (không lộ giá trị), lần chạy gần nhất, ngưỡng duyệt. */
export async function GET() {
  const auth = await getAuth().catch(() => null)
  if (!auth) return NextResponse.json({ success: false, error: 'Chưa đăng nhập' }, { status: 401 })
  if (!can(auth, 'NGUOI_SU_DUNG', 'view')) return NextResponse.json({ success: false, error: 'Không có quyền' }, { status: 403 })

  const db = supabaseAdmin()
  const [{ data: sl }, { data: em }, { data: nguong }, { count: nguoi }] = await Promise.all([
    db.from('sao_luu').select('thoi_gian, loai, nguoi_tao').order('thoi_gian', { ascending: false }).limit(1),
    db.from('nhat_ky_email_canh_bao').select('ngay_gui, trang_thai').order('ngay_gui', { ascending: false }).limit(1),
    db.from('cau_hinh_he_thong').select('gia_tri, nguoi_sua, updated_at').eq('khoa', 'nguong_duyet_2_cap').maybeSingle(),
    db.from('users').select('id', { count: 'exact', head: true }),
  ])

  return NextResponse.json({
    success: true,
    data: {
      tich_hop: integrationChecks(process.env as Record<string, string | undefined>),
      lan_chay: {
        sao_luu: sl?.[0] ? { thoi_gian: sl[0].thoi_gian, loai: sl[0].loai, nguoi_tao: sl[0].nguoi_tao } : null,
        email_canh_bao: em?.[0] ? { ngay_gui: em[0].ngay_gui, trang_thai: em[0].trang_thai } : null,
      },
      nguong_duyet_2_cap: nguong ? { gia_tri: nguong.gia_tri, nguoi_sua: nguong.nguoi_sua, updated_at: nguong.updated_at } : null,
      so_nguoi_dung: nguoi ?? 0,
    },
  })
}
