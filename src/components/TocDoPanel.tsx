'use client'
import { useEffect, useState } from 'react'
import { Loader2 } from 'lucide-react'
import type { DongTongHop } from '@/lib/tocDo'

/** Tốc độ đo trên máy người dùng (chỉ Super Admin thấy): mỗi trang / API có trung vị, p90 và phần thời gian ở server. */
type Kq = { gio: number; so_mau: number; mang: Record<string, number>; data: DongTongHop[] }
const TEN_TRANG: Record<string, string> = { '/': 'Trang chủ' }
const ms = (v: number | null) => (v == null ? '—' : v >= 1000 ? `${(v / 1000).toFixed(1)} s` : `${v} ms`)
const mau = (v: number | null) => (v == null ? '' : v >= 2000 ? 'text-red-700 font-bold' : v >= 800 ? 'text-amber-700 font-bold' : 'text-green-700')

export default function TocDoPanel() {
  const [gio, setGio] = useState(24)
  const [d, setD] = useState<Kq | null>(null)
  const [an, setAn] = useState(false)
  const [busy, setBusy] = useState(true)
  useEffect(() => {
    let dead = false
    setBusy(true)
    fetch(`/api/he_thong/toc_do?gio=${gio}`).then((r) => { if (r.status === 403 || r.status === 401) { setAn(true); return null } return r.json() })
      .then((j) => { if (!dead && j?.success) setD(j) }).catch(() => {}).finally(() => !dead && setBusy(false))
    return () => { dead = true }
  }, [gio])
  if (an) return null
  const dong = (d?.data ?? []).slice(0, 25)
  return (
    <section className="rounded-xl border border-navy-200 bg-white p-3">
      <div className="mb-1.5 flex flex-wrap items-center justify-between gap-2">
        <h2 className="text-[12px] font-black uppercase tracking-wide text-[#c4121f]">Tốc độ (đo trên máy người dùng)</h2>
        <div role="tablist" aria-label="Khoảng thời gian" className="flex gap-1">
          {[[24, '24 giờ'], [168, '7 ngày']].map(([g, t]) => (
            <button key={g} role="tab" aria-selected={gio === g} onClick={() => setGio(g as number)}
              className={`h-7 rounded-md px-2.5 text-[12px] font-bold ${gio === g ? 'bg-navy-900 text-white' : 'bg-navy-100 text-navy-700'}`}>{t}</button>
          ))}
        </div>
      </div>
      {busy && !d ? <p className="py-4 text-center text-[13px] text-ink-mute"><Loader2 className="mr-1.5 inline h-4 w-4 animate-spin" />Đang tải…</p>
        : !d?.so_mau ? <p className="py-3 text-[13px] text-ink-mute">Chưa có số đo. Số đo được ghi khi mọi người dùng ứng dụng, xem lại sau ít phút.</p>
        : <>
          <p className="mb-2 text-[12.5px] text-ink-soft">
            {d.so_mau.toLocaleString('vi-VN')} lần đo · mạng: {Object.entries(d.mang).sort((a, b) => b[1] - a[1]).map(([k, v]) => `${k} ${v}`).join(', ')}.
            {' '}<b>Trung vị</b> là mức thường gặp, <b>p90</b> là 10% lần chậm nhất, <b>server</b> là phần xử lý trên máy chủ (còn lại là đường truyền).
          </p>
          <div className="overflow-x-auto">
            <table className="w-full min-w-[520px] text-[13px]">
              <thead><tr className="border-b border-navy-200 text-left text-[12px] text-ink-mute">
                <th className="py-1 pr-2 font-semibold">Trang / API</th><th className="px-2 text-right font-semibold">Số lần</th>
                <th className="px-2 text-right font-semibold">Trung vị</th><th className="px-2 text-right font-semibold">p90</th><th className="pl-2 text-right font-semibold">Server</th>
              </tr></thead>
              <tbody>{dong.map((r) => (
                <tr key={r.loai + r.duong} className="border-b border-navy-100 last:border-0">
                  <td className="py-1 pr-2"><span className={`mr-1.5 rounded px-1.5 py-0.5 text-[11px] font-bold ${r.loai === 'trang' ? 'bg-blue-100 text-blue-800' : 'bg-navy-100 text-navy-700'}`}>{r.loai === 'trang' ? 'Trang' : 'API'}</span>{TEN_TRANG[r.duong] ?? r.duong}</td>
                  <td className="px-2 text-right tabular-nums">{r.so_lan}</td>
                  <td className={`px-2 text-right tabular-nums ${mau(r.trung_vi)}`}>{ms(r.trung_vi)}</td>
                  <td className={`px-2 text-right tabular-nums ${mau(r.p90)}`}>{ms(r.p90)}</td>
                  <td className="pl-2 text-right tabular-nums text-ink-soft">{ms(r.may_chu)}</td>
                </tr>))}
              </tbody>
            </table>
          </div>
        </>}
    </section>
  )
}
