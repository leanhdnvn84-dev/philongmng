import { redirect } from 'next/navigation'
import MasterCalendar from '@/components/MasterCalendar'
import { getAuth } from '@/lib/auth'

export const dynamic = 'force-dynamic'

/** Lịch tổng (điện thoại vào từ trang chủ; máy tính vẫn mở ở "/"). */
export default async function Page() {
  const auth = await getAuth()
  if (!auth) redirect('/login')
  return <MasterCalendar />
}
