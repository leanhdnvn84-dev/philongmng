import { redirect } from 'next/navigation'
import WorkReport from '@/components/WorkReport'
import { getAuth, can } from '@/lib/auth'
import ReportTabs from '@/components/ReportTabs'
import { laQuanLy } from '@/lib/danhGia'

export const dynamic = 'force-dynamic'

export default async function Page() {
  const auth = await getAuth()
  if (!auth) redirect('/login')
  if (!can(auth, 'BAO_CAO', 'view') || !can(auth, 'CONG_VIEC', 'view')) return <p className="p-4 text-red-600">Bạn không có quyền xem mục này.</p>
  return (
    <>
      <ReportTabs active="/bao-cao-cong-viec" quanLy={laQuanLy(auth)} />
      <WorkReport />
    </>
  )
}
