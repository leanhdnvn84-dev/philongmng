'use client'

// Sidebar trái trên máy tính (từ 1024px): menu nhiều cấp dạng accordion, thu gọn chỉ còn icon, nhớ trạng thái theo máy.
// Điện thoại vẫn dùng thanh menu dưới đáy trong TopNav.
import Link from 'next/link'
import { usePathname, useRouter, useSearchParams } from 'next/navigation'
import { useEffect, useRef, useState } from 'react'
import { ScrollText, Boxes, Building2, CalendarDays, ChevronDown, ClipboardCheck, FileText, Gauge, FolderCog, FolderOpen, ShieldCheck, KeyRound, LogOut, Settings2, Wrench, type LucideIcon } from 'lucide-react'
import Logo from '@/components/Logo'
import { META, type NavGroup } from '@/components/TopNav'
import { useSideThu } from '@/lib/dock'
import { supabaseBrowser } from '@/lib/supabase/browser'

const NHOM: Record<string, LucideIcon> = {
  'Công việc': ClipboardCheck, 'Bảo trì': Wrench, 'Đề xuất': FileText, 'Thiết bị & kho': Boxes, 'Cho thuê': Building2, 'Vận hành': Gauge, 'Văn bản': ScrollText, 'Hệ thống': Settings2, 'Quản trị': ShieldCheck, 'Danh mục': FolderCog,
}
const KEY_MO = 'pl_side_mo'
const TU_AN_MS = 30_000 // không dùng menu 30 giây thì tự thu gọn còn icon

type Muc = { cha: null; g: NavGroup } | { cha: string; con: NavGroup[] }

export default function SideNav({ groups, name, role, avatar = null }: { groups: NavGroup[]; name: string; role: string; avatar?: string | null }) {
  const pathname = usePathname()
  const search = useSearchParams()
  const router = useRouter()
  const [thu, setThu] = useSideThu()
  const [mo, setMo] = useState<string[]>([])
  const here = decodeURIComponent(pathname + (search.toString() ? '?' + search.toString() : ''))
  const isActive = (href: string) => here === decodeURIComponent(href)
  const gDangXem = groups.find((g) => g.items.some((i) => isActive(i.href)))
  const dangXem = (k: string) => !!gDangXem && (gDangXem.group === k || gDangXem.parent === k || `${gDangXem.parent}/${gDangXem.group}` === k)
  // nhóm có cùng nhóm cha gom lại thành một mục cha nhiều cấp
  const muc: Muc[] = []
  for (const g of groups) {
    if (!g.parent) { muc.push({ cha: null, g }); continue }
    const c = muc.find((m) => m.cha === g.parent) as { cha: string; con: NavGroup[] } | undefined
    if (c) c.con.push(g); else muc.push({ cha: g.parent, con: [g] })
  }
  const aside = useRef<HTMLElement>(null)
  // tự thu gọn: hẹn 30 giây, mọi thao tác trên menu hẹn lại từ đầu; con trỏ đang nằm trên menu thì không thu
  useEffect(() => {
    if (thu) return
    const el = aside.current; if (!el) return
    let t: ReturnType<typeof setTimeout> | undefined
    let tren = false
    const hen = () => { clearTimeout(t); if (!tren) t = setTimeout(() => setThu(true), TU_AN_MS) }
    const vao = () => { tren = true; clearTimeout(t) }
    const ra = () => { tren = false; hen() }
    el.addEventListener('pointerenter', vao); el.addEventListener('pointerleave', ra)
    el.addEventListener('focusin', hen); el.addEventListener('keydown', hen)
    hen()
    return () => { clearTimeout(t); el.removeEventListener('pointerenter', vao); el.removeEventListener('pointerleave', ra); el.removeEventListener('focusin', hen); el.removeEventListener('keydown', hen) }
  }, [thu, setThu])

  // nhóm đã mở được nhớ theo máy; nhóm chứa trang đang xem luôn mở
  useEffect(() => { try { const v = JSON.parse(localStorage.getItem(KEY_MO) ?? '[]'); if (Array.isArray(v)) setMo(v.filter((x) => typeof x === 'string')) } catch { /* ignore */ } }, [])
  const luuMo = (v: string[]) => { setMo(v); try { localStorage.setItem(KEY_MO, JSON.stringify(v)) } catch { /* ignore */ } }
  const batNhom = (g: string) => {
    if (thu) { setThu(false); if (!mo.includes(g)) luuMo([...mo, g]); return }
    luuMo(laMo(g) ? [...mo.filter((x) => x !== g), ...(dangXem(g) ? [`-${g}`] : [])] : [...mo.filter((x) => x !== `-${g}`), g])
  }
  const laMo = (g: string) => mo.includes(g) || (dangXem(g) && !mo.includes(`-${g}`))
  const initials = name.split(/\s+/).filter(Boolean).slice(-2).map((w) => w[0]).join('').toUpperCase()

  async function logout() {
    await supabaseBrowser().auth.signOut()
    router.replace('/login'); router.refresh()
  }

  const cls = (on: boolean) => `group/m flex items-center gap-3 rounded-[10px] transition-colors ${thu ? 'h-11 justify-center' : 'h-10 px-3'} ${on ? 'bg-[#e11d2e] text-white shadow-[0_3px_0_#8f0f1b]' : 'text-[#c3cee3] hover:bg-white/[.07] hover:text-white'}`

  return (
    <aside ref={aside} aria-label="Menu chính" className={`print:hidden hidden lg:flex h-screen sticky top-0 shrink-0 flex-col bg-[#0b1830] text-white transition-[width] duration-200 ${thu ? 'w-[76px]' : 'w-[260px]'}`}>
      <Link href="/" aria-label="Lịch tổng" className={`flex h-[62px] shrink-0 items-center border-b border-white/10 ${thu ? 'justify-center px-2' : 'px-5'}`}>
        {thu ? <span className="grid h-10 w-10 place-items-center rounded-xl bg-[#e11d2e] text-[15px] font-black shadow-[0_3px_0_#8f0f1b]">PL</span> : <Logo variant="white" height={38} />}
      </Link>

      <nav className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-3 py-3 [scrollbar-color:rgba(255,255,255,.18)_transparent] [scrollbar-width:thin]">
        <Link href="/" title={thu ? 'Lịch tổng' : undefined} aria-current={pathname === '/' ? 'page' : undefined} className={cls(pathname === '/')}>
          <CalendarDays className="h-[19px] w-[19px] shrink-0" strokeWidth={1.9} />{!thu && <span className="truncate text-[13.5px] font-semibold">Lịch tổng</span>}
        </Link>
        {muc.map((m, mi) => {
          const ten = 'g' in m ? m.g.group : m.cha
          const Icon = NHOM[ten] ?? FolderOpen
          const open = !thu && laMo(ten), dang = dangXem(ten)
          const so = 'g' in m ? m.g.items.length : m.con.reduce((n, g) => n + g.items.length, 0)
          return (
            <div key={ten} className="mt-1">
              {/* nhãn phần: nhóm nghiệp vụ đầu tiên và trước Hệ thống */}
              {!thu && (mi === 0 || m.cha === 'Hệ thống') && <div className="px-3 pb-1 pt-3 text-[10.5px] font-extrabold uppercase tracking-[.08em] text-[#6f81a6]">{m.cha === 'Hệ thống' ? 'Quản trị hệ thống' : 'Nghiệp vụ'}</div>}
              <button type="button" onClick={() => batNhom(ten)} aria-expanded={open} title={thu ? ten : undefined}
                className={`flex w-full items-center gap-3 rounded-[10px] text-left transition-colors ${thu ? 'h-11 justify-center' : 'h-10 px-3'} ${dang ? 'text-white' : 'text-[#c3cee3] hover:bg-white/[.07] hover:text-white'} ${thu && dang ? 'bg-white/10' : ''}`}>
                <Icon className={`h-[19px] w-[19px] shrink-0 ${dang ? 'text-[#ff5a5f]' : ''}`} strokeWidth={1.9} />
                {!thu && (<><span className="flex-1 truncate text-[13.5px] font-bold">{ten}</span>
                  <span className="rounded-full bg-white/10 px-1.5 text-[11px] font-bold text-[#9fb0cf]">{so}</span>
                  <ChevronDown className={`h-4 w-4 shrink-0 text-[#6f81a6] transition-transform duration-200 ${open ? 'rotate-180' : ''}`} /></>)}
              </button>
              {open && ('con' in m
                ? <div className="mb-1 ml-[21px] mt-0.5 space-y-0.5 border-l border-white/10 pl-2.5">
                    {m.con.map((g) => {
                      const k = `${m.cha}/${g.group}`, mo2 = laMo(k), on2 = dangXem(k)
                      const CIcon = NHOM[g.group] ?? FolderOpen
                      return (
                        <div key={k}>
                          <button type="button" onClick={() => batNhom(k)} aria-expanded={mo2}
                            className={`flex h-9 w-full items-center gap-2.5 rounded-lg px-2.5 text-left text-[13px] font-bold transition-colors ${on2 ? 'text-white' : 'text-[#c3cee3] hover:bg-white/[.07] hover:text-white'}`}>
                            <CIcon className={`h-4 w-4 shrink-0 ${on2 ? 'text-[#ff5a5f]' : ''}`} strokeWidth={1.9} />
                            <span className="flex-1 truncate">{g.group}</span>
                            <span className="text-[11px] font-bold text-[#6f81a6]">{g.items.length}</span>
                            <ChevronDown className={`h-3.5 w-3.5 shrink-0 text-[#6f81a6] transition-transform duration-200 ${mo2 ? 'rotate-180' : ''}`} />
                          </button>
                          {mo2 && <div className="mb-1 ml-[9px] space-y-0.5 border-l border-white/10 pl-1.5">{g.items.map((i) => <MucCon key={i.href} i={i} on={isActive(i.href)} />)}</div>}
                        </div>
                      )
                    })}
                  </div>
                : <div className="mb-1 ml-[21px] mt-0.5 space-y-0.5 border-l border-white/10 pl-2.5">{m.g.items.map((i) => <MucCon key={i.href} i={i} on={isActive(i.href)} />)}</div>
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

function MucCon({ i, on }: { i: { label: string; href: string }; on: boolean }) {
  const [MIcon] = META[i.label] ?? [FolderOpen]
  return (
    <Link href={i.href} aria-current={on ? 'page' : undefined} className={`flex h-9 items-center gap-2.5 rounded-lg px-2.5 text-[13px] transition-colors ${on ? 'bg-[#e11d2e] font-bold text-white shadow-[0_2px_0_#8f0f1b]' : 'font-medium text-[#a9b6cf] hover:bg-white/[.07] hover:text-white'}`}>
      <MIcon className="h-4 w-4 shrink-0 opacity-90" strokeWidth={1.9} /><span className="truncate">{i.label}</span>
    </Link>
  )
}
