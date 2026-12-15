'use client'
import { useEffect, useRef, useState } from 'react'
import { Loader2, Printer, FileDown, ChevronLeft, ChevronRight } from 'lucide-react'
import { CostBars, type ChartRow } from '@/components/CostChart'
import { soVN, ngayVN } from '@/lib/format'

/**
 * "Báo cáo": một trang tổng hợp công việc, bảo trì, đề xuất, kho, tiền điện, khách.
 * Ba chế độ: tháng, năm (kèm bảng từng tháng), và theo từng nhân viên (theo tháng hoặc theo năm).
 */
type Mode = 'thang' | 'nam' | 'nguoi'
type Opt = { value: string; label: string }

const money = (n: number) => soVN(Math.round(n || 0))
const num = (n: number) => new Intl.NumberFormat('vi-VN', { maximumFractionDigits: 1 }).format(n || 0)
const dmy = (iso?: string | null) => ngayVN(iso, '—')
const todayVn = () => new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Ho_Chi_Minh' }).format(new Date())
const nowYm = () => todayVn().slice(0, 7)
const nowY = () => Number(todayVn().slice(0, 4))
const move = (ym: string, n: number) => { const d = new Date(Date.UTC(Number(ym.slice(0, 4)), Number(ym.slice(5, 7)) - 1 + n, 1)); return `${d.getUTCFullYear()}-${String(d.getUTCMonth() + 1).padStart(2, '0')}` }
const YEARS = Array.from({ length: nowY() - 2020 + 1 }, (_, i) => nowY() - i)

function Box({ title, children }: { title: string; children: React.ReactNode }) {
  return <section className="break-inside-avoid rounded-xl border border-navy-200 bg-white p-4"><h2 className="mb-2 text-[13px] font-black uppercase tracking-wide text-[#c4121f]">{title}</h2>{children}</section>
}
function Stat({ label, value, sub, tone = '' }: { label: string; value: string; sub?: string; tone?: string }) {
  return <div className="min-w-0"><div className="text-[12px] font-semibold text-ink-mute">{label}</div><div className={`break-words text-[18px] sm:text-[20px] font-black leading-tight tabular-nums ${tone || 'text-navy-900'}`}>{value}</div>{sub && <div className="text-[11.5px] text-ink-mute">{sub}</div>}</div>
}
function Seg<T extends string>({ value, options, onChange }: { value: T; options: { v: T; l: string }[]; onChange: (v: T) => void }) {
  return <div className="inline-flex rounded-lg border border-navy-200 bg-white p-0.5">{options.map((o) => <button key={o.v} type="button" onClick={() => onChange(o.v)} className={`h-8 rounded-md px-3 text-[13px] font-bold ${value === o.v ? 'bg-navy-800 text-white' : 'text-ink-soft hover:bg-navy-50'}`} aria-pressed={value === o.v}>{o.l}</button>)}</div>
}

/** Bảng theo tháng của báo cáo năm: chỉ hiện cột của các phần người xem được phép xem. */
function YearTable({ d }: { d: any }) {
  const rows: any[] = d.bang_thang ?? []
  type Col = { k: string; h: string; money?: boolean }
  const cols: Col[] = [
    ...(d.cong_viec ? [{ k: 'cv_giao', h: 'CV giao' }, { k: 'cv_xong', h: 'CV xong' }] : []),
    ...(d.cvhn ? [{ k: 'hn_tong', h: 'CVHN' }, { k: 'hn_xong', h: 'CVHN xong' }] : []),
    ...(d.bao_tri ? [{ k: 'bt_lan', h: 'Bảo trì (lần)' }, { k: 'bt_chi_phi', h: 'Chi phí BT', money: true }] : []),
    ...(d.de_xuat ? [{ k: 'dx_lap', h: 'Đề xuất lập' }, { k: 'dx_duyet', h: 'Duyệt' }, { k: 'dx_duyet_tien', h: 'Giá trị duyệt', money: true }] : []),
    ...(d.kho ? [{ k: 'kho_nhap_tien', h: 'Nhập kho (đ)', money: true }, { k: 'kho_xuat', h: 'Phiếu xuất' }] : []),
    ...(d.tien_dien ? [{ k: 'td_kwh', h: 'Điện (kWh)' }, { k: 'td_tong', h: 'Phải thu điện', money: true }, { k: 'td_thu', h: 'Đã thu điện', money: true }] : []),
    ...(d.khach ? [{ k: 'khach', h: 'Khách' }] : []),
  ]
  const fmt = (c: Col, v: number) => (c.money ? money(v) : num(v))
  const total = (c: Col) => rows.reduce((s, r) => s + (Number(r[c.k]) || 0), 0)
  return (
    <div className="overflow-x-auto">
      <table className="w-full min-w-[640px] text-[12.5px] tabular-nums">
        <thead><tr className="border-b border-navy-200 text-left text-ink-mute"><th className="py-1.5 pr-2 font-bold">Tháng</th>{cols.map((c) => <th key={c.k} className="px-2 py-1.5 text-right font-bold">{c.h}</th>)}</tr></thead>
        <tbody>
          {rows.map((r) => <tr key={r.thang} className="border-b border-navy-100 text-ink-soft"><td className="py-1 pr-2 font-semibold text-navy-800">T{Number(r.thang.slice(5))}</td>{cols.map((c) => <td key={c.k} className="px-2 py-1 text-right">{fmt(c, Number(r[c.k]) || 0)}</td>)}</tr>)}
          <tr className="font-black text-navy-900"><td className="py-1.5 pr-2">Cả năm</td>{cols.map((c) => <td key={c.k} className="px-2 py-1.5 text-right">{fmt(c, total(c))}</td>)}</tr>
        </tbody>
      </table>
    </div>
  )
}

export default function MonthReport() {
  const [mode, setMode] = useState<Mode>('thang')
  const [ym, setYm] = useState(nowYm)
  const [year, setYear] = useState(nowY)
  const [nguoi, setNguoi] = useState('')
  const [nguoiKy, setNguoiKy] = useState<'thang' | 'nam'>('thang')
  const [staff, setStaff] = useState<Opt[]>([])
  const [d, setD] = useState<any>(null)
  const [busy, setBusy] = useState(false)
  const [err, setErr] = useState('')
  const paper = useRef<HTMLDivElement>(null)

  const yearly = mode === 'nam' || (mode === 'nguoi' && nguoiKy === 'nam')
  const qs = mode === 'nguoi'
    ? (nguoi ? `${nguoiKy === 'nam' ? `nam=${year}` : `thang=${ym}`}&nguoi=${encodeURIComponent(nguoi)}` : '')
    : mode === 'nam' ? `nam=${year}` : `thang=${ym}`

  useEffect(() => {
    fetch('/api/nhan_vien?options=1').then((r) => r.json()).then((j) => setStaff(j?.data ?? [])).catch(() => setStaff([]))
  }, [])
  useEffect(() => {
    if (!qs) { setD(null); setErr(''); return }
    let dead = false; setD(null); setErr('')
    fetch(`/api/bao_cao_thang?${qs}`).then((r) => r.json()).then((j) => { if (dead) return; if (j?.success) { setD(j.data); if (j.errors?.length) setErr('Một phần chưa tải được: ' + j.errors[0]) } else setErr(j?.error || 'Không tải được') }).catch(() => !dead && setErr('Mất kết nối'))
    return () => { dead = true }
  }, [qs])

  const label = yearly ? `Năm ${year}` : `Tháng ${Number(ym.slice(5))}/${ym.slice(0, 4)}`
  const title = d?.nguoi ? `${label} · ${d.nguoi.ten}` : label
  const atEnd = yearly ? year >= nowY() : ym >= nowYm()
  const back = () => (yearly ? setYear((v) => v - 1) : setYm((v) => move(v, -1)))
  const next = () => (yearly ? setYear((v) => v + 1) : setYm((v) => move(v, 1)))

  async function pdf() {
    if (!paper.current) return
    setBusy(true)
    try {
      const [{ default: html2canvas }, { jsPDF }] = await Promise.all([import('html2canvas'), import('jspdf')])
      // trên màn hình báo cáo trải hết chiều rộng; khi xuất PDF tạm giữ khổ 1100px để trang A4 dễ đọc
      const el = paper.current, oldW = el.style.width
      el.style.width = '1100px'
      let c: HTMLCanvasElement
      try { c = await html2canvas(el, { scale: 2, backgroundColor: '#ffffff', windowWidth: 1100 }) } finally { el.style.width = oldW }
      const doc = new jsPDF({ unit: 'mm', format: 'a4' }), W = 190, H = (c.height * W) / c.width, pageH = 277
      if (H <= pageH) doc.addImage(c.toDataURL('image/jpeg', 0.92), 'JPEG', 10, 10, W, H)
      else { // long report: slice the image over several pages
        const per = Math.floor((pageH / H) * c.height)
        for (let y = 0, i = 0; y < c.height; y += per, i++) {
          const s = document.createElement('canvas'); s.width = c.width; s.height = Math.min(per, c.height - y)
          s.getContext('2d')!.drawImage(c, 0, y, c.width, s.height, 0, 0, c.width, s.height)
          if (i) doc.addPage(); doc.addImage(s.toDataURL('image/jpeg', 0.92), 'JPEG', 10, 10, W, (s.height * W) / c.width)
        }
      }
      const tag = yearly ? `nam-${year}` : ym
      doc.save(`Bao-cao-${tag}${d?.nguoi ? '-' + d.nguoi.id : ''}.pdf`)
    } finally { setBusy(false) }
  }

  const cv = d?.cong_viec, hn = d?.cvhn, bt = d?.bao_tri, dx = d?.de_xuat, kho = d?.kho, td = d?.tien_dien, kh = d?.khach
  const personMode = mode === 'nguoi'
  return (
    <div className="flex flex-1 flex-col lg:min-h-0">
      <div className="flex shrink-0 flex-wrap items-center gap-x-4 gap-y-2 border-b border-navy-200 bg-white px-4 py-2 lg:px-5 print:hidden">
        <span className="hidden lg:inline text-[12.5px] text-ink-mute">PHI LONG / <b className="text-navy-800">Báo cáo</b></span>
        <h1 className="text-[22px] font-black text-navy-900">Báo cáo</h1>
        <Seg<Mode> value={mode} onChange={setMode} options={[{ v: 'thang', l: 'Tháng' }, { v: 'nam', l: 'Năm' }, { v: 'nguoi', l: 'Nhân viên' }]} />
        {personMode && <>
          <select className="input h-9 w-[220px]" value={nguoi} onChange={(e) => setNguoi(e.target.value)} aria-label="Chọn nhân viên">
            <option value="">— Chọn nhân viên —</option>
            {staff.map((s) => <option key={s.value} value={s.value}>{s.label}</option>)}
          </select>
          <Seg<'thang' | 'nam'> value={nguoiKy} onChange={setNguoiKy} options={[{ v: 'thang', l: 'Theo tháng' }, { v: 'nam', l: 'Theo năm' }]} />
        </>}
        <div className="flex items-center gap-1.5">
          <button className="btn-secondary h-9 w-9 !px-0" aria-label={yearly ? 'Năm trước' : 'Tháng trước'} onClick={back}><ChevronLeft className="h-4 w-4" /></button>
          {yearly
            ? <select className="input h-9 w-[120px]" value={year} onChange={(e) => setYear(Number(e.target.value))} aria-label="Chọn năm">{YEARS.map((y) => <option key={y} value={y}>Năm {y}</option>)}</select>
            : <>
              <select className="input h-9 w-[124px]" value={Number(ym.slice(5, 7))} aria-label="Chọn tháng"
                onChange={(e) => setYm(`${ym.slice(0, 4)}-${String(e.target.value).padStart(2, '0')}`)}>
                {Array.from({ length: 12 }, (_, i) => i + 1).map((m) => {
                  const v = `${ym.slice(0, 4)}-${String(m).padStart(2, '0')}`
                  return <option key={m} value={m} disabled={v > nowYm()}>Tháng {m}</option>
                })}
              </select>
              <select className="input h-9 w-[120px]" value={Number(ym.slice(0, 4))} aria-label="Chọn năm"
                onChange={(e) => { const v = `${e.target.value}-${ym.slice(5, 7)}`; setYm(v > nowYm() ? nowYm() : v) }}>
                {YEARS.map((y) => <option key={y} value={y}>Năm {y}</option>)}
              </select>
            </>}
          <button className="btn-secondary h-9 w-9 !px-0" aria-label={yearly ? 'Năm sau' : 'Tháng sau'} disabled={atEnd} onClick={next}><ChevronRight className="h-4 w-4" /></button>
        </div>
        <div className="ml-auto flex gap-2">
          <button className="btn-secondary h-9" disabled={!d} onClick={() => window.print()}><Printer className="h-4 w-4" />In</button>
          <button className="btn-primary h-9" disabled={!d || busy} onClick={pdf}>{busy ? <Loader2 className="h-4 w-4 animate-spin" /> : <FileDown className="h-4 w-4" />}Tải PDF</button>
        </div>
      </div>
      <div className="relative px-4 py-4 lg:min-h-0 lg:flex-1 lg:overflow-y-auto lg:px-5 print:overflow-visible print:p-0">
        {err && <p role="alert" className="mb-3 rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-[13px] font-semibold text-red-800 print:hidden">{err}</p>}
        {personMode && !nguoi && <p className="py-16 text-center text-ink-mute">Chọn một nhân viên để xem báo cáo của người đó.</p>}
        {!d && !err && qs && <p className="py-16 text-center text-ink-mute"><Loader2 className="mr-2 inline h-4 w-4 animate-spin" />Đang tổng hợp…</p>}
        {d && (
          <div ref={paper} className="w-full space-y-3 bg-[#f6f8fc] p-1 print:max-w-none print:bg-white">
            <div className="flex items-end justify-between rounded-xl bg-[#0b1b40] px-5 py-4 text-white">
              <div><div className="text-[12px] font-bold uppercase tracking-wide text-[#c3cde3]">PHILONG BUILDING · Báo cáo vận hành{personMode ? ' · theo nhân viên' : ''}</div><div className="text-[24px] font-black">{title}</div></div>
              <div className="text-right text-[12px] text-[#c3cde3]">Lập ngày {dmy(todayVn())}</div>
            </div>
            <div className="grid grid-cols-1 gap-3 md:grid-cols-2 print:grid-cols-2">
              {cv && <Box title="Công việc">
                <div className="grid grid-cols-3 gap-3"><Stat label="Giao trong kỳ" value={num(cv.giao)} /><Stat label="Hoàn thành trong kỳ" value={num(cv.xong)} tone="text-green-700" /><Stat label="Đang quá hạn (hiện tại)" value={num(cv.qua_han)} tone={cv.qua_han ? 'text-[#c4121f]' : ''} /></div>
                {cv.qua_han_ds?.length > 0 && <ul className="mt-2 space-y-0.5 text-[12.5px] text-ink-soft">{cv.qua_han_ds.map((r: any) => <li key={r.id} className="truncate"><b className="text-navy-800">{r.id}</b> · {r.noi_dung} · hạn {dmy(r.deadline)}</li>)}</ul>}
              </Box>}
              {hn && <Box title="Công việc hằng ngày">
                <div className="grid grid-cols-2 gap-3"><Stat label="Số việc" value={num(hn.tong)} /><Stat label="Đã hoàn thành" value={num(hn.xong)} sub={hn.tong ? `${Math.round((hn.xong / hn.tong) * 100)}%` : ''} tone="text-green-700" /></div>
                {hn.theo_nguoi?.length > 0 && <ul className="mt-2 grid grid-cols-2 gap-x-4 text-[12.5px] text-ink-soft">{hn.theo_nguoi.map((r: any) => <li key={r.ten} className="flex justify-between gap-2"><span className="truncate">{r.ten}</span><b className="tabular-nums text-navy-800">{r.so}</b></li>)}</ul>}
              </Box>}
              {bt && <Box title="Bảo trì">
                <div className={`grid gap-3 ${bt.tre_lich === null ? 'grid-cols-2' : 'grid-cols-2 sm:grid-cols-3'}`}><Stat label="Lần bảo trì" value={num(bt.lan)} /><Stat label="Chi phí" value={`${money(bt.chi_phi)} đ`} />{bt.tre_lich !== null && <Stat label="Lịch đang trễ (hiện tại)" value={num(bt.tre_lich)} tone={bt.tre_lich ? 'text-[#c4121f]' : ''} />}</div>
                {bt.theo_hang_muc?.length > 0 && <ul className="mt-2 grid grid-cols-2 gap-x-4 text-[12.5px] text-ink-soft">{bt.theo_hang_muc.map((r: any) => <li key={r.ten} className="flex justify-between gap-2"><span className="truncate">{r.ten}</span><b className="tabular-nums text-navy-800">{r.so}</b></li>)}</ul>}
              </Box>}
              {dx && <Box title="Đề xuất">
                <div className="grid grid-cols-2 gap-3 sm:grid-cols-3"><Stat label="Lập trong kỳ" value={num(dx.lap)} /><Stat label="Duyệt trong kỳ" value={num(dx.duyet_so)} /><Stat label="Giá trị đã duyệt" value={`${money(dx.duyet_tien)} đ`} tone="text-[#c4121f]" /></div>
                <div className="mt-2 flex flex-wrap gap-x-4 gap-y-0.5 text-[12.5px] text-ink-soft">{Object.entries(dx.trang_thai ?? {}).map(([k, v]) => <span key={k}>{k}: <b className="text-navy-800">{String(v)}</b></span>)}</div>
                {Object.keys(dx.theo_loai ?? {}).length > 0 && <div className="mt-1 flex flex-wrap gap-x-4 text-[12.5px] text-ink-soft">{Object.entries(dx.theo_loai).map(([k, v]) => <span key={k}>{k}: <b className="text-navy-800">{money(Number(v))} đ</b></span>)}</div>}
              </Box>}
              {kho && <Box title="Kho vật tư">
                <div className="grid grid-cols-3 gap-3"><Stat label="Phiếu nhập" value={num(kho.nhap_phieu)} /><Stat label="Giá trị nhập" value={`${money(kho.nhap_tien)} đ`} /><Stat label="Phiếu xuất" value={num(kho.xuat_phieu)} /></div>
              </Box>}
              {td && <Box title="Tiền điện">
                <div className="grid grid-cols-3 gap-3"><Stat label="Điện tiêu thụ" value={`${num(td.kwh)} kWh`} sub={`${td.hoa_don} hoá đơn · ${td.da_chot ? 'đã chốt' : 'chưa chốt'}`} /><Stat label="Phải thu" value={`${money(td.tong)} đ`} /><Stat label="Đã thu" value={`${money(td.da_thu)} đ`} sub={td.tong ? `còn ${money(Math.max(0, td.tong - td.da_thu))} đ` : ''} tone="text-green-700" /></div>
              </Box>}
              {kh && <Box title="Khách ra vào"><Stat label="Lượt khách trong kỳ" value={num(kh.luot)} /></Box>}
            </div>
            {yearly && d.bang_thang && <Box title={`Bảng theo tháng · năm ${year}`}><YearTable d={d} /></Box>}
            {d.chart?.length > 0 && <Box title="Chi phí 12 tháng (đề xuất đã duyệt và chi phí bảo trì)"><CostBars data={d.chart as ChartRow[]} height={150} /></Box>}
          </div>
        )}
      </div>
    </div>
  )
}
