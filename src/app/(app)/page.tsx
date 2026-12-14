import { redirect } from 'next/navigation'
import TrangChu from '@/components/TrangChu'
import { getAuth } from '@/lib/auth'

export const dynamic = 'force-dynamic'

/** Trang chủ: máy tính mở "Lịch tổng"; điện thoại mở bảng việc của tôi (Lịch tổng ở /lich). */
export default async function Page() {
  const auth = await getAuth()
  if (!auth) redirect('/login')
  return <TrangChu />
}
