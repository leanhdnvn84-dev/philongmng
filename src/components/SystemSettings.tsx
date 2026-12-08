'use client'
import { useEffect, useState } from 'react'
import { CheckCircle2, CircleAlert, Loader2 } from 'lucide-react'
import type { TelegramChat } from '@/lib/telegramChats'

/** Cài đặt hệ thống (chỉ xem): trạng thái tích hợp, lần chạy gần nhất, ngưỡng duyệt. Khóa bí mật nhập trong Cloudflare, không hiện ở đây. */
type Check = { key: string; label: string; ok: boolean; cach_bat: string }
type Status = {
  tich_hop: Check[]
  lan_chay: { sao_luu: { thoi_gian: string; loai: string; nguoi_tao: string | null } | null; email_canh_bao: { ngay_gui: string; trang_thai: string } | null }
  nguong_duyet_2_cap: { gia_tri: string; nguoi_sua: string | null; updated_at: string | null } | null
  so_nguoi_dung: number
}

const dmyHm = (iso?: string | null) => {
  if (!iso) return '—'
  const d = new Date(iso)
  return new Intl.DateTimeFormat('vi-VN', { timeZone: 'Asia/Ho_Chi_Minh', day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit' }).format(d)
}
const money = (s?: string | null) => new Intl.NumberFormat('vi-VN').format(Number(s ?? 0))

export default function SystemSettings() {
  const [d, setD] = useState<Status | null>(null)
  const [err, setErr] = useState('')
  useEffect(() => {
    let dead = false
    fetch('/api/he_thong/trang_thai').then((r) => r.json()).then((j) => { if (dead) return; if (j?.success) setD(j.data); else setErr(j?.error || 'Không tải được') }).catch(() => !dead && setErr('Mất kết nối'))
    return () => { dead = true }
  }, [])

  if (err) return <p role="alert" className="m-4 rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-[13px] font-semibold text-red-800">{err}</p>
  if (!d) return <p className="py-16 text-center text-ink-mute"><Loader2 className="mr-2 inline h-4 w-4 animate-spin" />Đang tải…</p>

  const chua = d.tich_hop.filter((c) => !c.ok).length
  return (
    <div className="mx-auto max-w-[900px] space-y-4 px-4 py-4 lg:px-5">
      <div>
        <div className="text-[12.5px] text-ink-mute">Hệ thống / <b className="text-navy-800">Cài đặt hệ thống</b></div>
        <h1 className="text-[22px] font-black text-navy-900">Cài đặt hệ thống</h1>
        <p className="text-[13px] text-ink-soft">{chua === 0 ? 'Tất cả tích hợp đã được cấu hình.' : `${chua} tích hợp chưa được cấu hình.`} Đây là trang chỉ xem. Khóa bí mật nhập trong Cloudflare Dashboard.</p>
      </div>

      <section className="rounded-xl border border-navy-200 bg-white p-4">
        <h2 className="mb-3 text-[13px] font-black uppercase tracking-wide text-[#c4121f]">Tích hợp</h2>
        <ul className="divide-y divide-navy-100">
          {d.tich_hop.map((c) => (
            <li key={c.key} className="flex items-start gap-3 py-2.5">
              {c.ok ? <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-green-700" aria-label="Đã cấu hình" /> : <CircleAlert className="mt-0.5 h-4 w-4 shrink-0 text-[#c4121f]" aria-label="Chưa cấu hình" />}
              <div className="min-w-0">
                <div className="text-[14px] font-semibold text-navy-900">{c.label}</div>
                <div className="text-[12.5px] text-ink-soft">{c.ok ? 'Đã cấu hình' : `Chưa cấu hình · ${c.cach_bat}`}</div>
              </div>
            </li>
          ))}
        </ul>
      </section>

      <section className="rounded-xl border border-navy-200 bg-white p-4">
        <h2 className="mb-3 text-[13px] font-black uppercase tracking-wide text-[#c4121f]">Lần chạy gần nhất</h2>
        <dl className="grid grid-cols-1 gap-3 text-[13.5px] sm:grid-cols-2">
          <div><dt className="text-ink-mute">Sao lưu</dt><dd className="font-semibold text-navy-900">{d.lan_chay.sao_luu ? `${dmyHm(d.lan_chay.sao_luu.thoi_gian)} · ${d.lan_chay.sao_luu.loai}` : 'Chưa có'}</dd></div>
          <div><dt className="text-ink-mute">Email cảnh báo</dt><dd className="font-semibold text-navy-900">{d.lan_chay.email_canh_bao ? `${dmyHm(d.lan_chay.email_canh_bao.ngay_gui)} · ${d.lan_chay.email_canh_bao.trang_thai}` : 'Chưa có'}</dd></div>
          <div><dt className="text-ink-mute">Số người dùng</dt><dd className="font-semibold text-navy-900">{d.so_nguoi_dung}</dd></div>
        </dl>
      </section>

      <section className="rounded-xl border border-navy-200 bg-white p-4">
        <h2 className="mb-3 text-[13px] font-black uppercase tracking-wide text-[#c4121f]">Tham số</h2>
        <div className="text-[13.5px]">
          <div className="text-ink-mute">Ngưỡng duyệt 2 cấp</div>
          <div className="font-black text-navy-900">{d.nguong_duyet_2_cap ? `${money(d.nguong_duyet_2_cap.gia_tri)} đ` : 'Chưa đặt (0 = tắt)'}</div>
          {d.nguong_duyet_2_cap?.nguoi_sua && <div className="text-[12px] text-ink-mute">Sửa bởi {d.nguong_duyet_2_cap.nguoi_sua} · {dmyHm(d.nguong_duyet_2_cap.updated_at)}</div>}
          <div className="mt-1 text-[12px] text-ink-soft">Đổi ngưỡng trong màn hình Đề xuất (chỉ Super Admin).</div>
        </div>
      </section>

      <TelegramFinder />
    </div>
  )
}

/** Công cụ đọc chat ID Telegram (chỉ Super Admin, chỉ đọc). Chạy khi bấm nút, không tự chạy. */
function TelegramFinder() {
  const [busy, setBusy] = useState(false)
  const [err, setErr] = useState('')
  const [chats, setChats] = useState<TelegramChat[] | null>(null)
  const [goi, setGoi] = useState('')
  async function tim() {
    setBusy(true); setErr(''); setChats(null)
    try {
      const j = await fetch('/api/he_thong/telegram_chat').then((r) => r.json())
      if (j?.success) { setChats(j.data.chats); setGoi(j.data.goi_y) } else setErr(j?.error || 'Không tải được')
    } catch { setErr('Mất kết nối') } finally { setBusy(false) }
  }
  return (
    <section className="rounded-xl border border-navy-200 bg-white p-4">
      <h2 className="mb-2 text-[13px] font-black uppercase tracking-wide text-[#c4121f]">Tìm chat ID Telegram</h2>
      <p className="mb-3 text-[12.5px] text-ink-soft">Bot phải đã ở trong nhóm, và có ít nhất một tin nhắn có nhắc tên bot. Công cụ chỉ đọc, không gửi hay xóa gì.</p>
      <button type="button" className="btn-secondary h-9" disabled={busy} onClick={tim}>{busy ? <Loader2 className="h-4 w-4 animate-spin" /> : null}Tìm nhóm</button>
      {err && <p role="alert" className="mt-3 rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-[13px] font-semibold text-red-800">{err}</p>}
      {chats && chats.length > 0 && (
        <ul className="mt-3 divide-y divide-navy-100">
          {chats.map((c) => <li key={c.id} className="flex flex-wrap items-center justify-between gap-2 py-2 text-[13.5px]"><span className="font-semibold text-navy-900">{c.title}</span><code className="rounded bg-navy-50 px-2 py-0.5 text-[13px]">{c.id}</code></li>)}
        </ul>
      )}
      {goi && <p className="mt-3 text-[12.5px] text-ink-soft">{goi}</p>}
    </section>
  )
}
