import { NextResponse } from 'next/server'
import { dataDb } from '@/lib/dataDb'
import { getAuth, can } from '@/lib/auth'
import { todayVN } from '@/lib/crud'
import { tomTatTrangChu } from '@/lib/trangChu'

export const dynamic = 'force-dynamic'

/** Trang chủ điện thoại: việc của người đang đăng nhập hôm nay; chỉ đọc các module người đó được xem. */
export async function GET() {
  const auth = await getAuth().catch(() => null)
  if (!auth) return NextResponse.json({ success: false, error: 'Chưa đăng nhập' }, { status: 401 })
  const db = dataDb(), today = todayVN()
  const { data: me } = await db.from('users').select('id_nhan_vien').eq('id', auth.userId).maybeSingle()
  const nv = (me?.id_nhan_vien as string | null) ?? null
  const quyen = { viec: can(auth, 'CONG_VIEC', 'view'), baoTri: can(auth, 'BAO_TRI', 'view'), hangNgay: can(auth, 'CVHN', 'view'), deXuat: can(auth, 'DE_XUAT', 'view'), duyet: can(auth, 'DE_XUAT', 'approve') }
  const [viec, lich, hn, dx] = await Promise.all([
    quyen.viec && nv ? db.from('v_cong_viec').select('id,noi_dung,canh_bao,id_nguoi_thuc_hien,nguoi_lam_cung').neq('canh_bao', 'HOÀN THÀNH').limit(2000) : Promise.resolve({ data: [] }),
    quyen.baoTri && nv ? db.from('v_lich_bao_tri').select('id,ten_hang_muc,ten_khu_vuc,so_ngay_con_lai,canh_bao,id_nguoi_phu_trach').eq('id_nguoi_phu_trach', nv).limit(500) : Promise.resolve({ data: [] }),
    quyen.hangNgay && nv ? db.from('cong_viec_hang_ngay').select('trang_thai,id_nguoi_thuc_hien,nguoi_lam_cung').eq('ngay', today).limit(1000) : Promise.resolve({ data: [] }),
    quyen.duyet ? db.from('de_xuat').select('id', { count: 'exact', head: true }).in('trang_thai', auth.superAdmin ? ['Chờ duyệt', 'Chờ duyệt cấp 2'] : ['Chờ duyệt'])
      : quyen.deXuat && nv ? db.from('de_xuat').select('id', { count: 'exact', head: true }).eq('id_nguoi_de_xuat', nv).in('trang_thai', ['Chờ duyệt', 'Chờ duyệt cấp 2'])
      : Promise.resolve({ count: 0 }),
  ])
  const t = tomTatTrangChu(nv, (viec.data ?? []) as any[], (lich.data ?? []) as any[], (hn.data ?? []) as any[])
  return NextResponse.json({ success: true, ten: auth.name, coNhanVien: !!nv, quyen, ...t, deXuat: { soLuong: (dx as any).count ?? 0, choToiDuyet: quyen.duyet } })
}
