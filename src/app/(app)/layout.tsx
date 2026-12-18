import { Suspense } from 'react'
import { redirect } from 'next/navigation'
import TopNav, { NavGroup } from '@/components/TopNav'
import SideNav from '@/components/SideNav'
import DoTocDo from '@/components/DoTocDo'
import { getAuth, can } from '@/lib/auth'
import { NAV } from '@/lib/resources'
import { supabaseServer } from '@/lib/supabase/server'
import { supabaseAdmin } from '@/lib/supabase/admin'
import AccountPage from '@/components/AccountPage'
import Presence from '@/components/Presence'

export const dynamic = 'force-dynamic'

export default async function AppLayout({ children }: { children: React.ReactNode }) {
  const auth = await getAuth()
  if (!auth) redirect('/login?error=no-access')

  // a password given by an administrator must be replaced first: every page shows the change-password form until it is
  const sb = await supabaseServer()
  const { data: cl } = await sb.auth.getClaims().catch(() => ({ data: null }))
  // the token can still carry the flag right after the change: ask the auth server only when it is set
  const mustChange = (cl?.claims?.user_metadata as any)?.doi_mat_khau === true && (await sb.auth.getUser().catch(() => ({ data: { user: null } }))).data.user?.user_metadata?.doi_mat_khau === true

  const { data: me } = await supabaseAdmin().from('users').select('anh_dai_dien').eq('id', auth.userId).maybeSingle()
  const avatar: string | null = me?.anh_dai_dien ?? null

  // nhóm Hệ thống (gồm cả danh mục dùng chung) chỉ hiện trên menu cho Super Admin
  const groups: NavGroup[] = NAV
    .filter((g) => g.parent !== 'Hệ thống' || auth.superAdmin)
    .map((g) => ({ group: g.group, parent: g.parent, items: g.items.filter((i) => i.module === '*' || can(auth, i.module, 'view')).map(({ label, href }) => ({ label, href })) }))
    .filter((g) => g.items.length)

  return (
    <div className="min-h-screen w-full max-w-[100vw] overflow-x-clip lg:h-screen lg:overflow-hidden lg:flex print:block print:h-auto print:overflow-visible">
      <Presence />
      {/* máy tính: sidebar trái; điện thoại: menu dưới đáy trong TopNav */}
      <Suspense fallback={<div className="hidden lg:block w-[260px] shrink-0 bg-[#0b1830]" />}>
        <SideNav groups={groups} name={auth.name} role={auth.roleName} avatar={avatar} />
      </Suspense>
      <div className="min-h-screen lg:min-h-0 lg:h-screen min-w-0 flex-1 flex flex-col print:h-auto">
      <Suspense fallback={<div className="h-16 bg-navy-900" />}>
        <TopNav groups={groups} name={auth.name} role={auth.roleName} avatar={avatar} />
        <DoTocDo />
      </Suspense>
      <main className="flex-1 lg:min-h-0 w-full flex flex-col pb-[calc(64px+env(safe-area-inset-bottom))] lg:pb-0 print:pb-0">{mustChange ? <AccountPage name={auth.name} email={auth.email} role={auth.roleName} avatar={avatar} mustChange /> : children}</main>
      <footer className="hidden shrink-0 lg:flex flex-wrap items-center justify-between gap-x-4 gap-y-0.5 px-4 lg:px-5 py-1.5 bg-white border-t border-navy-200 text-[12px] text-ink-mute print:hidden">
        <span>© Phi Long Technology · Hệ thống quản lý vận hành tòa nhà</span>
        <span>Người dùng: <b className="text-navy-800">{auth.name}</b> · {auth.roleName}</span>
      </footer>
      </div>
    </div>
  )
}
