'use client'
import { useCallback, useEffect, useMemo, useState } from 'react'
import { Loader2, RotateCw, Save, Send, Eye, CopyCheck } from 'lucide-react'
import { ALERT_CODES } from '@/lib/resources'
import { useConfirm } from '@/components/ConfirmDialog'

/** V191 "Cấu hình gửi email", gọn trong một màn hình: mỗi cảnh báo một dòng, sửa tại chỗ, nhật ký gửi bên dưới. */
type Cfg = {
  id: string; ma_canh_bao: string; ten_canh_bao: string | null; bat: boolean; so_ngay_bao_truoc: number | null; gio_gui: string | null
  email_nhan: string | null; gui_nguoi_thuc_hien: string | null; gui_nguoi_lam_cung: string | null; gui_nguoi_giao: string | null; ghi_chu: string | null
}
type Log = { id: string; ngay_gui: string | null; ma_canh_bao: string | null; nguoi_nhan: string | null; trang_thai: string | null; tieu_de: string | null; noi_dung: string | null }

const STAFF = [['gui_nguoi_thuc_hien', 'Thực hiện'], ['gui_nguoi_lam_cung', 'Làm cùng'], ['gui_nguoi_giao', 'Giao việc']] as const
const EDIT = ['bat', 'so_ngay_bao_truoc', 'email_nhan', 'gui_nguoi_thuc_hien', 'gui_nguoi_lam_cung', 'gui_nguoi_giao'] as const
// chỉ các cảnh báo việc mới biết ai liên quan; ba ô này không làm gì với loại khác
const HAS_STAFF = new Set(['CONG_VIEC_QUA_HAN', 'CONG_VIEC_CU_CHUA_XONG', 'CVHN_CHUA_XONG'])
// cảnh báo hệ thống kiểm tra được hôm nay (các loại còn lại giữ từ V191 nhưng chưa kiểm tra)
const SUPPORTED = new Set(['CONG_VIEC_QUA_HAN', 'CONG_VIEC_CU_CHUA_XONG', 'CVHN_CHUA_XONG', 'BAO_TRI_SAP_HAN', 'BAO_TRI_DEN_HAN', 'DE_XUAT_CHO_DUYET', 'KHO_VAT_TU_SAP_HET', 'KHACH_THUE_SAP_HET_HAN'])
const on = (v: unknown) => /^(bật|bat|true|1|có|co|x)$/i.test(String(v ?? '').trim())
const STATE: Record<string, [string, string]> = { DA_GUI: ['Đã gửi', 'pill-green'], GUI: ['Đã gửi', 'pill-green'], LOI: ['Lỗi', 'pill-red'] }
const when = (iso: string | null) => { if (!iso) return '—'; const d = new Date(iso); return isNaN(d.getTime()) ? iso : new Intl.DateTimeFormat('vi-VN', { timeZone: 'Asia/Ho_Chi_Minh', day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' }).format(d) }

async function api(url: string, init?: RequestInit) {
  const r = await fetch(url, { ...init, headers: { 'Content-Type': 'application/json' } })
  const j = await r.json().catch(() => null)
  if (r.status === 401) { window.location.href = '/login'; throw new Error('Phiên đăng nhập đã hết') }
  if (!r.ok || !j?.success) throw new Error(j?.error || 'Có lỗi xảy ra')
  return j
}

export default function EmailAlerts({ canEdit }: { canEdit: boolean }) {
  const [saved, setSaved] = useState<Cfg[]>([])
  const [rows, setRows] = useState<Cfg[]>([])
  const [logs, setLogs] = useState<Log[]>([])
  const [loading, setLoading] = useState(true)
  const [busy, setBusy] = useState('')
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null)
  const [chung, setChung] = useState('')
  const [confirm, dialog] = useConfirm()

  const load = useCallback(async () => {
    setLoading(true)
    try {
      const [c, l] = await Promise.all([api('/api/cau_hinh_email_canh_bao?pageSize=200'), api('/api/nhat_ky_email_canh_bao?pageSize=200')])
      setSaved(c.data); setRows(c.data); setLogs(l.data)
      setChung((x) => x || c.data[0]?.email_nhan || '')
    } catch (e: any) { setMsg({ ok: false, text: e.message }) } finally { setLoading(false) }
  }, [])
  useEffect(() => { load() }, [load])

  const set = (id: string, k: keyof Cfg, v: any) => setRows((rs) => rs.map((r) => (r.id === id ? { ...r, [k]: v } : r)))
  const dirty = useMemo(() => rows.filter((r) => { const s = saved.find((x) => x.id === r.id); return !s || EDIT.some((k) => String(r[k] ?? '') !== String(s[k] ?? '')) }), [rows, saved])
  const onCount = rows.filter((r) => r.bat).length
  const lanCuoi = (code: string) => logs.find((l) => l.ma_canh_bao === code && (l.trang_thai === 'DA_GUI' || l.trang_thai === 'GUI'))
  const today = new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Ho_Chi_Minh' }).format(new Date())

  async function saveAll() {
    if (!dirty.length) { setMsg({ ok: true, text: 'Không có thay đổi nào cần lưu.' }); return true }
    setBusy('save'); setMsg(null)
    try {
      for (const r of dirty) {
        const s = saved.find((x) => x.id === r.id)!
        const patch: Record<string, any> = {}
        for (const k of EDIT) if (String(r[k] ?? '') !== String(s[k] ?? '')) patch[k] = r[k]
        await api(`/api/cau_hinh_email_canh_bao/${r.id}`, { method: 'PATCH', body: JSON.stringify(patch) })
      }
      setSaved(rows); setMsg({ ok: true, text: `Đã lưu ${dirty.length} cảnh báo.` }); return true
    } catch (e: any) { setMsg({ ok: false, text: 'Chưa lưu hết: ' + e.message }); await load(); return false } finally { setBusy('') }
  }
  async function run(send: boolean) {
    if (dirty.length && !(await saveAll())) return
    if (send && !(await confirm(`Gửi email ngay cho ${onCount} cảnh báo đang bật?\n\nMỗi loại chỉ gửi một lần trong ngày. Loại đã gửi hôm nay sẽ được bỏ qua.`, { title: 'Gửi ngay', okLabel: 'Gửi ngay' }))) return
    setBusy(send ? 'send' : 'preview'); setMsg(null)
    try {
      const j = await api('/api/cau_hinh_email_canh_bao/_/chay_ngay', { method: 'POST', body: JSON.stringify({ che_do: send ? 'Gửi thật ngay bây giờ' : 'Xem trước (không gửi mail)' }) })
      setMsg({ ok: true, text: j.data?.message ?? 'Đã chạy.' }); if (send) await load()
    } catch (e: any) { setMsg({ ok: false, text: e.message }) } finally { setBusy('') }
  }
  const applyAll = () => { setRows((rs) => rs.map((r) => ({ ...r, email_nhan: chung.trim() || r.email_nhan }))); setMsg({ ok: true, text: 'Đã điền email nhận cho tất cả cảnh báo. Bấm “Lưu tất cả” để lưu.' }) }

  const lastErr = logs.find((l) => l.trang_thai === 'LOI')
  const lastOk = logs.find((l) => l.trang_thai === 'DA_GUI' || l.trang_thai === 'GUI')
  const failing = lastErr && (!lastOk || String(lastErr.ngay_gui) > String(lastOk.ngay_gui))
  const btn = 'btn-secondary h-8 whitespace-nowrap px-2.5 text-[12.5px]'

  return (
    <div className="flex min-h-0 flex-1 flex-col gap-2 px-4 py-2 lg:px-5">
      {dialog}
      <div className="flex shrink-0 flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap items-baseline gap-x-3">
          <h1 className="text-[20px] font-black text-navy-900">Cấu hình gửi email</h1>
          <span className={`text-[12.5px] font-bold ${failing ? 'text-red-700' : 'text-green-700'}`}>● Tự động 08:00 mỗi ngày · {onCount}/{rows.length} bật{failing ? ' · lần gửi gần nhất lỗi' : ''}</span>
        </div>
        <div className="flex flex-wrap gap-1.5">
          {canEdit && <button className={btn} onClick={applyAll}><CopyCheck className="h-3.5 w-3.5" />Áp dụng email nhận</button>}
          {canEdit && <button className="btn-primary h-8 whitespace-nowrap px-2.5 text-[12.5px]" onClick={saveAll} disabled={busy === 'save'}>{busy === 'save' ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Save className="h-3.5 w-3.5" />}Lưu{dirty.length ? ` (${dirty.length})` : ''}</button>}
          {canEdit && <button className={btn} onClick={() => run(true)} disabled={!!busy}>{busy === 'send' ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Send className="h-3.5 w-3.5" />}Gửi ngay</button>}
          {canEdit && <button className={btn} onClick={() => run(false)} disabled={!!busy}>{busy === 'preview' ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Eye className="h-3.5 w-3.5" />}Xem trước</button>}
          <button className={btn} onClick={load} disabled={loading} aria-label="Làm mới"><RotateCw className={`h-3.5 w-3.5 ${loading ? 'animate-spin' : ''}`} /></button>
        </div>
      </div>

      <div className="flex shrink-0 items-center gap-2">
        <input className="input h-8 flex-1 text-[13px]" aria-label="Email nhận dùng chung" placeholder="Email nhận dùng chung (cách nhau bằng dấu ;)" value={chung} onChange={(e) => setChung(e.target.value)} disabled={!canEdit} />
        <span className="hidden text-[12px] text-ink-mute md:inline">Thư gửi từ hộp Gmail của hệ thống. Giờ gửi cố định 08:00.</span>
      </div>

      {msg && <p role="status" className={`shrink-0 rounded-[8px] border px-3 py-1.5 text-[12.5px] font-semibold ${msg.ok ? 'border-green-200 bg-green-50 text-green-800' : 'border-red-200 bg-red-50 text-red-800'}`}>{msg.text}</p>}

      <div className="card flex min-h-0 flex-1 flex-col">
        <div className="hidden md:grid shrink-0 md:grid-cols-[28px_minmax(0,2.3fr)_64px_minmax(0,1.6fr)_minmax(0,1.6fr)_112px] gap-x-2 border-b border-navy-200 bg-navy-50 px-2.5 py-1.5 text-[11.5px] font-extrabold uppercase text-navy-900">
          <span>Bật</span><span>Cảnh báo</span><span>Báo trước</span><span>Gửi cho nhân viên</span><span>Email nhận</span><span>Lần gửi cuối</span>
        </div>
        <div className="min-h-0 flex-1 overflow-y-auto">
          {loading && !rows.length && <p className="p-4 text-center text-[13px] text-ink-mute"><Loader2 className="mr-2 inline h-4 w-4 animate-spin" />Đang tải…</p>}
          {rows.map((r) => {
            const name = r.ten_canh_bao || ALERT_CODES[r.ma_canh_bao] || r.ma_canh_bao
            const changed = dirty.some((d) => d.id === r.id)
            const last = lanCuoi(r.ma_canh_bao)
            const homNay = last && String(last.ngay_gui ?? '').slice(0, 10) === today
            return (
              <div key={r.id} className={`grid grid-cols-[28px_minmax(0,1fr)_76px] md:grid-cols-[28px_minmax(0,2.3fr)_64px_minmax(0,1.6fr)_minmax(0,1.6fr)_112px] items-center gap-x-2 gap-y-1.5 border-b border-navy-100 px-2.5 py-2.5 md:py-1.5 ${changed ? 'bg-amber-50' : ''}`}>
                <input type="checkbox" className="h-4 w-4 accent-[#d91828]" aria-label={`Bật ${name}`} checked={!!r.bat} disabled={!canEdit} onChange={(e) => set(r.id, 'bat', e.target.checked)} />
                <div className="min-w-0">
                  <div className="text-[13.5px] font-bold leading-tight text-navy-900 md:truncate md:text-[13px]" title={name}>{name}</div>
                  {!SUPPORTED.has(r.ma_canh_bao) && <div className="truncate text-[11.5px] text-amber-700">Chưa kiểm tra được loại này</div>}
                </div>
                <input type="number" min={0} className="input h-8 w-full px-2 text-[12.5px] md:h-7" placeholder="ngày" title="Báo trước (ngày)" aria-label={`Báo trước ${name}`} value={r.so_ngay_bao_truoc ?? ''} disabled={!canEdit} onChange={(e) => set(r.id, 'so_ngay_bao_truoc', e.target.value === '' ? null : Number(e.target.value))} />
                <div className="col-span-2 col-start-2 flex flex-wrap gap-x-3 gap-y-0.5 text-[12.5px] text-navy-900 md:col-span-1 md:col-start-auto md:gap-x-2.5 md:text-[12px]">
                  {STAFF.map(([k, lab]) => (
                    <label key={k} className={`flex items-center gap-1 ${HAS_STAFF.has(r.ma_canh_bao) ? '' : 'opacity-40'}`}>
                      <input type="checkbox" className="h-3.5 w-3.5 accent-[#d91828]" checked={on(r[k])} disabled={!canEdit || !HAS_STAFF.has(r.ma_canh_bao)} onChange={(e) => set(r.id, k, e.target.checked ? 'BẬT' : 'TẮT')} />{lab}
                    </label>
                  ))}
                </div>
                <input className="input col-span-2 col-start-2 h-8 w-full truncate px-2 text-[12.5px] md:col-span-1 md:col-start-auto md:h-7" placeholder="Email nhận" aria-label={`Email nhận ${name}`} value={r.email_nhan ?? ''} disabled={!canEdit} onChange={(e) => set(r.id, 'email_nhan', e.target.value)} />
                <div className="col-span-2 col-start-2 text-[12px] tabular-nums text-ink-soft md:col-span-1 md:col-start-auto">
                  <span className="md:hidden">Gửi lần cuối: </span>{last ? <>{when(last.ngay_gui)} {homNay && <span className="pill-green ml-0.5">hôm nay</span>}</> : '—'}
                </div>
              </div>
            )
          })}
        </div>
      </div>

      <div className="card shrink-0">
        <h2 className="border-b border-navy-100 px-2.5 py-1 text-[12px] font-extrabold uppercase text-navy-900">Nhật ký gửi gần đây</h2>
        <div className="max-h-[150px] overflow-y-auto">
          {!logs.length && <p className="px-2.5 py-2 text-[12.5px] text-ink-mute">Chưa có lần gửi nào.</p>}
          {logs.slice(0, 12).map((l) => {
            const st = STATE[String(l.trang_thai)] ?? [l.trang_thai || '—', 'pill-amber']
            return (
              <div key={l.id} className="grid grid-cols-[84px_minmax(0,1fr)_auto] md:grid-cols-[96px_minmax(0,1.4fr)_96px_minmax(0,2fr)] items-center gap-y-0.5 gap-x-2 border-b border-navy-50 px-2.5 py-1 text-[12px]">
                <span className="tabular-nums text-ink-mute">{when(l.ngay_gui)}</span>
                <span className="truncate font-semibold text-navy-900">{ALERT_CODES[String(l.ma_canh_bao)] ?? l.ma_canh_bao}</span>
                <span className="min-w-0 overflow-hidden"><span className={`${st[1]} max-w-full truncate`}>{st[0]}</span></span>
                <span className="col-span-3 truncate text-ink-soft md:col-span-1" title={l.noi_dung ?? undefined}>{l.trang_thai === 'LOI' && l.noi_dung ? l.noi_dung : l.tieu_de || '—'}</span>
              </div>
            )
          })}
        </div>
      </div>
    </div>
  )
}
