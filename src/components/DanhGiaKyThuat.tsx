'use client'
import { useCallback, useEffect, useState } from 'react'
import { ChevronLeft, ChevronRight, Loader2, Printer, Users, X } from 'lucide-react'
import { TEN_LOAI, TIEU_CHI_TAY, DU_LIEU_TOI_THIEU, type DongDanhGia, type KeyTay } from '@/lib/danhGia'
import { htmlInDanhGia } from '@/lib/danhGiaIn'

/** Đánh giá kỹ thuật: xếp hạng các nhân viên được chọn trong một kỳ (60 điểm tự động + 40 điểm quản lý chấm). */
type Loai = 'thang' | 'quy' | 'nam'
type NV = { id: string; ho_ten: string; chuc_vu: string | null; phong_ban: string | null }
type Viec = { id: string; noi_dung: string | null; muc_do: string | null; ngay: string; deadline: string | null; ngay_hoan_thanh: string | null; canh_bao: string | null }
type ChiTietNV = { viec: Viec[]; lamCung: Viec[]; baoTri: { id: string; ngay: string; hang_muc: string; vi_tri: string; han: string | null }[]; hangNgay: { id: string; noi_dung: string | null; ngay: string; trang_thai: string | null }[] }
type Data = { ky: string; ten: string; from: string; to: string; chot: string; macDinh: boolean; ids: string[]; nhanVien: NV[]; rows: DongDanhGia[]; chiTiet: Record<string, ChiTietNV> }
const dmy = (iso: string | null) => (iso ? `${iso.slice(8, 10)}/${iso.slice(5, 7)}/${iso.slice(0, 4)}` : '—')

const homNay = () => new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Ho_Chi_Minh' }).format(new Date())
const kyHienTai = (l: Loai) => { const [y, m] = homNay().split('-').map(Number); return l === 'nam' ? `${y}` : l === 'quy' ? `${y}-Q${Math.ceil(m / 3)}` : `${y}-${String(m).padStart(2, '0')}` }
function dichKy(ky: string, n: number) {
  let m = /^(\d{4})-(\d{2})$/.exec(ky)
  if (m) { const d = new Date(Date.UTC(+m[1], +m[2] - 1 + n, 1)); return `${d.getUTCFullYear()}-${String(d.getUTCMonth() + 1).padStart(2, '0')}` }
  m = /^(\d{4})-Q(\d)$/.exec(ky)
  if (m) { const t = +m[1] * 4 + (+m[2] - 1) + n; return `${Math.floor(t / 4)}-Q${(t % 4) + 1}` }
  return String(+ky + n)
}
const so = (v: number | null) => (v === null ? '—' : new Intl.NumberFormat('vi-VN', { maximumFractionDigits: 1 }).format(v))
const MAU: Record<string, string> = { A: 'bg-emerald-100 text-emerald-800', B: 'bg-sky-100 text-sky-800', C: 'bg-amber-100 text-amber-800', D: 'bg-red-100 text-red-700' }

export default function DanhGiaKyThuat() {
  const [loai, setLoai] = useState<Loai>('quy')
  const [ky, setKy] = useState(() => kyHienTai('quy'))
  const [d, setD] = useState<Data | null>(null)
  const [err, setErr] = useState('')
  const [busy, setBusy] = useState(false)
  const [xem, setXem] = useState<string | null>(null)
  const [chon, setChon] = useState(false)

  const tai = useCallback(async () => {
    setBusy(true); setErr('')
    try {
      const j = await fetch(`/api/danh_gia?ky=${encodeURIComponent(ky)}`).then((r) => r.json())
      if (!j.success) throw new Error(j.error)
      setD(j)
    } catch (e: any) { setErr(e.message || 'Không tải được đánh giá') } finally { setBusy(false) }
  }, [ky])
  useEffect(() => { tai() }, [tai])

  const ten = (id: string) => d?.nhanVien.find((n) => n.id === id)?.ho_ten ?? id
  const doiLoai = (l: Loai) => { setLoai(l); setKy(kyHienTai(l)) }
  const dong = d?.rows.find((r) => r.id === xem) ?? null
  const inBang = () => {
    if (!d) return
    const w = window.open('', '_blank')
    if (!w) { setErr('Trình duyệt chặn cửa sổ in. Hãy cho phép cửa sổ bật lên rồi bấm lại.'); return }
    const luc = new Intl.DateTimeFormat('vi-VN', { timeZone: 'Asia/Ho_Chi_Minh', dateStyle: 'short', timeStyle: 'short' }).format(new Date())
    w.document.open(); w.document.write(htmlInDanhGia(d, luc)); w.document.close()
  }

  return (
    <div className="space-y-3 p-3 lg:p-5">
      <div className="flex flex-wrap items-center gap-2 print:hidden">
        <div className="inline-flex rounded-lg border border-navy-200 bg-white p-0.5">
          {([['thang', 'Tháng'], ['quy', 'Quý'], ['nam', 'Năm']] as [Loai, string][]).map(([v, l]) => (
            <button key={v} type="button" onClick={() => doiLoai(v)} className={`h-8 rounded-md px-3 text-[13px] font-bold ${loai === v ? 'bg-navy-900 text-white' : 'text-ink-soft hover:bg-navy-50'}`}>{l}</button>
          ))}
        </div>
        <div className="inline-flex items-center rounded-lg border border-navy-200 bg-white">
          <button type="button" aria-label="Kỳ trước" onClick={() => setKy(dichKy(ky, -1))} className="grid h-8 w-8 place-items-center hover:bg-navy-50"><ChevronLeft className="h-4 w-4" /></button>
          <span className="min-w-[110px] px-2 text-center text-[13px] font-bold text-navy-900">{d?.ky === ky ? d.ten : ky}</span>
          <button type="button" aria-label="Kỳ sau" onClick={() => setKy(dichKy(ky, 1))} className="grid h-8 w-8 place-items-center hover:bg-navy-50"><ChevronRight className="h-4 w-4" /></button>
        </div>
        {busy && <Loader2 className="h-4 w-4 animate-spin text-ink-mute" />}
        <div className="ml-auto flex gap-2">
          <button type="button" onClick={() => setChon(true)} disabled={!d} className="btn-secondary h-8 gap-1.5 px-3 text-[13px]"><Users className="h-4 w-4" />Chọn nhân viên ({d?.ids.length ?? 0})</button>
          <button type="button" disabled={!d} onClick={inBang} className="btn-secondary h-8 gap-1.5 px-3 text-[13px]"><Printer className="h-4 w-4" />In bảng phân tích</button>
        </div>
      </div>

      {err && <p className="rounded-lg bg-red-50 px-3 py-2 text-[13px] text-red-700">{err}</p>}

      {d && (
        <section className="rounded-xl border border-navy-200 bg-white">
          <div className="border-b border-navy-100 px-4 py-2.5">
            <h2 className="text-[13.5px] font-black uppercase text-[#c4121f]">Xếp hạng kỹ thuật · {d.ten}</h2>
            <p className="text-[12px] text-ink-mute">
              60 điểm tự động từ công việc, việc hằng ngày và bảo trì (Khối lượng 20 · Đúng hạn 20 · Hoàn thành 10 · Tồn đọng 10) + 40 điểm quản lý chấm. Chưa chấm thì tổng là <b>tạm tính</b> từ phần tự động.
              Dưới {DU_LIEU_TOI_THIEU} đầu việc (công việc, làm cùng, bảo trì, hằng ngày) trong kỳ: chưa đủ dữ liệu, không xếp hạng. Số liệu tính đến {d.chot.split('-').reverse().join('/')}. Bấm vào một người để xem chi tiết và chấm điểm.
            </p>
          </div>
          {/* phone: one card per person (rank, name, total, grade); tap for the full breakdown */}
          <ul className="divide-y divide-navy-100 md:hidden">
            {d.rows.map((r) => (
              <li key={r.id}>
                <button type="button" onClick={() => setXem(r.id)} className={`flex w-full items-center gap-3 px-4 py-3 text-left active:bg-navy-50 ${r.duDuLieu ? '' : 'text-ink-mute'}`}>
                  <span className="grid h-9 w-9 shrink-0 place-items-center rounded-full bg-navy-50 text-[15px] font-black text-navy-900">{r.hang ?? '—'}</span>
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-[14.5px] font-bold text-navy-900">{ten(r.id)}</span>
                    <span className="block text-[12px] text-ink-mute">{r.so.dauViec} đầu việc{r.so.quaHan ? <> · <b className="text-red-600">{r.so.quaHan} quá hạn</b></> : ''}</span>
                    <span className="mt-1 block">{r.duDuLieu
                      ? <span className={`rounded-full px-2 py-0.5 text-[11.5px] font-bold ${MAU[r.xepLoai]}`}>{r.xepLoai} · {TEN_LOAI[r.xepLoai]}{r.tamTinh ? ' (tạm)' : ''}</span>
                      : <span className="text-[12px]">Chưa đủ dữ liệu</span>}</span>
                  </span>
                  <span className="shrink-0 text-right tabular-nums">
                    <span className="block text-[22px] font-black leading-none text-navy-900">{so(r.tong)}{r.tamTinh && <span className="text-[12px] font-semibold text-amber-700">*</span>}</span>
                    <span className="text-[11px] text-ink-mute">/100</span>
                  </span>
                </button>
              </li>
            ))}
            {!d.rows.length && <li className="px-4 py-6 text-center text-ink-mute">Chưa chọn nhân viên nào để đánh giá.</li>}
          </ul>
          <div className="hidden overflow-x-auto md:block">
            <table className="w-full min-w-[1180px] text-[13px] tabular-nums">
              <thead><tr className="border-b border-navy-200 text-left text-[12px] text-ink-mute">
                <th className="px-3 py-2">Hạng</th><th className="px-2 py-2">Nhân viên</th>
                <th className="px-2 py-2 text-right" title="Công việc là người chính">Công việc</th>
                <th className="px-2 py-2 text-right" title="Công việc làm cùng">Làm cùng</th>
                <th className="px-2 py-2 text-right" title="Việc hằng ngày đã xong / tổng">Hằng ngày</th>
                <th className="px-2 py-2 text-right" title="Lần bảo trì không trễ / tổng">Bảo trì</th>
                <th className="px-2 py-2 text-right" title="Công việc đang quá hạn">Quá hạn</th>
                <th className="px-2 py-2 text-right">Khối lượng<br /><span className="font-normal">/20</span></th>
                <th className="px-2 py-2 text-right">Đúng hạn<br /><span className="font-normal">/20</span></th>
                <th className="px-2 py-2 text-right">Hoàn thành<br /><span className="font-normal">/10</span></th>
                <th className="px-2 py-2 text-right">Tồn đọng<br /><span className="font-normal">/10</span></th>
                <th className="px-2 py-2 text-right">Tự động<br /><span className="font-normal">/60</span></th>
                <th className="px-2 py-2 text-right">Chấm tay<br /><span className="font-normal">/40</span></th>
                <th className="px-2 py-2 text-right">Tổng<br /><span className="font-normal">/100</span></th>
                <th className="px-3 py-2">Xếp loại</th>
              </tr></thead>
              <tbody>
                {d.rows.map((r) => (
                  <tr key={r.id} onClick={() => setXem(r.id)} className={`cursor-pointer border-b border-navy-100 hover:bg-navy-50 ${r.duDuLieu ? '' : 'text-ink-mute'}`}>
                    <td className="px-3 py-2 font-black text-navy-900">{r.hang ?? '—'}</td>
                    <td className="px-2 py-2"><div className="font-bold text-navy-900">{ten(r.id)}</div><div className="text-[11.5px] text-ink-mute">{r.id} · {r.so.dauViec} đầu việc</div></td>
                    <td className="px-2 py-2 text-right">{r.so.viecChinh ? <>{r.so.daXong}/{r.so.viecChinh}</> : '—'}</td>
                    <td className="px-2 py-2 text-right">{r.so.lamCung || '—'}</td>
                    <td className="px-2 py-2 text-right">{r.so.hangNgay ? <>{r.so.hangNgayXong}/{r.so.hangNgay}</> : '—'}</td>
                    <td className="px-2 py-2 text-right">{r.so.baoTri ? <>{r.so.baoTriDungHan}/{r.so.baoTri}</> : '—'}</td>
                    <td className={`px-2 py-2 text-right ${r.so.quaHan ? 'font-bold text-red-600' : ''}`}>{r.so.quaHan || '—'}</td>
                    <td className="px-2 py-2 text-right">{so(r.khoiLuong)}</td>
                    <td className="px-2 py-2 text-right">{so(r.dungHan)}</td>
                    <td className="px-2 py-2 text-right">{so(r.hoanThanh)}</td>
                    <td className={`px-2 py-2 text-right ${r.tonDong < 10 ? 'text-red-600' : ''}`}>{so(r.tonDong)}</td>
                    <td className="px-2 py-2 text-right font-semibold">{so(r.tuDong)}</td>
                    <td className="px-2 py-2 text-right">{r.tay === null ? <span className="text-[12px] text-amber-700">Chưa chấm</span> : so(r.tay)}</td>
                    <td className="px-2 py-2 text-right text-[14.5px] font-black text-navy-900">{so(r.tong)}{r.tamTinh && <span className="ml-0.5 text-[11px] font-semibold text-amber-700">*</span>}</td>
                    <td className="px-3 py-2">{r.duDuLieu
                      ? <span className={`rounded-full px-2 py-0.5 text-[12px] font-bold ${MAU[r.xepLoai]}`}>{r.xepLoai} · {TEN_LOAI[r.xepLoai]}{r.tamTinh ? ' (tạm)' : ''}</span>
                      : <span className="text-[12px]">Chưa đủ dữ liệu</span>}</td>
                  </tr>
                ))}
                {!d.rows.length && <tr><td colSpan={15} className="px-3 py-6 text-center text-ink-mute">Chưa chọn nhân viên nào để đánh giá.</td></tr>}
              </tbody>
            </table>
          </div>
          <p className="px-4 py-2 text-[11.5px] text-ink-mute">* Tạm tính: chưa có điểm quản lý chấm, tổng = phần tự động quy về thang 100.</p>
        </section>
      )}

      {dong && d && <ChiTiet r={dong} ct={d.chiTiet?.[dong.id]} ten={ten(dong.id)} ky={d.ky} tenKy={d.ten} onClose={() => setXem(null)} onSaved={tai} />}
      {chon && d && <ChonNhanVien d={d} onClose={() => setChon(false)} onSaved={() => { setChon(false); tai() }} />}
    </div>
  )
}

function Hop({ title, onClose, children }: { title: string; onClose: () => void; children: React.ReactNode }) {
  useEffect(() => { const f = (e: KeyboardEvent) => e.key === 'Escape' && onClose(); window.addEventListener('keydown', f); return () => window.removeEventListener('keydown', f) }, [onClose])
  return (
    <div className="fixed inset-0 z-[90] flex items-center justify-center p-3 print:hidden" role="dialog" aria-modal="true">
      <div className="absolute inset-0 bg-navy-950/50" onClick={onClose} />
      <div className="relative flex max-h-[92dvh] w-full max-w-2xl flex-col overflow-y-auto rounded-2xl bg-white shadow-pop">
        <div className="sticky top-0 flex items-center gap-2 border-b border-navy-100 bg-white px-4 py-3">
          <h3 className="min-w-0 flex-1 truncate text-[15px] font-black text-navy-900">{title}</h3>
          <button type="button" aria-label="Đóng" onClick={onClose} className="grid h-8 w-8 place-items-center rounded-lg hover:bg-navy-50"><X className="h-4 w-4" /></button>
        </div>
        <div className="space-y-3 p-4">{children}</div>
      </div>
    </div>
  )
}

function ChiTiet({ r, ct, ten, ky, tenKy, onClose, onSaved }: { r: DongDanhGia; ct?: ChiTietNV; ten: string; ky: string; tenKy: string; onClose: () => void; onSaved: () => void }) {
  const [f, setF] = useState<Record<string, string>>(() => ({ ...Object.fromEntries(TIEU_CHI_TAY.map((t) => [t.key, String(r.cham?.[t.key] ?? '')])), nhan_xet: r.cham?.nhan_xet ?? '' }))
  const [msg, setMsg] = useState<{ ok: boolean; t: string } | null>(null)
  const [busy, setBusy] = useState(false)
  const s = r.so
  const dongTinh: [string, string, string][] = [
    ['Khối lượng', so(r.khoiLuong), `${so(s.diemCong)} điểm công: ${s.viecChinh} việc chính (Gấp ×2, Quan trọng ×1,5), ${s.lamCung} làm cùng ×0,5, ${s.baoTri} lần bảo trì ×1, ${s.hangNgay} việc hằng ngày ×0,1. Người cao nhất được 20.`],
    ['Đúng hạn', so(r.dungHan), s.coHan ? `${so(s.dungHan)}/${so(s.coHan)} điểm công đúng hạn: công việc có hạn (đã xong hoặc đã quá hạn), ${s.baoTriDungHan}/${s.baoTri} lần bảo trì không trễ chu kỳ, việc hằng ngày xong trong ngày.` : 'Không có việc có hạn trong kỳ: không tính.'],
    ['Hoàn thành', so(r.hoanThanh), s.canLam ? `${so(s.daLam)}/${so(s.canLam)} điểm công đã làm: ${s.daXong}/${s.denHan} công việc đến hạn đã xong, ${s.baoTri} lần bảo trì (mỗi kế hoạch đang trễ tính là một lần chưa làm), ${s.hangNgayXong}/${s.hangNgay} việc hằng ngày.` : 'Không có dữ liệu: không tính.'],
    ['Tồn đọng', so(r.tonDong), `10 − 2 × ${s.quaHan} việc đang quá hạn − ${s.keHoachTre} kế hoạch bảo trì đang trễ.`],
  ]
  const luu = async () => {
    setBusy(true); setMsg(null)
    try {
      const j = await fetch('/api/danh_gia', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ loai: 'cham', ky, id_nhan_vien: r.id, ...f }) }).then((x) => x.json())
      if (!j.success) throw new Error(j.error)
      setMsg({ ok: true, t: j.message }); onSaved()
    } catch (e: any) { setMsg({ ok: false, t: e.message || 'Không lưu được' }) } finally { setBusy(false) }
  }
  return (
    <Hop title={`${ten} · ${tenKy}`} onClose={onClose}>
      <div className="flex flex-wrap gap-4">
        <div><div className="text-[12px] font-semibold text-ink-mute">Hạng</div><div className="text-[22px] font-black text-navy-900">{r.hang ?? '—'}</div></div>
        <div><div className="text-[12px] font-semibold text-ink-mute">Tổng điểm</div><div className="text-[22px] font-black text-navy-900">{so(r.tong)}{r.tamTinh && <span className="text-[13px] text-amber-700"> tạm tính</span>}</div></div>
        <div><div className="text-[12px] font-semibold text-ink-mute">Xếp loại</div><div className="text-[22px] font-black text-navy-900">{r.duDuLieu ? `${r.xepLoai} · ${TEN_LOAI[r.xepLoai]}` : 'Chưa đủ dữ liệu'}</div></div>
      </div>
      <table className="w-full text-[13px]">
        <tbody>{dongTinh.map(([k, v, g]) => (
          <tr key={k} className="border-b border-navy-100 align-top"><td className="py-1.5 pr-2 font-bold text-navy-900">{k}</td><td className="py-1.5 pr-3 text-right font-black tabular-nums">{v}</td><td className="py-1.5 text-[12.5px] text-ink-soft">{g}</td></tr>
        ))}</tbody>
      </table>
      {ct && <DanhSach ct={ct} />}
      <div className="rounded-xl border border-navy-200 p-3">
        <div className="mb-2 text-[13px] font-black text-navy-900">Quản lý chấm (1–5 mỗi tiêu chí, quy đổi ×2)</div>
        <div className="grid gap-2 sm:grid-cols-2">
          {TIEU_CHI_TAY.map((t) => (
            <label key={t.key} className="flex items-center justify-between gap-2 text-[13px]">
              <span>{t.label}</span>
              <select className="input h-9 w-20" value={f[t.key]} onChange={(e) => setF({ ...f, [t.key as KeyTay]: e.target.value })}>
                <option value="">—</option>{[1, 2, 3, 4, 5].map((n) => <option key={n} value={n}>{n}</option>)}
              </select>
            </label>
          ))}
        </div>
        <textarea className="input mt-2 min-h-[64px] w-full text-[13px]" placeholder="Nhận xét (không bắt buộc)" value={f.nhan_xet} onChange={(e) => setF({ ...f, nhan_xet: e.target.value })} />
        {r.cham?.nguoi_cham && <p className="mt-1 text-[11.5px] text-ink-mute">Lần chấm gần nhất: {r.cham.nguoi_cham}{r.cham.luc ? ` · ${new Date(r.cham.luc).toLocaleString('vi-VN', { timeZone: 'Asia/Ho_Chi_Minh' })}` : ''}</p>}
        <div className="mt-2 flex items-center gap-2">
          <button type="button" disabled={busy} onClick={luu} className="btn-primary h-9 px-4 text-[13px]">{busy ? 'Đang lưu…' : 'Lưu điểm chấm'}</button>
          {msg && <span className={`text-[12.5px] ${msg.ok ? 'text-emerald-700' : 'text-red-600'}`}>{msg.t}</span>}
        </div>
      </div>
    </Hop>
  )
}

const TRANG_VIEC: Record<string, string> = { 'HOÀN THÀNH': 'text-emerald-700', 'QUÁ HẠN': 'text-red-600' }
function Nhom({ title, n, children }: { title: string; n: string; children: React.ReactNode }) {
  return (
    <details className="rounded-xl border border-navy-200">
      <summary className="flex cursor-pointer items-center gap-2 px-3 py-2 text-[13px] font-black text-navy-900"><span className="flex-1">{title}</span><span className="rounded-full bg-navy-100 px-2 py-0.5 text-[12px] tabular-nums">{n}</span></summary>
      <div className="max-h-72 overflow-y-auto border-t border-navy-100">{children}</div>
    </details>
  )
}
const Trong = () => <p className="px-3 py-2 text-[12.5px] text-ink-mute">Không có trong kỳ.</p>
function BangViec({ ds }: { ds: Viec[] }) {
  if (!ds.length) return <Trong />
  return (
    <table className="w-full text-[12.5px]"><tbody>{ds.map((v) => (
      <tr key={v.id} className="border-b border-navy-100 align-top">
        <td className="whitespace-nowrap px-3 py-1.5 font-semibold text-navy-800">{v.id}</td>
        <td className="px-2 py-1.5">{v.noi_dung || '—'}{v.muc_do && v.muc_do !== 'Bình thường' && <span className="ml-1 text-[11.5px] font-bold text-amber-700">{v.muc_do}</span>}</td>
        <td className="whitespace-nowrap px-2 py-1.5 text-right text-ink-mute">hạn {dmy(v.deadline)}<br />xong {dmy(v.ngay_hoan_thanh)}</td>
        <td className={`whitespace-nowrap px-3 py-1.5 text-right text-[11.5px] font-bold ${TRANG_VIEC[v.canh_bao ?? ''] ?? 'text-ink-soft'}`}>{v.canh_bao ?? ''}</td>
      </tr>
    ))}</tbody></table>
  )
}
function DanhSach({ ct }: { ct: ChiTietNV }) {
  const xongViec = ct.viec.filter((v) => v.canh_bao === 'HOÀN THÀNH').length
  const btDung = ct.baoTri.filter((b) => !b.han || b.ngay <= b.han).length
  const hnXong = ct.hangNgay.filter((h) => /hoàn thành/i.test(h.trang_thai ?? '') && !/chưa/i.test(h.trang_thai ?? '')).length
  return (
    <div className="space-y-2">
      <div className="text-[13px] font-black text-navy-900">Danh sách đầu việc trong kỳ</div>
      <Nhom title="Công việc (người chính)" n={`${xongViec}/${ct.viec.length} xong`}><BangViec ds={ct.viec} /></Nhom>
      <Nhom title="Công việc làm cùng" n={`${ct.lamCung.length}`}><BangViec ds={ct.lamCung} /></Nhom>
      <Nhom title="Bảo trì" n={`${btDung}/${ct.baoTri.length} không trễ`}>
        {ct.baoTri.length ? <table className="w-full text-[12.5px]"><tbody>{ct.baoTri.map((b) => {
          const tre = b.han && b.ngay > b.han
          return (
            <tr key={b.id} className="border-b border-navy-100">
              <td className="whitespace-nowrap px-3 py-1.5 font-semibold text-navy-800">{dmy(b.ngay)}</td>
              <td className="px-2 py-1.5">{b.hang_muc}<span className="ml-1 text-ink-mute">· {b.vi_tri}</span></td>
              <td className={`whitespace-nowrap px-3 py-1.5 text-right text-[11.5px] font-bold ${tre ? 'text-red-600' : 'text-emerald-700'}`}>{b.han ? (tre ? `trễ, hạn ${dmy(b.han)}` : `đúng hạn ${dmy(b.han)}`) : 'lần đầu'}</td>
            </tr>
          )
        })}</tbody></table> : <Trong />}
      </Nhom>
      <Nhom title="Công việc hằng ngày" n={`${hnXong}/${ct.hangNgay.length} xong`}>
        {ct.hangNgay.length ? <table className="w-full text-[12.5px]"><tbody>{ct.hangNgay.map((h) => (
          <tr key={h.id} className="border-b border-navy-100">
            <td className="whitespace-nowrap px-3 py-1.5 font-semibold text-navy-800">{dmy(h.ngay)}</td>
            <td className="px-2 py-1.5">{h.noi_dung || '—'}</td>
            <td className="whitespace-nowrap px-3 py-1.5 text-right text-[11.5px] text-ink-soft">{h.trang_thai ?? ''}</td>
          </tr>
        ))}</tbody></table> : <Trong />}
      </Nhom>
    </div>
  )
}

function ChonNhanVien({ d, onClose, onSaved }: { d: Data; onClose: () => void; onSaved: () => void }) {
  const [sel, setSel] = useState(() => new Set(d.ids))
  const [err, setErr] = useState('')
  const [busy, setBusy] = useState(false)
  const bat = (id: string) => setSel((s) => { const n = new Set(s); if (n.has(id)) n.delete(id); else n.add(id); return n })
  const luu = async () => {
    setBusy(true); setErr('')
    try {
      const j = await fetch('/api/danh_gia', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ loai: 'chon', ids: [...sel] }) }).then((x) => x.json())
      if (!j.success) throw new Error(j.error)
      onSaved()
    } catch (e: any) { setErr(e.message || 'Không lưu được') } finally { setBusy(false) }
  }
  return (
    <Hop title="Chọn nhân viên được đánh giá" onClose={onClose}>
      {d.macDinh && <p className="rounded-lg bg-sky-50 px-3 py-2 text-[12.5px] text-sky-800">Đang dùng danh sách mặc định: nhân viên phòng Kỹ thuật đang làm việc, trừ vị trí quản lý. Lưu lại để giữ danh sách của bạn.</p>}
      <div className="grid gap-1 sm:grid-cols-2">
        {d.nhanVien.map((n) => (
          <label key={n.id} className="flex cursor-pointer items-center gap-2 rounded-lg px-2 py-1.5 text-[13px] hover:bg-navy-50">
            <input type="checkbox" checked={sel.has(n.id)} onChange={() => bat(n.id)} />
            <span className="min-w-0"><span className="font-bold text-navy-900">{n.ho_ten}</span><span className="block truncate text-[11.5px] text-ink-mute">{n.id} · {[n.chuc_vu, n.phong_ban].filter(Boolean).join(' · ')}</span></span>
          </label>
        ))}
      </div>
      {err && <p className="text-[12.5px] text-red-600">{err}</p>}
      <div className="flex gap-2"><button type="button" disabled={busy} onClick={luu} className="btn-primary h-9 px-4 text-[13px]">{busy ? 'Đang lưu…' : `Lưu (${sel.size} người)`}</button><button type="button" onClick={onClose} className="btn-secondary h-9 px-4 text-[13px]">Hủy</button></div>
    </Hop>
  )
}
