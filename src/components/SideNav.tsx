'use client'

// Sidebar trái trên máy tính (từ 1024px): menu nhiều cấp dạng accordion, thu gọn chỉ còn icon, nhớ trạng thái theo máy.
// Điện thoại vẫn dùng thanh menu dưới đáy trong TopNav.
import Link from 'next/link'
import { usePathname, useRouter, useSearchParams } from 'next/navigation'
import { useEffect, useState } from 'react'
import { Boxes, Building2, CalendarDays, ChevronDown, ClipboardCheck, FileText, FolderOpen, KeyRound, LogOut, Settings2, Wrench, type LucideIcon } from 'lucide-react'
import Logo from '@/components/Logo'
import { META, type NavGroup } from '@/components/TopNav'
import { useSideThu } from '@/lib/dock'
import { supabaseBrowser } from '@/lib/supabase/browser'

const NHOM: Record<string, LucideIcon> = {
  'Công việc': ClipboardCheck, 'Bảo trì': Wrench, 'Đề xuất': FileText, 'Thiết bị & kho': Boxes, 'Cho thuê': Building2, 'Hệ thống': Settings2,
}
const KEY_MO = 'pl_side_mo'

export default function SideNav({ groups, name, role, avatar = null }: { groups: NavGroup[]; name: string; role: string; avatar?: string | null }) {
  const pathname = usePathname()
  const search = useSearchParams()
  const router = useRouter()
  const [thu, setThu] = useSideThu()
  const [mo, setMo] = useState<string[]>([])
  const here = decodeURIComponent(pathname + (search.toString() ? '?' + search.toString() : ''))
  const isActive = (href: string) => here === decodeURIComponent(href)
  const nhomDangXem = groups.find((g) => g.items.some((i) => isActive(i.href)))?.group

  // nhóm đã mở được nhớ theo máy; nhóm chứa trang đang xem luôn mở
  useEffect(() => { try { const v = JSON.parse(localStorage.getItem(KEY_MO) ?? '[]'); if (Array.isArray(v)) setMo(v.filter((x) => typeof x === 'string')) } catch { /* ignore */ } }, [])
  const luuMo = (v: string[]) => { setMo(v); try { localStorage.setItem(KEY_MO, JSON.stringify(v)) } catch { /* ignore */ } }
  const batNhom = (g: string) => {
    if (thu) { setThu(false); if (!mo.includes(g)) luuMo([...mo, g]); return }
    const dangMo = mo.includes(g) || (g === nhomDangXem && !mo.includes(`-${g}`))
    luuMo(dangMo ? [...mo.filter((x) => x !== g), ...(g === nhomDangXem ? [`-${g}`] : [])] : [...mo.filter((x) => x !== `-${g}`), g])
  }
  const laMo = (g: string) => mo.includes(g) || (g === nhomDangXem && !mo.includes(`-${g}`))
  const initials = name.split(/\s+/).filter(Boolean).slice(-2).map((w) => w[0]).join('').toUpperCase()

  async function logout() {
    await supabaseBrowser().auth.signOut()
    router.replace('/login'); router.refresh()
  }

  const muc = (on: boolean) => `group/m flex items-center gap-3 rounded-[10px] transition-colors ${thu ? 'h-11 justify-center' : 'h-10 px-3'} ${on ? 'bg-[#e11d2e] text-white shadow-[0_3px_0_#8f0f1b]' : 'text-[#c3cee3] hover:bg-white/[.07] hover:text-white'}`

  return (
    <aside aria-label="Menu chính" className={`print:hidden hidden lg:flex h-screen sticky top-0 shrink-0 flex-col bg-[#0b1830] text-white transition-[width] duration-200 ${thu ? 'w-[76px]' : 'w-[260px]'}`}>
      <Link href="/" aria-label="Lịch tổng" className={`flex h-[62px] shrink-0 items-center border-b border-white/10 ${thu ? 'justify-center px-2' : 'px-5'}`}>
        {thu ? <span className="grid h-10 w-10 place-items-center rounded-xl bg-[#e11d2e] text-[15px] font-black shadow-[0_3px_0_#8f0f1b]">PL</span> : <Logo variant="white" height={38} />}
      </Link>

      <nav className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-3 py-3 [scrollbar-color:rgba(255,255,255,.18)_transparent] [scrollbar-width:thin]">
        <Link href="/" title={thu ? 'Lịch tổng' : undefined} aria-current={pathname === '/' ? 'page' : undefined} className={muc(pathname === '/')}>
          <CalendarDays className="h-[19px] w-[19px] shrink-0" strokeWidth={1.9} />{!thu && <span className="truncate text-[13.5px] font-semibold">Lịch tổng</span>}
        </Link>
        {groups.map((g, gi) => {
          const Icon = NHOM[g.group] ?? FolderOpen
          const open = !thu && laMo(g.group), dang = g.group === nhomDangXem
          return (
            <div key={g.group} className="mt-1">
              {/* nhãn phần: chỉ ở nhóm nghiệp vụ đầu tiên và trước Hệ thống */}
              {!thu && (gi === 0 || g.group === 'Hệ thống') && <div className="px-3 pb-1 pt-3 text-[10.5px] font-extrabold uppercase tracking-[.08em] text-[#6f81a6]">{g.group === 'Hệ thống' ? 'Quản trị' : 'Nghiệp vụ'}</div>}
              <button type="button" onClick={() => batNhom(g.group)} aria-expanded={open} title={thu ? g.group : undefined}
                className={`flex w-full items-center gap-3 rounded-[10px] text-left transition-colors ${thu ? 'h-11 justify-center' : 'h-10 px-3'} ${dang ? 'text-white' : 'text-[#c3cee3] hover:bg-white/[.07] hover:text-white'} ${thu && dang ? 'bg-white/10' : ''}`}>
                <Icon className={`h-[19px] w-[19px] shrink-0 ${dang ? 'text-[#ff5a5f]' : ''}`} strokeWidth={1.9} />
                {!thu && (<><span className="flex-1 truncate text-[13.5px] font-bold">{g.group}</span>
                  <span className="rounded-full bg-white/10 px-1.5 text-[11px] font-bold text-[#9fb0cf]">{g.items.length}</span>
                  <ChevronDown className={`h-4 w-4 shrink-0 text-[#6f81a6] transition-transform duration-200 ${open ? 'rotate-180' : ''}`} /></>)}
              </button>
              {open && (
                <div className="mb-1 ml-[21px] mt-0.5 space-y-0.5 border-l border-white/10 pl-2.5">
                  {g.items.map((i) => {
                    const [MIcon] = META[i.label] ?? [FolderOpen]
                    const on = isActive(i.href)
                    return (
                      <Link key={i.href} href={i.href} aria-current={on ? 'page' : undefined} className={`flex h-9 items-center gap-2.5 rounded-lg px-2.5 text-[13px] transition-colors ${on ? 'bg-[#e11d2e] font-bold text-white shadow-[0_2px_0_#8f0f1b]' : 'font-medium text-[#a9b6cf] hover:bg-white/[.07] hover:text-white'}`}>
                        <MIcon className="h-4 w-4 shrink-0 opacity-90" strokeWidth={1.9} /><span className="truncate">{i.label}</span>
                      </Link>
                    )
                  })}
                </div>
              )}
            </div>
          )
        })}
      </nav>

      <div className={`shrink-0 border-t border-white/10 p-3 ${thu ? 'space-y-2' : ''}`}>
        <div className={`flex items-center gap-2.5 ${thu ? 'flex-col' : ''}`}>
          <Link href="/tai-khoan" title="Tài khoản & đổi mật khẩu" className="grid h-10 w-10 shrink-0 place-items-center overflow-hidden rounded-full bg-white text-[12px] font-black text-navy-900 ring-2 ring-white/20">
            {avatar ? <img src={avatar} alt="" className="h-full w-full object-cover" /> : (initials || 'U')}
          </Link>
          {!thu && <Link href="/tai-khoan" className="min-w-0 flex-1 leading-tight hover:opacity-90"><span className="block truncate text-[13px] font-extrabold">{name}</span><span className="block truncate text-[11.5px] text-[#9fb0cf]">{role}</span></Link>}
          {!thu && <Link href="/tai-khoan" aria-label="Tài khoản & đổi mật khẩu" title="Tài khoản & đổi mật khẩu" className="grid h-9 w-9 shrink-0 place-items-center rounded-lg text-[#9fb0cf] hover:bg-white/10 hover:text-white"><KeyRound className="h-4 w-4" /></Link>}
          <button type="button" onClick={logout} aria-label="Đăng xuất" title="Đăng xuất" className="grid h-9 w-9 shrink-0 place-items-center rounded-lg text-[#ff8a8f] hover:bg-[#e11d2e] hover:text-white"><LogOut className="h-4 w-4" /></button>
        </div>
      </div>
    </aside>
  )
}
