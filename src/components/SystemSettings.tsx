'use client'
import { useEffect, useState } from 'react'
import { CheckCircle2, CircleAlert, Loader2 } from 'lucide-react'
import type { TelegramChat } from '@/lib/telegramChats'
import { LENH_TELEGRAM, TIN_TU_DONG, GHI_CHU_TELEGRAM } from '@/lib/telegramGuide'
import { soVN } from '@/lib/format'
import TocDoPanel from '@/components/TocDoPanel'

/** Cài đặt hệ thống (chỉ xem), gọn trong một màn hình. Khóa bí mật nhập trong Cloudflare, không hiện ở đây. */
type Check = { key: string; label: string; ok: boolean; cach_bat: string }
type Status = {
  tich_hop: Check[]
  lan_chay: { sao_luu: { thoi_gian: string; loai: string; nguoi_tao: string | null } | null; email_canh_bao: { ngay_gui: string; trang_thai: string } | null }
  nguong_duyet_2_cap: { gia_tri: string; nguoi_sua: string | null; updated_at: string | null } | null
  so_nguoi_dung: number
}

const dmyHm = (iso?: string | null) => {
  if (!iso) return '—'
  return new Intl.DateTimeFormat('vi-VN', { timeZone: 'Asia/Ho_Chi_Minh', day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit' }).format(new Date(iso))
}
const money = (s?: string | null) => soVN(Number(s ?? 0))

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
    <div className="mx-auto flex max-w-[1100px] flex-col gap-3 px-4 py-3 lg:h-full lg:px-5">
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <h1 className="text-[20px] font-black text-navy-900">Cài đặt hệ thống</h1>
        <span className="text-[12.5px] text-ink-soft">{chua === 0 ? 'Tất cả tích hợp đã cấu hình' : `${chua} tích hợp chưa cấu hình`} · chỉ xem · khóa nhập trong Cloudflare</span>
      </div>

      <div className="grid min-h-0 grid-cols-1 gap-3 md:grid-cols-2">
        <section className="rounded-xl border border-navy-200 bg-white p-3">
          <h2 className="mb-1.5 text-[12px] font-black uppercase tracking-wide text-[#c4121f]">Tích hợp</h2>
          <ul className="divide-y divide-navy-100">
            {d.tich_hop.map((c) => (
              <li key={c.key} className="flex items-start gap-2 py-1.5">
                {c.ok ? <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0 text-green-700" aria-label="Đã cấu hình" /> : <CircleAlert className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#c4121f]" aria-label="Chưa cấu hình" />}
                <div className="min-w-0 text-[13px]">
                  <div className="font-semibold text-navy-900">{c.label}</div>
                  {!c.ok && <div className="text-[12px] text-ink-soft">{c.cach_bat}</div>}
                </div>
              </li>
            ))}
          </ul>
        </section>

        <div className="flex flex-col gap-3">
          <section className="rounded-xl border border-navy-200 bg-white p-3">
            <h2 className="mb-1.5 text-[12px] font-black uppercase tracking-wide text-[#c4121f]">Lần chạy gần nhất</h2>
            <dl className="space-y-1 text-[13px]">
              <div className="flex justify-between gap-2"><dt className="text-ink-mute">Sao lưu</dt><dd className="text-right font-semibold text-navy-900">{d.lan_chay.sao_luu ? `${dmyHm(d.lan_chay.sao_luu.thoi_gian)} · ${d.lan_chay.sao_luu.loai}` : 'Chưa có'}</dd></div>
              <div className="flex justify-between gap-2"><dt className="text-ink-mute">Email cảnh báo</dt><dd className="text-right font-semibold text-navy-900">{d.lan_chay.email_canh_bao ? `${dmyHm(d.lan_chay.email_canh_bao.ngay_gui)} · ${d.lan_chay.email_canh_bao.trang_thai}` : 'Chưa có'}</dd></div>
              <div className="flex justify-between gap-2"><dt className="text-ink-mute">Số người dùng</dt><dd className="font-semibold text-navy-900">{d.so_nguoi_dung}</dd></div>
              <div className="flex justify-between gap-2"><dt className="text-ink-mute">Ngưỡng duyệt 2 cấp</dt><dd className="font-semibold text-navy-900">{d.nguong_duyet_2_cap ? `${money(d.nguong_duyet_2_cap.gia_tri)} đ` : 'Chưa đặt'}</dd></div>
            </dl>
          </section>

          <BanSaoD1 />
          <TelegramFinder />
          <TelegramLink />
        </div>
      </div>

      <TocDoPanel />

      <TelegramHuongDan />
    </div>
  )
}

type LanChepD1 = { bat_dau: string; ket_thuc: string; trang_thai: string; so_bang: number; so_dong: number; loi: Record<string, string>; cot_moi: Record<string, string[]>; khop: number | null; lech: Record<string, string>; bang_cu: Record<string, string> }

/** Bản sao Cloudflare D1: Supabase vẫn là dữ liệu chính, mỗi đêm 01:00 chép toàn bộ sang D1. */
function BanSaoD1() {
  const [d, setD] = useState<{ gan: boolean; lan_chep: LanChepD1 | null } | null>(null)
  const [admin, setAdmin] = useState(false)
  const [busy, setBusy] = useState(false)
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null)
  const tai = () => fetch('/api/he_thong/d1').then((r) => r.json()).then((j) => { if (j?.success) { setD(j.data); setAdmin(!!j.canManage) } }).catch(() => {})
  useEffect(() => { tai() }, [])
  async function chep() {
    setBusy(true); setMsg(null)
    try {
      const j = await fetch('/api/he_thong/d1', { method: 'POST' }).then((r) => r.json())
      if (j?.success) {
        const loi = Object.keys(j.data.loi ?? {}), lech = Object.keys(j.data.lech ?? {})
        setMsg({ ok: !loi.length && !lech.length, text: `Đã chép ${j.data.so_dong} dòng, ${j.data.so_bang} bảng · đối chiếu khớp ${j.data.khop}/${j.data.so_bang} bảng${lech.length ? ` · lệch: ${lech.join(', ')}` : ''}${loi.length ? ` · lỗi: ${loi.join(', ')}` : ''}` })
        tai()
      } else setMsg({ ok: false, text: j?.error || 'Không chép được' })
    } catch { setMsg({ ok: false, text: 'Mất kết nối' }) } finally { setBusy(false) }
  }
  const [dc, setDc] = useState<{ tong: number; khop: number; lech: { ten: string; chi_tiet: string }[]; moc?: string | null } | null>(null)
  async function doiChieu() {
    setBusy(true); setMsg(null); setDc(null)
    try {
      const j = await fetch('/api/he_thong/d1/doi_chieu', { method: 'POST' }).then((r) => r.json())
      if (j?.success) setDc(j.data); else setMsg({ ok: false, text: j?.error || 'Không đối chiếu được' })
    } catch { setMsg({ ok: false, text: 'Mất kết nối' }) } finally { setBusy(false) }
  }
  if (!d) return null
  const l = d.lan_chep, cotMoi = l ? Object.entries(l.cot_moi) : []
  return (
    <section className="rounded-xl border border-navy-200 bg-white p-3">
      <div className="mb-1.5 flex items-center justify-between gap-2">
        <h2 className="text-[12px] font-black uppercase tracking-wide text-[#c4121f]">Bản sao Cloudflare D1</h2>
        <div className="flex gap-1.5">
          {admin && d.gan && <button type="button" className="btn-secondary h-8 px-3 text-[13px]" disabled={busy} onClick={chep}>{busy ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : null}Chép ngay</button>}
          {admin && d.gan && l && <button type="button" className="btn-secondary h-8 px-3 text-[13px]" disabled={busy} onClick={doiChieu} title="Chạy cùng bộ truy vấn trên Supabase và D1 (chỉ đọc), so kết quả">Thử truy vấn</button>}
        </div>
      </div>
      {!d.gan ? <p className="text-[12px] text-ink-soft">Chưa gắn database D1 cho worker. Tạo D1 trong Cloudflare rồi gắn với tên biến <b>DB</b>.</p>
        : !l ? <p className="text-[12px] text-ink-soft">Chưa chép lần nào. Tự chép lúc 01:00 mỗi đêm, sau sao lưu.</p>
        : <p className="text-[13px]"><span className="font-semibold text-navy-900">{dmyHm(l.ket_thuc)} · {l.trang_thai}</span> <span className="text-ink-soft">· {l.so_dong} dòng, {l.so_bang} bảng</span></p>}
      {l && Object.keys(l.loi).length > 0 && <p className="mt-1 text-[12px] text-red-800">Lỗi: {Object.entries(l.loi).map(([t, e]) => `${t} (${e})`).join('; ')}</p>}
      {l && l.khop !== null && <p className={`mt-1 text-[12px] font-semibold ${Object.keys(l.lech).length ? 'text-red-800' : 'text-green-800'}`}>Đối chiếu từng dòng với Supabase: khớp {l.khop}/{l.so_bang} bảng{Object.keys(l.lech).length ? ` · lệch: ${Object.entries(l.lech).map(([t, e]) => `${t} (${e})`).join('; ')}` : ' (100%)'}</p>}
      {l && Object.keys(l.bang_cu).length > 0 && <p className="mt-1 text-[12px] text-ink-soft">Bảng có sẵn trên D1 khác cấu trúc, đã cất sang tên mới (không xóa): {Object.entries(l.bang_cu).map(([t, c]) => `${t} → ${c}`).join('; ')}</p>}
      {cotMoi.length > 0 && <p className="mt-1 text-[12px] text-ink-soft">Cột mới chưa chép: {cotMoi.map(([t, c]) => `${t}: ${c.join(', ')}`).join('; ')}</p>}
      {dc && <div className={`mt-2 rounded-lg border px-2.5 py-1.5 text-[12.5px] ${dc.lech.length ? 'border-amber-200 bg-amber-50 text-amber-900' : 'border-green-200 bg-green-50 text-green-800'}`}>
        <p className="font-semibold">Truy vấn trên D1 cho kết quả giống Supabase: {dc.khop}/{dc.tong}</p>
        {dc.moc && <p className="text-[12px] opacity-80">Bảng có giờ tạo: chỉ so dữ liệu tạo trước lần chép lúc {new Date(dc.moc).toLocaleString('vi-VN')}. Dữ liệu sửa sau lần chép vẫn có thể lệch, bấm Chép ngay rồi thử lại.</p>}
        {dc.lech.map((x) => <p key={x.ten} className="mt-0.5 break-words"><b>{x.ten}</b>: {x.chi_tiet}</p>)}
      </div>}
      {msg && <p role="status" className={`mt-2 rounded-lg border px-2.5 py-1.5 text-[12.5px] font-semibold ${msg.ok ? 'border-green-200 bg-green-50 text-green-800' : 'border-red-200 bg-red-50 text-red-800'}`}>{msg.text}</p>}
    </section>
  )
}

/** Công cụ đọc chat ID Telegram (chỉ Super Admin, chỉ đọc). Chạy khi bấm nút, không tự chạy. */
function TelegramFinder() {
  const [busy, setBusy] = useState(false)
  const [err, setErr] = useState('')
  const [chats, setChats] = useState<TelegramChat[] | null>(null)
  const [goi, setGoi] = useState('')
  const [bat, setBat] = useState('')
  async function batLenh() {
    setBusy(true); setErr(''); setBat('')
    try {
      const j = await fetch('/api/he_thong/telegram_webhook', { method: 'POST' }).then((r) => r.json())
      if (j?.success) setBat(j.data.goi_y); else setErr(j?.error || 'Không bật được')
    } catch { setErr('Mất kết nối') } finally { setBusy(false) }
  }
  async function tim() {
    setBusy(true); setErr(''); setChats(null)
    try {
      const j = await fetch('/api/he_thong/telegram_chat').then((r) => r.json())
      if (j?.success) { setChats(j.data.chats); setGoi(j.data.goi_y) } else setErr(j?.error || 'Không tải được')
    } catch { setErr('Mất kết nối') } finally { setBusy(false) }
  }
  const [thu, setThu] = useState<{ ok: boolean; text: string } | null>(null)
  const [dangGui, setDangGui] = useState(false)
  async function guiThu() {
    setDangGui(true); setThu(null)
    try {
      const r = await fetch('/api/he_thong/telegram_thu', { method: 'POST' })
      const j = await r.json().catch(() => null)
      setThu(j?.success ? { ok: true, text: 'Đã gửi tin thử vào nhóm.' } : { ok: false, text: j?.error || 'Không gửi được' })
    } catch { setThu({ ok: false, text: 'Mất kết nối' }) } finally { setDangGui(false) }
  }
  return (
    <section className="rounded-xl border border-navy-200 bg-white p-3">
      <div className="mb-1.5 flex items-center justify-between gap-2">
        <h2 className="text-[12px] font-black uppercase tracking-wide text-[#c4121f]">Telegram</h2>
        <div className="flex gap-1.5">
          <button type="button" className="btn-secondary h-8 px-3 text-[13px]" disabled={dangGui} onClick={guiThu}>{dangGui ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : null}Gửi tin thử</button>
          <button type="button" className="btn-secondary h-8 px-3 text-[13px]" disabled={busy} onClick={tim}>{busy ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : null}Tìm nhóm</button>
        </div>
      </div>
      {thu && <p role="status" className={`mb-2 rounded-lg border px-2.5 py-1.5 text-[12.5px] font-semibold ${thu.ok ? 'border-green-200 bg-green-50 text-green-800' : 'border-red-200 bg-red-50 text-red-800'}`}>{thu.text}</p>}
      <p className="text-[12px] text-ink-soft">Bot phải ở trong nhóm và đã có tin nhắn nhắc tên bot. Chỉ đọc.</p>
      {err && <p role="alert" className="mt-2 rounded-lg border border-red-200 bg-red-50 px-2.5 py-1.5 text-[12.5px] font-semibold text-red-800">{err}</p>}
      {chats && chats.length > 0 && (
        <ul className="mt-2 divide-y divide-navy-100">
          {chats.map((c) => <li key={c.id} className="flex items-center justify-between gap-2 py-1 text-[13px]"><span className="truncate font-semibold text-navy-900">{c.title}</span><code className="shrink-0 rounded bg-navy-50 px-1.5 py-0.5 text-[12.5px]">{c.id}</code></li>)}
        </ul>
      )}
      {goi && <p className="mt-2 text-[12px] text-ink-soft">{goi}</p>}
      <div className="mt-2 flex items-center justify-between gap-2 border-t border-navy-100 pt-2">
        <span className="text-[12px] text-ink-soft">Lệnh trong nhóm: /lienket, /tiendo, /hoanthanh</span>
        <button type="button" className="btn-secondary h-8 px-3 text-[13px]" disabled={busy} onClick={batLenh}>Bật lệnh Telegram</button>
      </div>
      {bat && <p className="mt-2 text-[12px] text-ink-soft">{bat}</p>}
    </section>
  )
}

/** Liên kết tài khoản của tôi với Telegram: tạo mã 6 số rồi gõ /lienket MÃ trong nhóm. */
function TelegramLink() {
  const [busy, setBusy] = useState(false)
  const [err, setErr] = useState('')
  const [ma, setMa] = useState<{ ma: string; het_han: string } | null>(null)
  async function tao() {
    setBusy(true); setErr('')
    try {
      const j = await fetch('/api/he_thong/telegram_lien_ket', { method: 'POST' }).then((r) => r.json())
      if (j?.success) setMa(j.data); else setErr(j?.error || 'Không tạo được mã')
    } catch { setErr('Mất kết nối') } finally { setBusy(false) }
  }
  return (
    <section className="rounded-xl border border-navy-200 bg-white p-3">
      <div className="mb-1.5 flex items-center justify-between gap-2">
        <h2 className="text-[12px] font-black uppercase tracking-wide text-[#c4121f]">Liên kết Telegram của tôi</h2>
        <button type="button" className="btn-secondary h-8 px-3 text-[13px]" disabled={busy} onClick={tao}>Tạo mã</button>
      </div>
      <p className="text-[12px] text-ink-soft">Gõ <b>/lienket MÃ</b> trong nhóm trong 10 phút. Sau đó dùng <b>/tiendo MÃ_CV nội dung</b> hoặc <b>/hoanthanh MÃ_CV</b>.</p>
      {err && <p role="alert" className="mt-2 rounded-lg border border-red-200 bg-red-50 px-2.5 py-1.5 text-[12.5px] font-semibold text-red-800">{err}</p>}
      {ma && <p className="mt-2 text-[13px]">Mã của bạn: <code className="rounded bg-navy-50 px-2 py-0.5 text-[15px] font-bold">{ma.ma}</code> <span className="text-ink-soft">· hết hạn {dmyHm(ma.het_han)}</span></p>}
    </section>
  )
}

/** Hướng dẫn lệnh Telegram. Lấy từ lib/telegramGuide.ts: cập nhật ở đó khi thêm hoặc đổi lệnh. */
function TelegramHuongDan() {
  return (
    <details className="rounded-xl border border-navy-200 bg-white p-3">
      <summary className="cursor-pointer text-[12px] font-black uppercase tracking-wide text-[#c4121f]">Hướng dẫn lệnh Telegram</summary>
      <div className="mt-2 grid grid-cols-1 gap-3 md:grid-cols-2">
        <div>
          <h3 className="mb-1 text-[12.5px] font-bold text-navy-900">Lệnh gõ trong nhóm</h3>
          <ul className="divide-y divide-navy-100">
            {LENH_TELEGRAM.map((l) => (
              <li key={l.lenh} className="py-1.5 text-[12.5px]">
                <code className="rounded bg-navy-50 px-1.5 py-0.5 font-semibold">{l.cu_phap}</code>
                <div className="mt-0.5 text-ink-soft">{l.mo_ta} <span className="text-ink-mute">Quyền: {l.quyen}.</span></div>
              </li>
            ))}
          </ul>
        </div>
        <div className="flex flex-col gap-3">
          <div>
            <h3 className="mb-1 text-[12.5px] font-bold text-navy-900">Tin tự động gửi vào nhóm</h3>
            <ul className="list-disc space-y-0.5 pl-4 text-[12.5px] text-ink-soft">
              {TIN_TU_DONG.map((t) => <li key={t}>{t}</li>)}
            </ul>
          </div>
          <div>
            <h3 className="mb-1 text-[12.5px] font-bold text-navy-900">Lưu ý</h3>
            <ul className="list-disc space-y-0.5 pl-4 text-[12.5px] text-ink-soft">
              {GHI_CHU_TELEGRAM.map((t) => <li key={t}>{t}</li>)}
            </ul>
          </div>
        </div>
      </div>
    </details>
  )
}
