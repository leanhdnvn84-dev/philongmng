'use client'

import { useEffect, useRef, useState } from 'react'
import { xoaAnh } from '@/lib/anhNhanh'
import { useRouter } from 'next/navigation'
import { Eye, EyeOff, Loader2 } from 'lucide-react'
import Logo from '@/components/Logo'

export default function LoginPage() {
  const router = useRouter()
  const [account, setAccount] = useState('')
  const [password, setPassword] = useState('')
  const [show, setShow] = useState(false)
  const [remember, setRemember] = useState(true)
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  const [greet, setGreet] = useState('Xin chào')
  const [today, setToday] = useState('')
  const [clock, setClock] = useState('')
  const accRef = useRef<HTMLInputElement>(null)

  // điện thoại: không tự mở bàn phím, để thấy cả màn hình trước
  useEffect(() => { if (window.matchMedia('(min-width: 1024px)').matches) accRef.current?.focus() }, [])
  // dữ liệu xem nhanh của người dùng trước trên cùng máy: xóa trước khi đăng nhập người khác
  useEffect(() => { xoaAnh() }, [])

  useEffect(() => {
    const hour = Number(new Intl.DateTimeFormat('en-GB', { hour: 'numeric', timeZone: 'Asia/Ho_Chi_Minh' }).format(new Date()))
    setGreet(hour < 11 ? 'Xin chào buổi sáng' : hour < 14 ? 'Xin chào buổi trưa' : hour < 18 ? 'Xin chào buổi chiều' : 'Xin chào buổi tối')
    const f = (o: Intl.DateTimeFormatOptions) => new Intl.DateTimeFormat('vi-VN', { timeZone: 'Asia/Ho_Chi_Minh', ...o }).format(new Date())
    setToday(`${f({ weekday: 'long' })}, ngày ${f({ day: '2-digit' })} tháng ${f({ month: 'numeric' })} năm ${f({ year: 'numeric' })}`)
    const tick = () => setClock(new Intl.DateTimeFormat('vi-VN', { timeZone: 'Asia/Ho_Chi_Minh', hour: '2-digit', minute: '2-digit', second: '2-digit', hour12: false }).format(new Date()))
    tick()
    const t = setInterval(tick, 1000)
    return () => clearInterval(t)
  }, [])

  async function submit(e: React.FormEvent) {
    e.preventDefault()
    setBusy(true)
    setError('')
    const res = await fetch('/api/auth/login', {
      method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ identifier: account, password, remember }),
    }).catch(() => null)
    const j = await res?.json().catch(() => ({}))
    if (!res || !res.ok || !j?.success) {
      setError(!res ? 'Mất kết nối mạng, vui lòng thử lại' : j?.error || 'Tên đăng nhập / email hoặc mật khẩu không đúng')
      setBusy(false)
      return
    }
    router.replace((() => { const n = new URLSearchParams(window.location.search).get('next') ?? ''; return /^\/(?!\/)[^\\\s]*$/.test(n) ? n : '/' })())
    router.refresh()
  }

  // điện thoại: ô gạch chân, nút to sát đáy; máy tính (lg) giữ thẻ kính như cũ
  const inputCls = 'h-12 w-full rounded-none border-0 border-b border-white/35 bg-transparent px-0 text-[17px] text-white outline-none placeholder:text-[#8fa3c7] focus:border-[#ef4a4e] lg:mt-1.5 lg:h-[52px] lg:rounded-2xl lg:border lg:border-white/20 lg:bg-[#081226]/55 lg:px-4 lg:text-[16px] lg:focus:border-[#ff6a6f] lg:focus:ring-4 lg:focus:ring-[#ED3237]/25'
  const labelCls = 'block text-[12.5px] text-[#a9b8d6] lg:font-bold lg:text-[#c9d5ec]'

  return (
    <main className="relative flex min-h-[100dvh] flex-col overflow-hidden bg-[linear-gradient(180deg,#1b3360_0%,#13274a_35%,#0b1830_70%,#070f1f_100%)] px-5 pb-5 pt-[max(env(safe-area-inset-top),20px)] text-white lg:block lg:min-h-screen lg:bg-[linear-gradient(160deg,#0b1830_0%,#13274a_60%,#0b1830_100%)] lg:px-14 lg:py-12">
      <div aria-hidden className="pointer-events-none absolute -left-32 -top-36 hidden h-[560px] w-[560px] rounded-full bg-[#ED3237] opacity-35 blur-[120px] lg:block" />
      <div aria-hidden className="pointer-events-none absolute -bottom-40 -right-36 hidden h-[520px] w-[520px] rounded-full bg-blue-500 opacity-20 blur-[130px] lg:block" />
      <div aria-hidden className="pointer-events-none absolute inset-0 hidden bg-[linear-gradient(rgba(255,255,255,.04)_1px,transparent_1px),linear-gradient(90deg,rgba(255,255,255,.04)_1px,transparent_1px)] bg-[size:48px_48px] lg:block" />

      <div className="relative mx-auto flex w-full max-w-[1240px] flex-1 flex-col lg:grid lg:min-h-[calc(100vh-6rem)] lg:grid-cols-[minmax(0,1fr)_440px] lg:items-center lg:gap-16">
        {/* điện thoại: logo giữa màn hình */}
        <section className="flex flex-1 flex-col items-center justify-center py-10 text-center lg:hidden">
          <Logo variant="redwhite" height={52} />
          <p className="mt-4 text-[14px] text-[#a9b8d6]">{greet}</p>
        </section>

        {/* máy tính: lời chào, ngày giờ */}
        <section className="hidden lg:flex lg:flex-col lg:items-start lg:text-left">
          <div>
            <h1 className="bg-gradient-to-b from-white to-[#ffd9da] bg-clip-text font-soft text-[54px] font-extrabold leading-[1.12] tracking-[.005em] text-transparent drop-shadow-[0_4px_24px_rgba(255,138,142,.35)]">{greet}</h1>
            <p className="mt-3 text-[17px] font-semibold text-[#b3c0da] first-letter:uppercase">{today || '\u00a0'}</p>
            <p className="mt-1 text-[48px] font-extrabold tabular-nums leading-none tracking-wide" aria-label="Giờ hiện tại">{clock || '--:--:--'}</p>
          </div>
        </section>

        <div className="mx-auto w-full max-w-[440px]">
          <form onSubmit={submit} className="w-full lg:rounded-[28px] lg:border lg:border-white/20 lg:bg-white/[.08] lg:p-9 lg:shadow-[0_40px_90px_rgba(0,0,0,.45),inset_0_1px_0_rgba(255,255,255,.2)] lg:backdrop-blur-xl">
            <h2 className="hidden text-center text-[24px] font-black lg:block">Đăng nhập</h2>
            <p className="mb-6 mt-1 hidden text-center text-[13.5px] text-[#a9b8d6] lg:block">Dùng tên đăng nhập hoặc email được quản trị cấp</p>

            <label htmlFor="account" className={labelCls}>Tài khoản</label>
            <input id="account" ref={accRef} className={inputCls}
              placeholder="Tên đăng nhập hoặc email" required autoCapitalize="none" spellCheck={false} autoComplete="username" value={account} onChange={(e) => setAccount(e.target.value)} />

            <label htmlFor="password" className={`mt-6 lg:mt-4 ${labelCls}`}>Mật khẩu</label>
            <div className="relative lg:mt-1.5">
              <input id="password" className={`${inputCls} pr-12 lg:mt-0 lg:pr-12`}
                type={show ? 'text' : 'password'} placeholder="Nhập mật khẩu" required autoComplete="current-password" value={password} onChange={(e) => setPassword(e.target.value)} />
              <button type="button" onClick={() => setShow((v) => !v)} aria-label={show ? 'Ẩn mật khẩu' : 'Hiện mật khẩu'} aria-pressed={show}
                className="absolute right-0 top-1/2 grid h-10 w-10 -translate-y-1/2 place-items-center rounded-lg text-[#a9b8d6] hover:text-white lg:right-1.5">
                {show ? <EyeOff className="h-5 w-5" /> : <Eye className="h-5 w-5" />}
              </button>
            </div>

            <div className="mt-5 flex items-center justify-between gap-3 lg:mt-4 lg:block">
              <label className="flex items-center gap-2 text-[13.5px] text-[#c9d5ec]">
                <input type="checkbox" className="h-[18px] w-[18px] accent-[#ED3237]" checked={remember} onChange={(e) => setRemember(e.target.checked)} />
                <span>Ghi nhớ <span className="hidden lg:inline">đăng nhập </span>7 ngày</span>
              </label>
              <a href="/quen-mat-khau" className="text-[13.5px] font-semibold text-[#c9d5ec] lg:hidden">Quên mật khẩu?</a>
            </div>
            {error && <p role="alert" className="mt-4 rounded-xl bg-red-500/15 px-3.5 py-2.5 text-[13.5px] text-[#ffb4b7] ring-1 ring-red-400/40">{error}</p>}
            <button disabled={busy} className="mt-6 inline-flex h-14 w-full items-center justify-center rounded-2xl bg-gradient-to-b from-[#ef4a4e] to-[#d42a2f] text-[16px] font-extrabold uppercase tracking-[.06em] text-white shadow-[0_8px_24px_rgba(212,42,47,.35)] transition active:translate-y-px disabled:opacity-60 lg:mt-5 lg:h-[54px] lg:from-[#f5565b] lg:to-[#ED3237] lg:normal-case lg:tracking-normal lg:shadow-[0_14px_28px_rgba(237,50,55,.45),inset_0_1px_0_rgba(255,255,255,.35)]">
              {busy ? <Loader2 className="h-5 w-5 animate-spin" /> : 'Đăng nhập'}
            </button>
            <p className="mt-4 hidden text-center text-[13px] text-[#8fa3c7] lg:block"><a href="/quen-mat-khau" className="font-bold text-[#ffb4b7] underline-offset-2 hover:underline">Quên mật khẩu?</a> Nhận đường dẫn đặt lại qua email.</p>
            <p className="mt-4 text-center text-[12.5px] tabular-nums text-[#8fa3c7] first-letter:uppercase lg:hidden">{today ? `${today} · ${clock.slice(0, 5)}` : '\u00a0'}</p>
          </form>
        </div>
      </div>
      <div className="absolute left-10 top-8 hidden lg:block"><Logo variant="redwhite" height={48} /></div>
      <p className="relative mt-4 text-center text-[11.5px] text-[#6f83a8] lg:absolute lg:bottom-6 lg:right-10 lg:mt-0 lg:text-right lg:text-[12.5px] lg:text-[#8fa3c7]">Designed &amp; Developed by <b className="text-[#c9d5ec]">Phi Long Technology</b> © 2026</p>
    </main>
  )
}
