'use client'
// Văn bản mẫu: chọn mẫu → điền → xem trước khổ A4 → in / lưu PDF hoặc tải Word. Bản nháp lưu trên máy (localStorage).
import { useEffect, useMemo, useRef, useState } from 'react'
import { FileDown, FileText, Printer, RotateCcw, Search } from 'lucide-react'
import { MAU_VB, MAU_TU_DO, KHUNG_TU_DO, htmlMau, htmlTuDo, docSoTien, type GiaTri, type TruongVB } from '@/lib/vanBanMau'
import { useTieuDe } from '@/lib/tieuDe'

const DS = [...MAU_VB.map((m) => ({ id: m.id, ten: m.ten, nhom: m.nhom, moTa: m.moTa })), { id: MAU_TU_DO.id, ten: MAU_TU_DO.ten, nhom: MAU_TU_DO.nhom, moTa: MAU_TU_DO.moTa }]
const homNay = () => new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Ho_Chi_Minh' }).format(new Date())
const KHOA = 'pl_van_ban_mau'

function docNhap(): Record<string, GiaTri> { try { return JSON.parse(localStorage.getItem(KHOA) || '{}') } catch { return {} } }
function luuNhap(v: Record<string, GiaTri>) { try { localStorage.setItem(KHOA, JSON.stringify(v)) } catch { /* bỏ qua */ } }

function macDinh(id: string, khung = 'congvan'): GiaTri {
  const v: GiaTri = { ngayLap: homNay() }
  if (id === MAU_TU_DO.id) {
    const k = KHUNG_TU_DO.find((x) => x.id === khung) ?? KHUNG_TU_DO[0]
    Object.assign(v, { khung: k.id, tieuDe: k.tieuDe, noiDung: k.noiDung, noiNhan: '- Như trên;\n- Lưu: VT.', chucVuKy: 'Giám đốc', nguoiKy: 'Nguyễn Khoa Long' })
  }
  return v
}

export default function VanBanMau() {
  useTieuDe('Văn bản mẫu')
  const [chon, setChon] = useState(MAU_VB[0].id)
  const [nhap, setNhap] = useState<Record<string, GiaTri>>({})
  const [q, setQ] = useState('')
  const khung = useRef<HTMLIFrameElement>(null)
  const hop = useRef<HTMLDivElement>(null)
  const [tile, setTile] = useState(1)
  // khổ A4 thật 794px, thu nhỏ cho vừa cột xem trước
  useEffect(() => { const el = hop.current; if (!el) return; const ro = new ResizeObserver(() => setTile(Math.min(1, (el.clientWidth - 24) / 794))); ro.observe(el); return () => ro.disconnect() }, [])

  useEffect(() => { setNhap(docNhap()) }, [])
  const v = nhap[chon] ?? macDinh(chon)
  const dat = (k: string, x: string) => setNhap((o) => { const n = { ...o, [chon]: { ...(o[chon] ?? macDinh(chon)), [k]: x } }; luuNhap(n); return n })
  const lamMoi = (kh?: string) => setNhap((o) => { const n = { ...o, [chon]: macDinh(chon, kh) }; luuNhap(n); return n })

  const mau = MAU_VB.find((m) => m.id === chon)
  const tuDo = KHUNG_TU_DO.find((k) => k.id === v.khung) ?? KHUNG_TU_DO[0]
  const html = useMemo(() => (mau ? htmlMau(mau, v) : htmlTuDo(tuDo, v)), [mau, tuDo, v])
  const thieu = mau ? mau.muc.flatMap((s) => s.fields).filter((f) => f.batBuoc && !(v[f.key] ?? '').trim()).map((f) => f.label) : []
  const ten = mau?.tieuDe ?? (v.tieuDe?.trim() || tuDo.ten)
  const ds = DS.filter((d) => !q.trim() || (d.ten + ' ' + d.nhom).toLowerCase().includes(q.trim().toLowerCase()))

  function inVanBan() {
    const w = khung.current?.contentWindow
    if (w) { w.focus(); w.print() }
  }
  function taiWord() {
    const blob = new Blob(['\ufeff' + html.replace('<html lang="vi">', '<html lang="vi" xmlns:o="urn:schemas-microsoft-com:office:office" xmlns:w="urn:schemas-microsoft-com:office:word">')], { type: 'application/msword' })
    const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = `${ten} ${v.ngayLap || homNay()}.doc`; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 2000)
  }

  const o = (f: TruongVB) => {
    const val = v[f.key] ?? ''
    const cls = 'input h-10 w-full'
    const nhan = <span className="mb-1 block text-[12.5px] font-bold text-navy-800">{f.label}{f.batBuoc && <span className="text-brand-500"> *</span>}</span>
    let el
    if (f.type === 'textarea') el = <textarea className={`input w-full py-2 ${f.key === 'noiDung' ? 'min-h-[260px]' : 'min-h-[84px]'}`} value={val} onChange={(e) => dat(f.key, e.target.value)} />
    else if (f.type === 'select') el = <select className={cls} value={val} onChange={(e) => dat(f.key, e.target.value)}><option value="">— Chọn —</option>{f.options!.map((x) => <option key={x}>{x}</option>)}</select>
    else el = <input className={cls} type={f.type === 'date' ? 'date' : f.type === 'number' ? 'number' : 'text'} inputMode={f.type === 'number' ? 'numeric' : undefined} min={f.type === 'number' ? 0 : undefined}
      placeholder={f.key === 'amountText' && v.amount ? docSoTien(v.amount) : f.goiY} value={val} onChange={(e) => dat(f.key, e.target.value)} />
    return <label key={f.key} className={f.full || f.type === 'textarea' ? 'sm:col-span-2' : ''}>{nhan}{el}</label>
  }

  return (
    <div className="flex-1 px-3 py-3 lg:min-h-0 lg:overflow-y-auto lg:px-5">
    <div className="grid gap-3 [&>*]:min-w-0 lg:grid-cols-[230px_minmax(0,1fr)_minmax(0,1.15fr)] lg:items-start">
      {/* danh sách mẫu */}
      <aside className="card p-2 lg:sticky lg:top-3">
        <label className="relative mb-2 block"><Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-mute" />
          <input className="input h-10 w-full pl-9" placeholder="Tìm mẫu…" value={q} onChange={(e) => setQ(e.target.value)} /></label>
        <div className="flex gap-2 overflow-x-auto lg:block lg:space-y-1">
          {ds.map((d) => (
            <button key={d.id} type="button" onClick={() => setChon(d.id)} aria-current={chon === d.id ? 'true' : undefined}
              className={`flex w-[210px] shrink-0 items-start gap-2.5 rounded-xl px-2.5 py-2 text-left transition lg:w-full ${chon === d.id ? 'bg-blue-50 ring-1 ring-blue-300' : 'hover:bg-navy-50'}`}>
              <span className={`mt-0.5 grid h-8 w-8 shrink-0 place-items-center rounded-lg ${chon === d.id ? 'bg-blue-600 text-white' : 'bg-navy-100 text-navy-700'}`}><FileText className="h-4 w-4" /></span>
              <span className="min-w-0"><span className="block truncate text-[13.5px] font-extrabold text-navy-900">{d.ten}</span><span className="block text-[11.5px] font-semibold uppercase tracking-wide text-ink-mute">{d.nhom}</span></span>
            </button>
          ))}
          {!ds.length && <p className="px-2 py-6 text-center text-sm text-ink-mute">Không có mẫu phù hợp.</p>}
        </div>
        <p className="mt-2 border-t border-navy-100 px-2 pt-2 text-[11.5px] leading-snug text-ink-mute">Mẫu lấy từ Biểu mẫu PHI LONG HR. Bản đang soạn tự lưu trên máy này.</p>
      </aside>

      {/* điền nội dung */}
      <section className="card p-4">
        <div className="mb-3 flex flex-wrap items-start justify-between gap-2">
          <div className="min-w-0"><h2 className="text-[17px] font-extrabold text-navy-900">{mau?.ten ?? MAU_TU_DO.ten}</h2>
            <p className="text-[12.5px] text-ink-soft">{mau?.moTa ?? MAU_TU_DO.moTa}</p>
            <p className="mt-0.5 text-[11.5px] italic text-ink-mute">Căn cứ: {mau?.canCu ?? MAU_TU_DO.canCu}</p></div>
          <button type="button" onClick={() => { if (confirm('Xóa nội dung đang soạn của mẫu này?')) lamMoi(v.khung) }} className="btn-secondary h-9 shrink-0"><RotateCcw className="h-4 w-4" />Làm lại</button>
        </div>

        {!mau && (
          <div className="mb-3 flex flex-wrap gap-1.5">
            {KHUNG_TU_DO.map((k) => (
              <button key={k.id} type="button" onClick={() => { if (k.id !== v.khung && (!v.noiDung || v.noiDung === tuDo.noiDung || confirm('Đổi khung sẽ thay nội dung đang gõ. Tiếp tục?'))) lamMoi(k.id) }}
                className={`rounded-full px-3 py-1.5 text-[12.5px] font-bold ${k.id === v.khung ? 'bg-navy-900 text-white' : 'bg-navy-50 text-navy-800 hover:bg-navy-100'}`}>{k.ten}</button>
            ))}
          </div>
        )}

        <div className="grid gap-3 sm:grid-cols-2">
          <label>{<span className="mb-1 block text-[12.5px] font-bold text-navy-800">Ngày lập</span>}<input className="input h-10 w-full" type="date" value={v.ngayLap ?? ''} onChange={(e) => dat('ngayLap', e.target.value)} /></label>
          {mau ? (<>
            {mau.kinhGui !== undefined && o({ key: 'kinhGui', label: 'Kính gửi', goiY: mau.kinhGui })}
            {mau.muc.map((s) => (
              <fieldset key={s.title} className="contents">
                <legend className="sm:col-span-2 mt-1 border-b border-navy-100 pb-1 text-[13px] font-black uppercase tracking-wide text-blue-700">{s.title}</legend>
                {s.fields.map(o)}
              </fieldset>
            ))}
          </>) : (<>
            {o({ key: 'so', label: 'Số, ký hiệu', goiY: tuDo.kyHieu ? `Số: ……/${tuDo.kyHieu}-PL` : 'Số: ……/……-PL' })}
            {o({ key: 'tieuDe', label: 'Tên loại văn bản', goiY: 'Để trống nếu là công văn' })}
            {tuDo.trichYeu && o({ key: 'trichYeu', label: 'Trích yếu (V/v …)', full: true })}
            {o({ key: 'kinhGui', label: 'Kính gửi', full: true })}
            {o({ key: 'noiDung', label: 'Nội dung', type: 'textarea', full: true })}
            {o({ key: 'noiNhan', label: 'Nơi nhận', type: 'textarea' })}
            <div className="grid content-start gap-3">{o({ key: 'chucVuKy', label: 'Chức vụ người ký' })}{o({ key: 'nguoiKy', label: 'Người ký' })}</div>
          </>)}
        </div>
      </section>

      {/* xem trước A4 */}
      <section className="card overflow-hidden p-0 lg:sticky lg:top-3">
        <div className="flex flex-wrap items-center gap-2 border-b border-navy-100 px-3 py-2">
          <span className="mr-auto text-[13px] font-extrabold text-navy-900">Xem trước khổ A4</span>
          <button type="button" onClick={taiWord} className="btn-secondary h-9"><FileDown className="h-4 w-4" />Tải Word</button>
          <button type="button" onClick={inVanBan} className="btn-primary h-9"><Printer className="h-4 w-4" />In / Lưu PDF</button>
        </div>
        {thieu.length > 0 && <p className="border-b border-amber-200 bg-amber-50 px-3 py-1.5 text-[12px] font-semibold text-amber-800">Còn trống: {thieu.join(', ')}. Vẫn in được, chỗ trống sẽ để dòng chấm.</p>}
        <div ref={hop} className="overflow-hidden bg-navy-50 p-3" style={{ height: 1123 * tile + 24 }}>
          <iframe ref={khung} title="Xem trước văn bản" srcDoc={html} width={794} height={1123} style={{ transform: `scale(${tile})`, transformOrigin: 'top left' }} className="block rounded bg-white shadow-[0_4px_18px_rgba(11,31,69,.15)]" />
        </div>
      </section>
    </div>
    </div>
  )
}
