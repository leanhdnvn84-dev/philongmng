import { redirect } from 'next/navigation'
import AccountPage from '@/components/AccountPage'
import { getAuth } from '@/lib/auth'

export const dynamic = 'force-dynamic'

export default async function Page({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const sp = await searchParams
  const auth = await getAuth()
  if (!auth) redirect('/login')
  return <AccountPage name={auth.name} email={auth.email} role={auth.roleName} mustChange={sp.bat_buoc === '1'} />
}
