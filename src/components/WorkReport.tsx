'use client'

// Báo cáo công việc: one set of definitions, used by every number on the page.
//  - "Giao trong kỳ" (cohort): work whose ngay_giao falls in the period. Rates (done %, on-time %) use this cohort only,
//    so a rate can never exceed 100%.
//  - "Xong trong kỳ" (throughput): work finished in the period, whatever its start date. Shown as a count only.
//  - Daily work (công việc hằng ngày) is counted by its date; its rate is done / total in the same period.
//  - "Đang quá hạn" is as of today: open work whose deadline has passed and that was assigned by the end of the period.
import { useEffect, useMemo, useState, type ReactNode } from 'react'
import Link from 'next/link'
import { X } from 'lucide-react'
import { formatDate } from '@/lib/resources'

interface Work {
  id: string; noi_dung: string | null; ngay_giao: string | null; deadline: string | null; ngay_hoan_thanh: string | null
  trang_thai: string | null; canh_bao?: string; id_nguoi_thuc_hien: string | null; nguoi_lam_cung: string | null; tien_do?: string | null
  khu_vuc: string | null; muc_do: string | null; giai_doan: string | null; id_nha_thau: string | null
}
interface Daily {
  id: string; noi_dung: string | null; ngay: string | null; trang_thai: string | null
  id_nguoi_thuc_hien: string | null; nguoi_lam_cung: string | null; id_nha_thau: string | null
}
type Kind = 'nha_thau' | 'khu_vuc' | 'muc_do' | 'giai_doan'
type Period = 'week' | 'month' | 'lastMonth' | 'quarter' | 'year' | 'custom'
type Role = { name: string; co: boolean }
type WI = { r: Work; giao: string | null; han: string | null; xong: string | null; done: boolean; late: boolean; over: number; nt: string; kv: string; md: string; gd: string; roles: Role[] }
type DI = { r: Daily; k: string | null; done: boolean; nt: string; roles: Role[] }
type Agg = { aW: number; aDone: number; aOnTime: number; aOpen: number; tDone: number; tLate: number; med: number | null; over: number; ob: [number, number, number]; dAll: number; dDone: number }
type Mon = { m: string; giao: number; xong: number; late: number; dAll: number; dDone: number }

const NO_NT = 'Nội bộ / chưa gắn nhà thầu'
const NONE = '(chưa ghi)'
const KINDS: { k: Kind; label: string }[] = [{ k: 'nha_thau', label: 'Nhà thầu' }, { k: 'khu_vuc', label: 'Khu vực' }, { k: 'muc_do', label: 'Mức độ' }, { k: 'giai_doan', label: 'Giai đoạn' }]

const fold = (v: unknown) => String(v ?? '').normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/đ/g, 'd').replace(/Đ/g, 'D').toUpperCase().trim()
const toDate = (k: string) => { const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(k); return m ? new Date(+m[1], +m[2] - 1, +m[3]) : null }
const diff = (a: string, b: string) => { const x = toDate(a), y = toDate(b); return x && y ? Math.round((y.getTime() - x.getTime()) / 864e5) : null }
const ymd = (d: Date) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
const addDays = (k: string, n: number) => { const d = toDate(k)!; d.setDate(d.getDate() + n); return ymd(d) }
const todayVn = () => new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Ho_Chi_Minh' }).format(new Date())
const show = (k: string | null) => (k ? formatDate(k) : '—')
const pct = (a: number, b: number) => (b ? Math.round((a / b) * 100) : null)
const pctTxt = (p: number | null) => (p === null ? '—' : `${p}%`)
const median = (xs: number[]) => { if (!xs.length) return null; const s = [...xs].sort((a, b) => a - b), m = s.length >> 1; return s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2 }
const monthLabel = (m: string) => `T${Number(m.slice(5))}`

/** kỳ báo cáo và kỳ liền trước cùng độ dài */
function range(period: Period, from: string, to: string) {
  const t = todayVn(), d = toDate(t)!
  if (period === 'week') { const w = (d.getDay() + 6) % 7, f = addDays(t, -w); return { from: f, to: addDays(f, 6) } }
  if (period === 'month') return { from: t.slice(0, 8) + '01', to: ymd(new Date(d.getFullYear(), d.getMonth() + 1, 0)) }
  if (period === 'lastMonth') return { from: ymd(new Date(d.getFullYear(), d.getMonth() - 1, 1)), to: ymd(new Date(d.getFullYear(), d.getMonth(), 0)) }
  if (period === 'quarter') { const q = Math.floor(d.getMonth() / 3) * 3; return { from: ymd(new Date(d.getFullYear(), q, 1)), to: ymd(new Date(d.getFullYear(), q + 3, 0)) } }
  if (period === 'year') return { from: t.slice(0, 4) + '-01-01', to: t.slice(0, 4) + '-12-31' }
  return { from: from || t.slice(0, 8) + '01', to: to || t }
}
function prevRange(from: string, to: string) {
  const n = (diff(from, to) ?? 0) + 1
  return { from: addDays(from, -n), to: addDays(from, -1) }
}

async function fetchAll(url: string): Promise<any[]> {
  const out: any[] = [], sep = url.includes('?') ? '&' : '?'
  for (let page = 1; page < 60; page++) {
    const j = await fetch(`${url}${sep}pageSize=2000&page=${page}`).then((r) => r.json())
    if (!j.success) throw new Error(j.error || 'Không tải được dữ liệu')
    out.push(...j.data)
    if (j.data.length < 2000 || out.length >= (j.total ?? 0)) break
  }
  return out
}

/** the same person name can be typed in several ways: resolve codes and names to one display name */
function makeResolver(staff: Record<string, string>) {
  const byId = new Map(Object.entries(staff).map(([id, n]) => [fold(id), n]))
  const byName = new Map(Object.values(staff).map((n) => [fold(n), n]))
  const resolve = (tok: string) => byId.get(fold(tok)) ?? byName.get(fold(tok)) ?? tok.trim()
  const roles = (main: string | null, co: string | null): Role[] => {
    const out: Role[] = [], seen = new Set<string>()
    const add = (name: string, isCo: boolean) => { const k = fold(name); if (!name || seen.has(k)) return; seen.add(k); out.push({ name, co: isCo }) }
    if (main) add(resolve(main), false)
    for (const raw of String(co ?? '').split(/[,;+/|\n]+/)) {
      const tok = raw.trim(); if (!tok) continue
      const parts = tok.split(/\s+/)
      const list = !byId.get(fold(tok)) && !byName.get(fold(tok)) && parts.length > 1 && parts.every((p) => byId.get(fold(p))) ? parts : [tok]
      list.forEach((p) => add(resolve(p), true))
    }
    if (!out.length) out.push({ name: '(Chưa giao)', co: false })
    return out
  }
  return { roles }
}

/* ───────── aggregation ───────── */
function agg(items: WI[], ds: DI[], from: string, to: string): Agg {
  const inR = (k: string | null) => !!k && k >= from && k <= to
  let aW = 0, aDone = 0, aOnTime = 0, aOpen = 0, tDone = 0, tLate = 0, over = 0
  const ob: [number, number, number] = [0, 0, 0], days: number[] = []
  for (const x of items) {
    if (inR(x.giao)) { aW++; if (x.done) { aDone++; if (!x.late) aOnTime++ } else aOpen++ }
    if (x.done && inR(x.xong)) {
      tDone++; if (x.late) tLate++
      if (x.giao) { const d = diff(x.giao, x.xong!); if (d !== null && d >= 0) days.push(d) }
    }
    if (!x.done && x.over > 0 && (x.giao ?? '') <= to) { over++; ob[x.over <= 7 ? 0 : x.over <= 30 ? 1 : 2]++ }
  }
  let dAll = 0, dDone = 0
  for (const d of ds) if (inR(d.k)) { dAll++; if (d.done) dDone++ }
  const m = median(days)
  return { aW, aDone, aOnTime, aOpen, tDone, tLate, med: m === null ? null : Math.round(m * 10) / 10, over, ob, dAll, dDone }
}

function byPerson(items: WI[], ds: DI[], from: string, to: string) {
  const m = new Map<string, { items: WI[]; ds: DI[]; co: number }>()
  const slot = (n: string) => { let s = m.get(n); if (!s) { s = { items: [], ds: [], co: 0 }; m.set(n, s) } return s }
  const inR = (k: string | null) => !!k && k >= from && k <= to
  for (const x of items) for (const ro of x.roles) { const s = slot(ro.name); s.items.push(x); if (ro.co && inR(x.giao)) s.co++ }
  for (const d of ds) for (const ro of d.roles) { const s = slot(ro.name); s.ds.push(d); if (ro.co && inR(d.k)) s.co++ }
  return [...m.entries()].map(([name, s]) => ({ name, items: s.items, ds: s.ds, co: s.co, a: agg(s.items, s.ds, from, to) }))
}

const keyOf = (kind: Kind, x: WI | DI): string | null => {
  if (kind === 'nha_thau') return x.nt
  if (!('kv' in x)) return null // daily work has no area / priority / stage: excluded from those breakdowns
  return kind === 'khu_vuc' ? x.kv : kind === 'muc_do' ? x.md : x.gd
}
function byGroup(kind: Kind, items: WI[], ds: DI[], from: string, to: string) {
  const m = new Map<string, { items: WI[]; ds: DI[] }>()
  const slot = (k: string) => { let s = m.get(k); if (!s) { s = { items: [], ds: [] }; m.set(k, s) } return s }
  for (const x of items) slot(keyOf(kind, x) ?? NONE).items.push(x)
  for (const d of ds) { const k = keyOf(kind, d); if (k !== null) slot(k).ds.push(d) }
  return [...m.entries()].map(([key, s]) => ({ key, a: agg(s.items, s.ds, from, to) }))
}

/** month-by-month counts ending at `end` (YYYY-MM) */
function series(items: WI[], ds: DI[], end: string, n: number): Mon[] {
  const [y, m] = end.split('-').map(Number), keys: string[] = []
  for (let i = n - 1; i >= 0; i--) keys.push(ymd(new Date(y, m - 1 - i, 1)).slice(0, 7))
  const row = new Map<string, Mon>(keys.map((k) => [k, { m: k, giao: 0, xong: 0, late: 0, dAll: 0, dDone: 0 }]))
  for (const x of items) {
    const g = x.giao?.slice(0, 7); if (g && row.has(g)) row.get(g)!.giao++
    const c = x.done && x.xong ? x.xong.slice(0, 7) : null
    if (c && row.has(c)) { row.get(c)!.xong++; if (x.late) row.get(c)!.late++ }
  }
  for (const d of ds) { const k = d.k?.slice(0, 7); if (k && row.has(k)) { row.get(k)!.dAll++; if (d.done) row.get(k)!.dDone++ } }
  return keys.map((k) => row.get(k)!)
}

/* ───────── components ───────── */
// khai báo ở cấp module để không bị tạo lại mỗi lần render
const K = ({ l, v, c = '' }: { l: string; v: string | number; c?: string }) => (
  <div className="rounded-lg border border-navy-200 px-3 py-2"><div className={`text-[20px] font-bold leading-tight ${c}`}>{v}</div><div className="text-[11.5px] font-semibold text-ink-mute">{l}</div></div>
)

export default function WorkReport() {
  const [works, setWorks] = useState<Work[] | null>(null)
  const [dailies, setDailies] = useState<Daily[] | null>(null)
  const [staff, setStaff] = useState<Record<string, string>>({})
  const [ntNames, setNtNames] = useState<Record<string, string>>({})
  const [period, setPeriod] = useState<Period>('month')
  const [cFrom, setCFrom] = useState('')
  const [cTo, setCTo] = useState('')
  const [source, setSource] = useState<'all' | 'work' | 'daily'>('all')
  const [kind, setKind] = useState<Kind>('nha_thau')
  const [flt, setFlt] = useState<{ kind: Kind; value: string } | null>(null)
  const [pop, setPop] = useState<string | null>(null)
  const [err, setErr] = useState('')

  const { from, to } = useMemo(() => range(period, cFrom, cTo), [period, cFrom, cTo])
  const { from: pFrom, to: pTo } = useMemo(() => prevRange(from, to), [from, to])
  // dailies are fetched once for the window that covers this period, the previous one and 12 months of trend
  const winFrom = useMemo(() => { const [y, m] = to.slice(0, 7).split('-').map(Number), t = ymd(new Date(y, m - 1 - 11, 1)); return pFrom < t ? pFrom : t }, [to, pFrom])
  const winTo = useMemo(() => (to > todayVn() ? to : todayVn()), [to])
  const today = todayVn()

  useEffect(() => {
    let dead = false
    Promise.all([fetchAll('/api/cong_viec'), fetchAll('/api/nhan_vien'), fetch('/api/nha_thau?options=1').then((r) => r.json())])
      .then(([w, n, nt]) => {
        if (dead) return
        setWorks(w as Work[])
        setStaff(Object.fromEntries((n as any[]).map((x) => [x.id, x.ho_ten])))
        setNtNames(Object.fromEntries(((nt?.data ?? []) as any[]).map((x) => [x.value, x.label])))
      })
      .catch((e) => !dead && setErr(e.message || 'Không tải được dữ liệu'))
    return () => { dead = true }
  }, [])
  useEffect(() => {
    let dead = false
    setDailies(null)
    fetchAll(`/api/cong_viec_hang_ngay?from=${winFrom}&to=${winTo}&dateField=ngay`)
      .then((d) => !dead && setDailies(d as Daily[]))
      .catch((e) => !dead && setErr(e.message || 'Không tải được việc hằng ngày'))
    return () => { dead = true }
  }, [winFrom, winTo])

  const all = useMemo(() => {
    if (!works || !dailies) return null
    const { roles } = makeResolver(staff)
    const nt = (id: string | null) => (id && ntNames[id]) || NO_NT
    const W: WI[] = works.map((r) => {
      const done = fold(r.canh_bao) === 'HOAN THANH' || fold(r.trang_thai) === 'HOAN THANH'
      const giao = r.ngay_giao, han = r.deadline, xong = r.ngay_hoan_thanh
      const over = !done && han && han < today ? diff(han, today) ?? 0 : 0
      const late = done && !!han && !!xong && xong > han
      const mainName = r.id_nguoi_thuc_hien ? staff[r.id_nguoi_thuc_hien] ?? r.id_nguoi_thuc_hien : null
      return { r, giao, han, xong, done, late, over, nt: nt(r.id_nha_thau), kv: (r.khu_vuc ?? '').trim() || NONE, md: (r.muc_do ?? '').trim() || NONE, gd: (r.giai_doan ?? '').trim() || NONE, roles: roles(mainName, r.nguoi_lam_cung) }
    })
    const D: DI[] = dailies.map((r) => {
      const mainName = r.id_nguoi_thuc_hien ? staff[r.id_nguoi_thuc_hien] ?? r.id_nguoi_thuc_hien : null
      return { r, k: r.ngay, done: fold(r.trang_thai) === 'HOAN THANH', nt: nt(r.id_nha_thau), roles: roles(mainName, r.nguoi_lam_cung) }
    })
    return { W, D }
  }, [works, dailies, staff, ntNames, today])

  const base = useMemo(() => {
    if (!all) return null
    const keep = (x: WI | DI) => !flt || keyOf(flt.kind, x) === flt.value
    return { W: source === 'daily' ? [] : all.W.filter(keep), D: source === 'work' ? [] : all.D.filter(keep) }
  }, [all, flt, source])

  if (err) return <p className="p-4 text-red-600">{err}</p>
  if (!base) return <p className="p-6 text-center text-ink-mute">Đang tải dữ liệu báo cáo…</p>

  const cur = agg(base.W, base.D, from, to)
  const prev = agg(base.W, base.D, pFrom, pTo)
  const people = byPerson(base.W, base.D, from, to)
  const groups = byGroup(kind, base.W, base.D, from, to)
  const overdue = base.W.filter((x) => x.over > 0 && (x.giao ?? '') <= to).sort((a, b) => b.over - a.over || (a.giao ?? '').localeCompare(b.giao ?? ''))
  const trend = series(base.W, base.D, to.slice(0, 7), 12)

  const compC = pct(cur.aDone + cur.dDone, cur.aW + cur.dAll), prevC = pct(prev.aDone + prev.dDone, prev.aW + prev.dAll)
  const onTime = pct(cur.aOnTime, cur.aDone), prevOnTime = pct(prev.aOnTime, prev.aDone)
  const giaoAll = cur.aW + cur.dAll, prevGiao = prev.aW + prev.dAll
  const doneAll = cur.tDone + cur.dDone, prevDone = prev.tDone + prev.dDone
  const loads = people.map((p) => p.a.aOpen + (p.a.dAll - p.a.dDone)).filter((n) => n > 0)
  const heavy = Math.max(5, Math.ceil((median(loads) ?? 0) * 2))
  const sel = 'input w-auto'
  const filterLabel = flt ? `${KINDS.find((k) => k.k === flt.kind)?.label}: ${flt.value}` : ''
  const periodLabel = `${show(from)} – ${show(to)}`
  const popRow = pop ? people.find((p) => p.name === pop) : undefined

  return (
    <div className="flex flex-1 flex-col lg:min-h-0">
      <div className="shrink-0 flex flex-wrap items-baseline gap-x-5 gap-y-1 px-4 lg:px-5 py-2 bg-white border-b border-navy-200 print:hidden">
        <span className="hidden lg:inline text-[12.5px] text-ink-mute">PHI LONG / <b className="text-navy-800">Báo cáo công việc</b></span>
        <h1 className="text-[22px] font-black text-navy-900">Báo cáo công việc</h1>
      </div>

      <div className="flex flex-col gap-3 px-4 lg:px-5 py-3 lg:min-h-0 lg:flex-1 lg:overflow-y-auto print:overflow-visible">
        {/* print header: shown only on paper */}
        <div className="hidden print:block">
          <h1 className="text-[18px] font-black">PHI LONG · BÁO CÁO CÔNG VIỆC</h1>
          <p className="text-[12px]">Kỳ báo cáo: {periodLabel}{filterLabel ? ` · Lọc: ${filterLabel}` : ''} · In ngày {show(today)}</p>
        </div>

        <div className="card shrink-0 flex flex-wrap items-center gap-3 px-4 py-2.5 print:hidden">
          <h2 className="text-[15px] font-black text-blue-700 mr-1">BÁO CÁO CÔNG VIỆC</h2>
          <select className={sel} value={period} onChange={(e) => setPeriod(e.target.value as Period)} aria-label="Kỳ báo cáo">
            <option value="week">Tuần này</option><option value="month">Tháng này</option><option value="lastMonth">Tháng trước</option>
            <option value="quarter">Quý này</option><option value="year">Năm nay</option><option value="custom">Tuỳ chọn</option>
          </select>
          <input type="date" className={sel} value={period === 'custom' ? cFrom || from : from} disabled={period !== 'custom'} onChange={(e) => setCFrom(e.target.value)} aria-label="Từ ngày" />
          <input type="date" className={sel} value={period === 'custom' ? cTo || to : to} disabled={period !== 'custom'} onChange={(e) => setCTo(e.target.value)} aria-label="Đến ngày" />
          <select className={sel} value={source} onChange={(e) => setSource(e.target.value as any)} aria-label="Nguồn">
            <option value="all">Công việc + Hằng ngày</option><option value="work">Chỉ Công việc</option><option value="daily">Chỉ Công việc hằng ngày</option>
          </select>
          <button className="btn-secondary ml-auto" onClick={() => window.print()}>In báo cáo</button>
        </div>

        {flt && (
          <div className="flex shrink-0 flex-wrap items-center gap-2 text-sm print:hidden">
            <span className="text-ink-soft">Đang lọc theo</span>
            <span className="pill-blue inline-flex items-center gap-1">{filterLabel}<button onClick={() => setFlt(null)} aria-label="Bỏ lọc" className="ml-1"><X className="h-3.5 w-3.5" /></button></span>
            {flt.kind !== 'nha_thau' && <span className="text-[12px] text-ink-mute">Việc hằng ngày không có trường này nên không được tính.</span>}
          </div>
        )}

        <div className="shrink-0 grid grid-cols-2 gap-2 md:grid-cols-3 xl:grid-cols-6">
          <Kpi label="Giao trong kỳ" value={giaoAll} tone="text-blue-700" note={`${cur.aW} công việc · ${cur.dAll} hằng ngày`} delta={<Delta now={giaoAll} before={prevGiao} />} />
          <Kpi label="Tỷ lệ hoàn thành" value={pctTxt(compC)} tone="text-green-700" note="việc giao + hằng ngày trong kỳ" delta={<Delta now={compC} before={prevC} pts />} />
          <Kpi label="Đúng hạn" value={pctTxt(onTime)} tone="text-green-700" note={`${cur.aOnTime} / ${cur.aDone} việc đã xong`} delta={<Delta now={onTime} before={prevOnTime} pts />} />
          <Kpi label="Đã xong trong kỳ" value={doneAll} tone="text-green-700" note={`${cur.tLate} xong trễ hạn · ${cur.dDone} hằng ngày`} delta={<Delta now={doneAll} before={prevDone} />} />
          <Kpi label="Đang quá hạn" value={cur.over} tone={cur.over ? 'text-red-600' : 'text-green-700'} note={`1–7 ngày: ${cur.ob[0]} · 8–30: ${cur.ob[1]} · >30: ${cur.ob[2]}`} />
          <Kpi label="Trung vị ngày xong" value={cur.med ?? '—'} tone="text-navy-900" note="từ ngày giao đến ngày xong" />
        </div>

        <section className="card shrink-0 p-4">
          <div className="mb-2 flex flex-wrap items-baseline gap-2">
            <h3 className="text-[13px] font-black uppercase text-blue-700">Xu hướng 12 tháng</h3>
            <span className="text-[12px] text-ink-mute">Giao (xanh nhạt) · Xong (xanh lá) · số đỏ = xong trễ hạn · chỉ tính công việc, không gồm hằng ngày</span>
          </div>
          <Trend rows={trend} />
        </section>

        <section className="card flex shrink-0 flex-col overflow-hidden">
          <div className="px-4 py-2.5 border-b text-[13px] font-black uppercase text-blue-700">
            Theo nhân viên · {periodLabel} <span className="font-normal normal-case text-ink-mute">· bấm vào nhân viên để xem chi tiết{heavy ? ` · tải ≥ ${heavy} việc đang mở là quá tải` : ''}</span>
          </div>
          {people.length === 0 ? <p className="p-6 text-center text-ink-mute">Không có việc trong kỳ đã chọn.</p> : (<>
            <div className="space-y-2.5 p-3 lg:hidden">
              {people.map((p) => <PersonCard key={p.name} p={p} heavy={heavy} onOpen={() => setPop(p.name)} />)}
            </div>
            <div className="hidden overflow-x-auto lg:block">
              <table className="w-full text-[13px]">
                <thead className="bg-navy-50 text-[12px] font-bold text-navy-800">
                  <tr>
                    <th className="px-3 py-2 text-left">Nhân viên</th>
                    <th className="px-2 py-2 text-right" title="Việc được giao trong kỳ, kể cả làm cùng">Được giao</th>
                    <th className="px-2 py-2 text-right">Đã xong</th>
                    <th className="px-2 py-2 text-right">Tỷ lệ</th>
                    <th className="px-2 py-2 text-right">Đúng hạn</th>
                    <th className="px-2 py-2 text-right" title="Việc giao trong kỳ, đã xong nhưng quá hạn">Xong trễ</th>
                    <th className="px-2 py-2 text-right" title="Đang mở, đã quá hạn (tính đến hôm nay)">Quá hạn</th>
                    <th className="px-2 py-2 text-right">Đang mở</th>
                    <th className="px-2 py-2 text-right" title="Công việc hằng ngày: xong / tổng">Hằng ngày</th>
                    <th className="px-2 py-2 text-right" title="Số việc làm cùng, không phải người chính">Làm cùng</th>
                    <th className="px-3 py-2 text-left">Tải</th>
                  </tr>
                </thead>
                <tbody className="divide-y">
                  {people.map((p) => {
                    const a = p.a, c = pct(a.aDone + a.dDone, a.aW + a.dAll), load = a.aOpen + (a.dAll - a.dDone), hv = load >= heavy
                    return (
                      <tr key={p.name} onClick={() => setPop(p.name)} className="cursor-pointer hover:bg-select" title={`Xem chi tiết ${p.name}`}>
                        <td className="px-3 py-2 font-bold whitespace-nowrap">{p.name}</td>
                        <td className="px-2 py-2 text-right">{a.aW}</td>
                        <td className="px-2 py-2 text-right text-green-700">{a.aDone}</td>
                        <td className="px-2 py-2 text-right font-bold">{pctTxt(c)}</td>
                        <td className="px-2 py-2 text-right">{pctTxt(pct(a.aOnTime, a.aDone))}</td>
                        <td className="px-2 py-2 text-right text-red-600">{a.aDone - a.aOnTime || ''}</td>
                        <td className="px-2 py-2 text-right text-red-600">{a.over || ''}</td>
                        <td className="px-2 py-2 text-right">{a.aOpen || ''}</td>
                        <td className="px-2 py-2 text-right">{a.dDone}/{a.dAll}</td>
                        <td className="px-2 py-2 text-right text-blue-700">{p.co || ''}</td>
                        <td className="px-3 py-2">{hv ? <span className="pill-amber">Quá tải · {load}</span> : load ? <span className="text-ink-soft">{load}</span> : ''}</td>
                      </tr>
                    )
                  })}
                </tbody>
              </table>
            </div>
          </>)}
        </section>

        <section className="card shrink-0 overflow-hidden">
          <div className="flex flex-wrap items-center gap-2 border-b px-4 py-2.5">
            <h3 className="text-[13px] font-black uppercase text-blue-700 mr-auto">Phân tích theo</h3>
            <select className={sel} value={kind} onChange={(e) => setKind(e.target.value as Kind)} aria-label="Phân tích theo">
              {KINDS.map((k) => <option key={k.k} value={k.k}>{k.label}</option>)}
            </select>
          </div>
          {groups.length === 0 ? <p className="p-6 text-center text-ink-mute">Không có dữ liệu trong kỳ.</p> : (<>
            <div className="space-y-2 p-3 lg:hidden">
              {groups.sort((a, b) => b.a.over - a.a.over || b.a.aW - a.a.aW).map((g) => (
                <button key={g.key} type="button" onClick={() => setFlt(flt?.kind === kind && flt.value === g.key ? null : { kind, value: g.key })} className={`block w-full rounded-xl border p-3 text-left ${flt?.kind === kind && flt.value === g.key ? 'border-blue-500 bg-blue-50' : 'border-navy-200 bg-white'}`}>
                  <div className="flex items-center gap-2"><b className="min-w-0 flex-1 text-navy-900">{g.key}</b><span className="text-[12px] font-bold text-blue-700">{pctTxt(pct(g.a.aDone + g.a.dDone, g.a.aW + g.a.dAll))}</span></div>
                  <div className="mt-1 text-[12px] text-ink-soft">Giao {g.a.aW + g.a.dAll} · Xong {g.a.aDone + g.a.dDone} · Quá hạn <span className={g.a.over ? 'font-bold text-red-600' : ''}>{g.a.over}</span></div>
                </button>
              ))}
            </div>
            <table className="hidden w-full text-[13px] lg:table">
              <thead className="bg-navy-50 text-[12px] font-bold text-navy-800">
                <tr>
                  <th className="px-3 py-2 text-left">{KINDS.find((k) => k.k === kind)?.label}</th>
                  <th className="px-2 py-2 text-right">Giao</th><th className="px-2 py-2 text-right">Xong</th><th className="px-2 py-2 text-right">Tỷ lệ</th>
                  <th className="px-2 py-2 text-right">Đúng hạn</th><th className="px-2 py-2 text-right">Quá hạn</th><th className="px-2 py-2 text-right">Đang mở</th><th className="px-2 py-2 text-right">Hằng ngày</th>
                </tr>
              </thead>
              <tbody className="divide-y">
                {groups.sort((a, b) => b.a.over - a.a.over || b.a.aW - a.a.aW).map((g) => {
                  const on = flt?.kind === kind && flt.value === g.key
                  return (
                    <tr key={g.key} onClick={() => setFlt(on ? null : { kind, value: g.key })} className={`cursor-pointer hover:bg-select ${on ? 'bg-blue-50' : ''}`} title="Bấm để lọc cả trang theo nhóm này">
                      <td className="px-3 py-2 font-bold">{g.key}</td>
                      <td className="px-2 py-2 text-right">{g.a.aW}</td><td className="px-2 py-2 text-right text-green-700">{g.a.aDone}</td>
                      <td className="px-2 py-2 text-right font-bold">{pctTxt(pct(g.a.aDone + g.a.dDone, g.a.aW + g.a.dAll))}</td>
                      <td className="px-2 py-2 text-right">{pctTxt(pct(g.a.aOnTime, g.a.aDone))}</td>
                      <td className="px-2 py-2 text-right text-red-600">{g.a.over || ''}</td>
                      <td className="px-2 py-2 text-right">{g.a.aOpen || ''}</td>
                      <td className="px-2 py-2 text-right">{g.a.dAll ? `${g.a.dDone}/${g.a.dAll}` : ''}</td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </>)}
        </section>

        <section className="card shrink-0 overflow-hidden">
          <div className="flex flex-wrap items-baseline gap-2 border-b px-4 py-2.5">
            <h3 className="text-[13px] font-black uppercase text-red-600">Việc đang quá hạn · {overdue.length}</h3>
            <span className="text-[12px] text-ink-mute">tính đến hôm nay, của việc giao đến hết kỳ · sắp theo số ngày trễ</span>
          </div>
          {overdue.length === 0 ? <p className="p-6 text-center text-green-700 font-bold">Không có việc nào quá hạn.</p> : (<>
            <div className="space-y-2 p-3 lg:hidden">
              {overdue.slice(0, 100).map((x) => (
                <Link key={x.r.id} href={`/cong_viec?xem=${encodeURIComponent(x.r.id)}`} className="block rounded-xl border border-navy-200 bg-white p-3">
                  <div className="flex items-center gap-2"><span className="text-[12px] font-bold text-blue-700">{x.r.id}</span><span className="pill-red ml-auto">Trễ {x.over} ngày</span></div>
                  <div className="mt-1 text-[13.5px] font-bold text-navy-900">{x.r.noi_dung || '—'}</div>
                  <div className="mt-1 text-[12px] text-ink-soft">{x.roles[0]?.name} · {x.nt} · hạn {show(x.han)}</div>
                </Link>
              ))}
            </div>
            <div className="hidden overflow-x-auto lg:block">
              <table className="w-full text-[13px]">
                <thead className="bg-navy-50 text-[12px] font-bold text-navy-800">
                  <tr><th className="px-3 py-2 text-left">Mã</th><th className="px-2 py-2 text-left">Nội dung</th><th className="px-2 py-2 text-left">Người chính</th><th className="px-2 py-2 text-left">Nhà thầu</th><th className="px-2 py-2 text-center">Hạn</th><th className="px-2 py-2 text-center">Trễ</th><th className="px-2 py-2 text-center">Mở</th></tr>
                </thead>
                <tbody className="divide-y">
                  {overdue.slice(0, 100).map((x) => (
                    <tr key={x.r.id} className="hover:bg-select">
                      <td className="px-3 py-2 font-bold text-blue-700 whitespace-nowrap">{x.r.id}</td>
                      <td className="px-2 py-2 min-w-[260px]">{x.r.noi_dung || '—'}</td>
                      <td className="px-2 py-2 whitespace-nowrap">{x.roles[0]?.name}</td>
                      <td className="px-2 py-2 whitespace-nowrap">{x.nt}</td>
                      <td className="px-2 py-2 text-center whitespace-nowrap">{show(x.han)}</td>
                      <td className="px-2 py-2 text-center"><span className="pill-red">{x.over} ngày</span></td>
                      <td className="px-2 py-2 text-center"><Link href={`/cong_viec?xem=${encodeURIComponent(x.r.id)}`} className="btn-secondary btn-sm">Mở</Link></td>
                    </tr>
                  ))}
                </tbody>
              </table>
              {overdue.length > 100 && <p className="px-4 py-2 text-[12px] text-ink-mute">Hiện 100 việc đầu tiên trong {overdue.length}.</p>}
            </div>
          </>)}
        </section>
      </div>

      {popRow && <StaffPopup row={popRow} trend={series(popRow.items, popRow.ds, to.slice(0, 7), 6)} from={from} to={to} onClose={() => setPop(null)} />}
    </div>
  )
}

function Kpi({ label, value, tone, note, delta }: { label: string; value: number | string; tone: string; note?: string; delta?: ReactNode }) {
  return (
    <div className="rounded-[9px] border border-navy-200 bg-white px-4 py-2">
      <div className="text-[11.5px] font-bold uppercase text-ink-mute">{label}</div>
      <div className={`text-[26px] font-bold leading-tight ${tone}`}>{value}</div>
      {note && <div className="text-[11.5px] text-ink-mute">{note}</div>}
      {delta && <div className="mt-0.5 text-[11.5px] font-semibold">{delta}</div>}
    </div>
  )
}

/** change against the previous period of the same length; lower-is-better is not needed on this page */
function Delta({ now, before, pts }: { now: number | null; before: number | null; pts?: boolean }) {
  if (now === null || before === null) return null
  const d = now - before
  if (d === 0) return <span className="text-ink-mute">bằng kỳ trước</span>
  return <span className={d > 0 ? 'text-green-700' : 'text-red-600'}>{d > 0 ? '▲' : '▼'} {Math.abs(d)}{pts ? ' điểm' : ''} so kỳ trước</span>
}

function PersonCard({ p, heavy, onOpen }: { p: { name: string; a: Agg; co: number }; heavy: number; onOpen: () => void }) {
  const a = p.a, c = pct(a.aDone + a.dDone, a.aW + a.dAll), load = a.aOpen + (a.dAll - a.dDone)
  const stat = (l: string, v: number | string, t = '') => <div className="rounded-lg bg-canvas px-2 py-1.5 text-center"><div className={`text-[15px] font-extrabold tabular-nums ${t}`}>{v}</div><div className="text-[10.5px] leading-tight text-ink-mute">{l}</div></div>
  return (
    <button type="button" onClick={onOpen} className="block w-full rounded-2xl border border-navy-200 bg-white p-3.5 text-left shadow-[0_1px_2px_rgba(16,24,40,.06)]">
      <div className="flex items-center gap-2"><span className="text-[15px] font-extrabold text-navy-900">{p.name}</span>{load >= heavy && <span className="pill-amber">Quá tải</span>}<span className="ml-auto text-[12px] font-bold text-blue-700">{pctTxt(c)}</span></div>
      <div className="mt-1.5 h-2 overflow-hidden rounded-full bg-gray-200"><div className={`h-full ${(c ?? 0) >= 80 ? 'bg-green-600' : (c ?? 0) >= 50 ? 'bg-blue-500' : 'bg-amber-500'}`} style={{ width: `${c ?? 0}%` }} /></div>
      <div className="mt-2.5 grid grid-cols-4 gap-1.5">
        {stat('Giao', a.aW)}{stat('Xong', a.aDone, 'text-green-700')}{stat('Đúng hạn', pctTxt(pct(a.aOnTime, a.aDone)))}{stat('Quá hạn', a.over, a.over ? 'text-red-600' : '')}
        {stat('Đang mở', load)}{stat('Hằng ngày', `${a.dDone}/${a.dAll}`)}{stat('Làm cùng', p.co, 'text-blue-700')}{stat('Xong trễ', a.aDone - a.aOnTime, a.aDone - a.aOnTime ? 'text-red-600' : '')}
      </div>
    </button>
  )
}

/** SVG bars, scale to the widest month; numbers are in the tooltips and the late count sits above each finished bar */
function Trend({ rows }: { rows: Mon[] }) {
  const W = 720, H = 230, PAD = 24, base = H - 28
  const max = Math.max(1, ...rows.flatMap((r) => [r.giao, r.xong]))
  const slot = (W - PAD * 2) / rows.length, bw = Math.max(6, Math.min(16, slot * 0.3))
  const hgt = (v: number) => (v / max) * (base - 24)
  return (
    <svg viewBox={`0 0 ${W} ${H}`} className="h-auto w-full" role="img" aria-label="Giao và xong theo tháng, 12 tháng gần nhất">
      {[0.5, 1].map((t) => <line key={t} x1={PAD} x2={W - PAD} y1={base - t * (base - 24)} y2={base - t * (base - 24)} stroke="#e5e7eb" />)}
      <line x1={PAD} x2={W - PAD} y1={base} y2={base} stroke="#cbd5e1" />
      {rows.map((r, i) => {
        const x0 = PAD + i * slot + slot / 2
        return (
          <g key={r.m}>
            <rect x={x0 - bw - 1} y={base - hgt(r.giao)} width={bw} height={hgt(r.giao)} fill="#93c5fd"><title>{`${r.m}: giao ${r.giao}`}</title></rect>
            <rect x={x0 + 1} y={base - hgt(r.xong)} width={bw} height={hgt(r.xong)} fill="#16a34a"><title>{`${r.m}: xong ${r.xong}, trễ ${r.late}`}</title></rect>
            {r.late > 0 && <text x={x0 + 1 + bw / 2} y={base - hgt(r.xong) - 4} textAnchor="middle" fontSize="10" fill="#dc2626" fontWeight="700">{r.late}</text>}
            <text x={x0} y={H - 8} textAnchor="middle" fontSize="11" fill="#475569">{monthLabel(r.m)}</text>
          </g>
        )
      })}
    </svg>
  )
}

function StaffPopup({ row, trend, from, to, onClose }: { row: { name: string; items: WI[]; ds: DI[]; co: number; a: Agg }; trend: Mon[]; from: string; to: string; onClose: () => void }) {
  useEffect(() => { const h = (e: KeyboardEvent) => e.key === 'Escape' && onClose(); window.addEventListener('keydown', h); return () => window.removeEventListener('keydown', h) }, [onClose])
  const inR = (k: string | null) => !!k && k >= from && k <= to
  const a = row.a
  const role = (roles: Role[]) => { const m = roles.find((x) => x.name === row.name); return m ? (m.co ? 'Làm cùng' : 'Chính') : '' }
  const W = row.items.filter((x) => inR(x.giao) || (x.done && inR(x.xong))).sort((p, q) => q.over - p.over || (q.giao ?? '').localeCompare(p.giao ?? ''))
  const D = row.ds.filter((d) => inR(d.k)).sort((p, q) => Number(p.done) - Number(q.done) || (q.k ?? '').localeCompare(p.k ?? ''))
  const tag = (x: WI) => x.done ? (x.late ? <span className="pill-red">Xong trễ</span> : <span className="pill-green">Xong đúng hạn</span>) : x.over ? <span className="pill-red">Quá hạn {x.over} ngày</span> : <span className="pill-blue">{x.r.trang_thai || 'Chưa thực hiện'}</span>
  return (
    <div className="fixed inset-0 z-[90] flex items-center justify-center bg-black/45 p-3 print:hidden" onMouseDown={(e) => e.target === e.currentTarget && onClose()} role="dialog" aria-modal="true" aria-label={`Chi tiết ${row.name}`}>
      <div className="flex max-h-[94vh] w-full max-w-5xl flex-col overflow-hidden rounded-xl bg-white shadow-pop lg:w-[80vw] lg:max-w-none">
        <header className="flex shrink-0 items-start justify-between bg-[#0b1b40] px-5 py-3 text-white">
          <div><div className="text-xs">Chi tiết công việc · {show(from)} – {show(to)}</div><h2 className="text-[19px] font-bold">{row.name}</h2></div>
          <button onClick={onClose} aria-label="Đóng"><X className="h-6 w-6" /></button>
        </header>
        <div className="grid shrink-0 grid-cols-2 gap-2 px-5 py-3 md:grid-cols-4 xl:grid-cols-8">
          <K l="Được giao" v={a.aW} /><K l="Đã xong" v={a.aDone} c="text-green-700" /><K l="Tỷ lệ" v={pctTxt(pct(a.aDone + a.dDone, a.aW + a.dAll))} />
          <K l="Đúng hạn" v={pctTxt(pct(a.aOnTime, a.aDone))} c="text-green-700" /><K l="Xong trễ" v={a.aDone - a.aOnTime} c={a.aDone - a.aOnTime ? 'text-red-600' : ''} />
          <K l="Quá hạn" v={a.over} c={a.over ? 'text-red-600' : ''} /><K l="Hằng ngày" v={`${a.dDone}/${a.dAll}`} /><K l="Làm cùng" v={row.co} c="text-blue-700" />
        </div>
        <div className="min-h-0 flex-1 space-y-4 overflow-y-auto px-5 pb-4">
          <div>
            <h4 className="mb-1 text-[13px] font-black uppercase text-blue-700">Xu hướng 6 tháng</h4>
            <Trend rows={trend} />
          </div>
          <h4 className="text-[13px] font-black uppercase text-blue-700">Công việc · {W.length}</h4>
          {W.length ? (
            <div className="overflow-x-auto"><table className="w-full text-sm">
              <thead className="bg-navy-50 text-[12.5px] font-bold"><tr><th className="px-2 py-1.5 text-left">Nội dung</th><th className="px-2">Vai trò</th><th className="px-2">Giao</th><th className="px-2">Hạn</th><th className="px-2">Xong</th><th className="px-2">Kết quả</th></tr></thead>
              <tbody className="divide-y">{W.map((x) => (
                <tr key={x.r.id}><td className="px-2 py-1.5 min-w-[240px]">{x.r.noi_dung || '—'}</td><td className="px-2 text-center">{role(x.roles)}</td>
                  <td className="px-2 text-center whitespace-nowrap">{show(x.giao)}</td><td className="px-2 text-center whitespace-nowrap">{show(x.han)}</td>
                  <td className="px-2 text-center whitespace-nowrap">{show(x.xong)}</td><td className="px-2 text-center">{tag(x)}</td></tr>
              ))}</tbody></table></div>
          ) : <p className="text-sm text-ink-mute">Không có công việc trong kỳ.</p>}
          {D.length > 0 && (<>
            <h4 className="text-[13px] font-black uppercase text-blue-700">Công việc hằng ngày · {D.length}</h4>
            <div className="overflow-x-auto"><table className="w-full text-sm">
              <thead className="bg-navy-50 text-[12.5px] font-bold"><tr><th className="px-2 py-1.5 text-left">Nội dung</th><th className="px-2">Vai trò</th><th className="px-2">Ngày</th><th className="px-2">Kết quả</th></tr></thead>
              <tbody className="divide-y">{D.map((d) => (
                <tr key={d.r.id}><td className="px-2 py-1.5 min-w-[240px]">{d.r.noi_dung || '—'}</td><td className="px-2 text-center">{role(d.roles)}</td>
                  <td className="px-2 text-center whitespace-nowrap">{show(d.k)}</td><td className="px-2 text-center">{d.done ? <span className="pill-green">Đã xong</span> : <span className="pill-amber">Chưa xong</span>}</td></tr>
              ))}</tbody></table></div>
          </>)}
        </div>
        <footer className="shrink-0 flex justify-end border-t px-5 py-3"><button className="btn-primary" onClick={onClose}>Đóng</button></footer>
      </div>
    </div>
  )
}
