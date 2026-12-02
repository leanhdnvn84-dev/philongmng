import { redirect } from 'next/navigation'
import AccountPage from '@/components/AccountPage'
import { getAuth } from '@/lib/auth'
import { supabaseAdmin } from '@/lib/supabase/admin'

export const dynamic = 'force-dynamic'

export default async function Page({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const sp = await searchParams
  const auth = await getAuth()
  if (!auth) redirect('/login')
  const { data: me } = await supabaseAdmin().from('users').select('anh_dai_dien').eq('id', auth.userId).maybeSingle()
  return <AccountPage name={auth.name} email={auth.email} role={auth.roleName} avatar={me?.anh_dai_dien ?? null} mustChange={sp.bat_buoc === '1'} />
}
