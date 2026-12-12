import { redirect } from 'next/navigation'
import DanhGiaKyThuat from '@/components/DanhGiaKyThuat'
import { getAuth } from '@/lib/auth'
import ReportTabs from '@/components/ReportTabs'
import { laQuanLy } from '@/lib/danhGia'

export const dynamic = 'force-dynamic'

export default async function Page() {
  const auth = await getAuth()
  if (!auth) redirect('/login')
  if (!laQuanLy(auth)) return <p className="p-4 text-red-600">Chỉ Super Admin và Quản lý được xem đánh giá kỹ thuật.</p>
  return (
    <>
      <ReportTabs active="/danh-gia-ky-thuat" quanLy />
      <DanhGiaKyThuat />
    </>
  )
}
