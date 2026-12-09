'use client'

import { useEffect, useState } from 'react'
import { Loader2, X } from 'lucide-react'
import Portal from '@/components/Portal'

type Item = { loai: string; vai_tro: string; id: string; noi_dung: string | null; trang_thai: string | null; han: string | null }
type Opt = { value: string; label: string; off?: boolean }

const dmy = (iso: string | null) => (iso ? `${iso.slice(8, 10)}/${iso.slice(5, 7)}/${iso.slice(0, 4)}` : '')
const homNay = () => new Date(Date.now() + 7 * 36e5).toISOString().slice(0, 10)

async function goi(url: string, body?: unknown) {
  const r = await fetch(url, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body ?? {}) })
  const j = await r.json().catch(() => ({ success: false, error: 'Lỗi mạng' }))
  if (!j.success) throw new Error(j.error || 'Có lỗi xảy ra')
  return j.data
}

/** Cho nhân viên nghỉ việc: liệt kê việc đang giữ, chọn người nhận bàn giao, rồi chuyển trạng thái trong một lần lưu. */
export default function NghiViecDialog({ nv, onClose, onDone }: { nv: { id: string; ho_ten?: string }; onClose: () => void; onDone: (message: string) => void }) {
  const [items, setItems] = useState<Item[] | null>(null)
  const [staff, setStaff] = useState<Opt[]>([])
  const [nhan, setNhan] = useState('')
  const [ngay, setNgay] = useState(homNay())
  const [lyDo, setLyDo] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')

  useEffect(() => {
    let dead = false
    goi(`/api/nhan_vien/${nv.id}/ds_ban_giao`).then((d) => { if (!dead) setItems(d.items ?? []) }).catch((e) => !dead && setError(e.message))
    fetch('/api/nhan_vien?options=1').then((r) => r.json()).then((j) => { if (!dead) setStaff(((j?.data ?? []) as Opt[]).filter((o) => !o.off && o.value !== nv.id)) }).catch(() => {})
    return () => { dead = true }
  }, [nv.id])

  const can = !!items?.length
  const save = async () => {
    setError('')
    if (can && !nhan) return setError('Chọn người nhận bàn giao')
    if (!lyDo.trim()) return setError('Nhập lý do nghỉ việc')
    setBusy(true)
    try {
      const d = await goi(`/api/nhan_vien/${nv.id}/nghi_viec`, { id_nguoi_nhan: nhan || null, ngay, ly_do: lyDo })
      onDone(d?.message ?? 'Đã chuyển sang nghỉ việc')
    } catch (e: any) { setError(e.message); setBusy(false) }
  }

  return (
    <Portal>
      <div className="fixed inset-0 z-[90] flex items-center justify-center p-3 sm:p-6" role="dialog" aria-modal="true" aria-label="Cho nghỉ việc">
        <div className="absolute inset-0 bg-navy-950/50" onClick={onClose} />
        <div className="relative flex max-h-[92dvh] w-full max-w-3xl flex-col overflow-hidden rounded-2xl bg-white shadow-pop">
          <div className="flex items-center gap-3 bg-[#0b1b40] px-4 py-3 text-white">
            <div className="min-w-0 flex-1"><h2 className="truncate text-[17px] font-extrabold">Cho nghỉ việc · {nv.ho_ten ?? nv.id}</h2><div className="text-xs opacity-80">{nv.id}</div></div>
            <button onClick={onClose} aria-label="Đóng" className="grid h-9 w-9 place-items-center rounded-full bg-white/15 hover:bg-white/25"><X className="h-5 w-5" /></button>
          </div>
          <div className="min-h-0 flex-1 overflow-y-auto px-4 py-3">
            <p className="mb-3 rounded-lg border border-navy-200 border-l-4 border-l-[#e11d2e] bg-navy-50 px-3 py-2 text-[13px] text-ink-soft">
              Sau khi lưu, nhân viên bị ẩn khỏi danh bạ và mọi ô chọn người, tài khoản đăng nhập (nếu có) bị khóa và liên kết Telegram bị gỡ. Tên vẫn hiện trên dữ liệu cũ.
            </p>
            <h3 className="mb-1.5 text-[14px] font-extrabold text-navy-900">Việc cần bàn giao {items && `(${items.length})`}</h3>
            {!items && !error && <p className="py-6 text-center text-ink-mute"><Loader2 className="mr-2 inline h-4 w-4 animate-spin" />Đang kiểm tra…</p>}
            {items && !items.length && <p className="rounded-lg bg-green-50 px-3 py-2 text-[13px] font-semibold text-green-800">Không còn việc nào đang giữ, không cần bàn giao.</p>}
            {can && (
              <div className="max-h-[38vh] overflow-y-auto rounded-lg border border-navy-200">
                <table className="w-full text-[13px]">
                  <thead className="sticky top-0 bg-navy-50 text-left text-[12px] text-ink-soft">
                    <tr><th className="px-2 py-1.5">Loại</th><th className="px-2">Mã</th><th className="px-2">Nội dung</th><th className="px-2">Vai trò</th><th className="px-2">Trạng thái</th><th className="px-2">Hạn</th></tr>
                  </thead>
                  <tbody>{items!.map((it) => (
                    <tr key={`${it.loai}-${it.id}-${it.vai_tro}`} className="border-t border-navy-100">
                      <td className="px-2 py-1.5 whitespace-nowrap">{it.loai}</td><td className="px-2 font-bold">{it.id}</td>
                      <td className="px-2">{it.noi_dung}</td><td className="px-2 whitespace-nowrap">{it.vai_tro}</td>
                      <td className="px-2 whitespace-nowrap">{it.trang_thai ?? ''}</td><td className="px-2 whitespace-nowrap">{dmy(it.han)}</td>
                    </tr>))}
                  </tbody>
                </table>
              </div>
            )}
            <div className="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-2">
              {can && <label className="block sm:col-span-2"><span className="label">Người nhận bàn giao <b className="text-red-500">*</b></span>
                <select className="input" value={nhan} onChange={(e) => setNhan(e.target.value)}>
                  <option value="">— Chọn —</option>
                  {staff.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
                </select></label>}
              <label className="block"><span className="label">Ngày nghỉ việc</span><input type="date" className="input" value={ngay} onChange={(e) => setNgay(e.target.value)} /></label>
              <label className="block sm:col-span-2"><span className="label">Lý do <b className="text-red-500">*</b></span>
                <textarea className="input" rows={2} value={lyDo} onChange={(e) => setLyDo(e.target.value)} maxLength={500} /></label>
            </div>
            {error && <p role="alert" className="mt-3 rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-sm font-semibold text-red-700">{error}</p>}
          </div>
          <div className="flex justify-end gap-2 border-t border-navy-200 bg-navy-50 px-4 py-2.5">
            <button type="button" className="btn-secondary" onClick={onClose}>Hủy</button>
            <button type="button" className="btn-danger" disabled={busy || !items} onClick={save}>{busy ? <Loader2 className="h-4 w-4 animate-spin" /> : can ? 'Bàn giao & cho nghỉ việc' : 'Cho nghỉ việc'}</button>
          </div>
        </div>
      </div>
    </Portal>
  )
}
