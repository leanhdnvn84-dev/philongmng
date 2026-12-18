'use client'

// "Lập biên bản nghiệm thu" cho công việc / đề xuất: chọn ảnh trước-sau → AI soạn nháp (hoặc tự điền) → sửa → In / Word / PDF.
// Không lưu gì vào hệ thống; muốn lưu thì tải PDF rồi đính kèm.
import { useEffect, useRef, useState } from 'react'
import { Camera, FileDown, FileText, Loader2, Plus, Printer, Sparkles, X } from 'lucide-react'
import Portal from '@/components/Portal'
import { shrink } from '@/components/Attachments'
import { downloadPdf, downloadWord, printHtml } from '@/lib/proposalDoc'
import { bienBanHtml, tenFile, type BienBan, type DongKL } from '@/lib/nghiemThuDoc'

type Row = Record<string, any>
type Anh = { file: File; url: string }
const homNay = () => new Date(Date.now() + 7 * 36e5).toISOString().slice(0, 10)
const dongTrong = (): DongKL => ({ ten: '', dvt: '', so_luong: '', ghi_chu: '' })
const dataUrl = (f: File) => new Promise<string>((res, rej) => { const r = new FileReader(); r.onload = () => res(String(r.result)); r.onerror = rej; r.readAsDataURL(f) })

export const coNghiemThu = (bang: string, r: Row | null | undefined) =>
  !!r?.id && ((bang === 'cong_viec' && /hoàn thành/i.test(String(r.trang_thai ?? ''))) || (bang === 'de_xuat' && r.trang_thai === 'Đã duyệt'))

export default function NghiemThu({ bang, row, onClose }: { bang: 'cong_viec' | 'de_xuat'; row: Row; onClose: () => void }) {
  const [truoc, setTruoc] = useState<Anh[]>([])
  const [sau, setSau] = useState<Anh[]>([])
  const [bb, setBb] = useState<BienBan | null>(null)
  const [busy, setBusy] = useState('')
  const [err, setErr] = useState('')
  const inTruoc = useRef<HTMLInputElement>(null), inSau = useRef<HTMLInputElement>(null)

  useEffect(() => {
    document.body.style.overflow = 'hidden'
    const k = (e: KeyboardEvent) => { if (e.key === 'Escape') onClose() }
    window.addEventListener('keydown', k)
    return () => { window.removeEventListener('keydown', k); document.body.style.overflow = '' }
  }, [onClose])
  useEffect(() => () => { [...truoc, ...sau].forEach((a) => URL.revokeObjectURL(a.url)) }, []) // eslint-disable-line react-hooks/exhaustive-deps

  const them = async (files: File[], set: typeof setTruoc) => {
    const nho = await Promise.all(files.slice(0, 4).map((f) => shrink(f, 1600)))
    set((a) => [...a, ...nho.map((file) => ({ file, url: URL.createObjectURL(file) }))].slice(0, 4))
  }
  const khung = (ma: string, info?: Record<string, string | null>): BienBan => ({
    ma: `NT-${ma}`, ma_ho_so: ma, tieu_de: info?.ten ?? String(row.noi_dung ?? row.muc_dich_ly_do ?? ''), ngay: homNay(), dia_diem: info?.khu_vuc ?? String(row.khu_vuc ?? ''),
    ben_thuc_hien: info?.thuc_hien ?? '', ben_kiem_tra: '', noi_dung: '', khoi_luong: [dongTrong()], danh_gia: '', ket_luan: '', anh: [],
  })

  const soan = async () => {
    setErr(''); setBusy('AI đang soạn nháp…')
    try {
      const fd = new FormData(); fd.append('bang', bang); fd.append('id', String(row.id))
      truoc.forEach((a) => fd.append('truoc', a.file)); sau.forEach((a) => fd.append('sau', a.file))
      const r = await fetch('/api/ai/nghiem_thu', { method: 'POST', body: fd })
      const j = await r.json().catch(() => ({ success: false, error: 'Lỗi mạng' }))
      if (!j.success) throw new Error(j.error || 'Không soạn được')
      const d = j.data as { tieu_de: string; noi_dung: string; khoi_luong: { ten: string; dvt: string; so_luong: number | null; ghi_chu: string }[]; danh_gia: string; ket_luan: string }
      const k = khung(String(row.id), j.ho_so)
      setBb({ ...k, tieu_de: d.tieu_de || k.tieu_de, noi_dung: d.noi_dung, danh_gia: d.danh_gia, ket_luan: d.ket_luan,
        khoi_luong: d.khoi_luong.length ? d.khoi_luong.map((x) => ({ ten: x.ten, dvt: x.dvt, so_luong: x.so_luong != null ? String(x.so_luong) : '', ghi_chu: x.ghi_chu })) : [dongTrong()] })
    } catch (e: any) { setErr(e.message) } finally { setBusy('') }
  }

  const xuat = async (kieu: 'print' | 'word' | 'pdf') => {
    if (!bb) return
    setBusy(kieu === 'pdf' ? 'Đang tạo PDF…' : 'Đang chuẩn bị…')
    try {
      const anh = kieu === 'word' ? [...truoc, ...sau].map(() => ({ src: '', nhom: 'truoc' as const })) : [
        ...(await Promise.all(truoc.map(async (a) => ({ src: await dataUrl(a.file), nhom: 'truoc' as const })))),
        ...(await Promise.all(sau.map(async (a) => ({ src: await dataUrl(a.file), nhom: 'sau' as const })))),
      ]
      const html = bienBanHtml({ ...bb, anh }, location.origin, kieu)
      if (kieu === 'print') printHtml(html)
      else if (kieu === 'word') downloadWord(html, tenFile(bb))
      else await downloadPdf(html, tenFile(bb))
    } catch { setErr('Không tạo được tệp') } finally { setBusy('') }
  }

  const set = (p: Partial<BienBan>) => setBb((b) => (b ? { ...b, ...p } : b))
  const setKL = (i: number, p: Partial<DongKL>) => setBb((b) => (b ? { ...b, khoi_luong: b.khoi_luong.map((k, x) => (x === i ? { ...k, ...p } : k)) } : b))

  const vungAnh = (ten: string, list: Anh[], setL: typeof setTruoc, ref: React.RefObject<HTMLInputElement>) => (
    <div className="rounded-xl border border-navy-200 p-3">
      <div className="mb-2 flex items-center"><b className="flex-1 text-[13.5px] text-navy-900">{ten} <span className="font-normal text-ink-mute">({list.length}/4)</span></b>
        <input ref={ref} type="file" accept="image/*" multiple hidden onChange={(e) => { const f = Array.from(e.target.files ?? []); e.target.value = ''; them(f, setL) }} />
        <button type="button" className="btn-secondary h-8 text-[12.5px]" disabled={list.length >= 4 || !!busy} onClick={() => ref.current?.click()}><Camera className="h-4 w-4" />Thêm ảnh</button></div>
      {list.length ? (
        <div className="grid grid-cols-4 gap-2">{list.map((a, i) => (
          <div key={a.url} className="relative aspect-square overflow-hidden rounded-lg border border-navy-200 bg-navy-50">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={a.url} alt={`${ten} ${i + 1}`} className="h-full w-full object-cover" />
            <button type="button" aria-label={`Bỏ ${ten} ${i + 1}`} onClick={() => setL((l) => l.filter((x) => x !== a))} className="absolute right-1 top-1 grid h-6 w-6 place-items-center rounded-full bg-white/90 text-red-600 shadow"><X className="h-3.5 w-3.5" /></button>
          </div>))}</div>
      ) : <p className="text-[12.5px] text-ink-mute">Chưa có ảnh</p>}
    </div>
  )

  return (
    <Portal>
      <div className="fixed inset-0 z-[95] flex items-center justify-center p-3 sm:p-6 print:hidden" role="dialog" aria-modal="true" aria-label="Lập biên bản nghiệm thu">
        <div className="pl-fade absolute inset-0 bg-navy-950/50" onClick={onClose} />
        <div className="pl-sheet relative flex max-h-[92dvh] w-full max-w-4xl flex-col overflow-hidden rounded-2xl bg-white shadow-pop">
          <div className="flex items-center gap-3 bg-[#0b1b40] px-4 py-3 text-white lg:px-5">
            <div className="min-w-0 flex-1"><h2 className="truncate text-[17px] font-extrabold">Lập biên bản nghiệm thu</h2><div className="text-xs opacity-80">{row.id}</div></div>
            <button onClick={onClose} aria-label="Đóng" className="grid h-9 w-9 place-items-center rounded-full bg-white/15 hover:bg-white/25"><X className="h-5 w-5" /></button>
          </div>

          <div className="min-h-0 flex-1 overflow-y-auto px-4 py-3 lg:px-5">
            <div className="grid gap-3 md:grid-cols-2">
              {vungAnh('Ảnh trước', truoc, setTruoc, inTruoc)}
              {vungAnh('Ảnh sau', sau, setSau, inSau)}
            </div>
            <div className="mt-3 flex flex-wrap items-center gap-2">
              <button type="button" className="btn-primary !bg-violet-700 hover:!bg-violet-800" disabled={!!busy || (!truoc.length && !sau.length)} onClick={soan}>
                {busy && !bb ? <Loader2 className="h-4 w-4 animate-spin" /> : <Sparkles className="h-4 w-4" />}{bb ? 'Soạn lại bằng AI' : 'AI soạn nháp'}</button>
              {!bb && <button type="button" className="btn-secondary" disabled={!!busy} onClick={() => setBb(khung(String(row.id)))}>Tự điền (không dùng AI)</button>}
              <span className="text-[12px] text-ink-mute">Ảnh chỉ gửi cho AI khi bấm “AI soạn nháp”. Biên bản không tự lưu vào hệ thống.</span>
            </div>
            {busy && <p role="status" className="mt-2 text-[13px] text-ink-soft"><Loader2 className="mr-1 inline h-4 w-4 animate-spin" />{busy}</p>}
            {err && <p role="alert" className="mt-2 rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-sm font-semibold text-red-700">{err}</p>}

            {bb && (
              <div className="mt-4 space-y-3 border-t border-navy-200 pt-4">
                <p className="rounded-lg border border-amber-300 bg-amber-50 px-3 py-2 text-[13px] text-amber-900">Đây là bản nháp. Đọc kỹ, sửa cho đúng thực tế trước khi in và ký.</p>
                <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
                  <label className="col-span-2 block"><span className="label">Hạng mục</span><input className="input" value={bb.tieu_de} maxLength={200} onChange={(e) => set({ tieu_de: e.target.value })} /></label>
                  <label className="block"><span className="label">Ngày nghiệm thu</span><input type="date" className="input" value={bb.ngay} onChange={(e) => set({ ngay: e.target.value })} /></label>
                  <label className="block"><span className="label">Địa điểm</span><input className="input" value={bb.dia_diem} maxLength={150} onChange={(e) => set({ dia_diem: e.target.value })} /></label>
                  <label className="col-span-2 block"><span className="label">Bên thực hiện</span><input className="input" value={bb.ben_thuc_hien} maxLength={150} onChange={(e) => set({ ben_thuc_hien: e.target.value })} /></label>
                  <label className="col-span-2 block"><span className="label">Bên kiểm tra</span><input className="input" value={bb.ben_kiem_tra} maxLength={150} onChange={(e) => set({ ben_kiem_tra: e.target.value })} /></label>
                </div>
                <label className="block"><span className="label">1. Nội dung công việc đã thực hiện</span><textarea className="input" rows={5} value={bb.noi_dung} maxLength={4000} onChange={(e) => set({ noi_dung: e.target.value })} /></label>
                <div>
                  <span className="label">2. Khối lượng, vật tư sử dụng</span>
                  <div className="space-y-2">{bb.khoi_luong.map((k, i) => (
                    <div key={i} className="grid grid-cols-[1fr_70px_80px_36px] gap-2 md:grid-cols-[1fr_80px_90px_1fr_36px]">
                      <input className="input" aria-label={`Hạng mục ${i + 1}`} placeholder="Hạng mục / vật tư" value={k.ten} onChange={(e) => setKL(i, { ten: e.target.value })} />
                      <input className="input text-center" aria-label={`ĐVT ${i + 1}`} placeholder="ĐVT" value={k.dvt} onChange={(e) => setKL(i, { dvt: e.target.value })} />
                      <input className="input text-center" aria-label={`Khối lượng ${i + 1}`} placeholder="SL" value={k.so_luong} onChange={(e) => setKL(i, { so_luong: e.target.value })} />
                      <input className="input col-span-3 md:col-span-1" aria-label={`Ghi chú ${i + 1}`} placeholder="Ghi chú" value={k.ghi_chu} onChange={(e) => setKL(i, { ghi_chu: e.target.value })} />
                      <button type="button" aria-label={`Xóa dòng ${i + 1}`} onClick={() => set({ khoi_luong: bb.khoi_luong.length > 1 ? bb.khoi_luong.filter((_, x) => x !== i) : [dongTrong()] })} className="row-start-1 col-start-4 grid h-9 w-9 place-items-center rounded-lg border border-red-200 text-red-600 hover:bg-red-50 md:col-start-5"><X className="h-4 w-4" /></button>
                    </div>))}</div>
                  <button type="button" className="btn-secondary mt-2" onClick={() => set({ khoi_luong: [...bb.khoi_luong, dongTrong()] })}><Plus className="h-4 w-4" />Thêm dòng</button>
                </div>
                <label className="block"><span className="label">3. Đánh giá chất lượng</span><textarea className="input" rows={3} value={bb.danh_gia} maxLength={2000} onChange={(e) => set({ danh_gia: e.target.value })} /></label>
                <label className="block"><span className="label">4. Kết luận</span><textarea className="input" rows={2} value={bb.ket_luan} maxLength={500} onChange={(e) => set({ ket_luan: e.target.value })} /></label>
              </div>
            )}
          </div>

          <div className="flex flex-wrap justify-end gap-2 border-t border-navy-200 bg-navy-50 px-4 py-2.5 lg:px-5 lg:py-3">
            <button type="button" className="btn-secondary h-11 flex-1 sm:flex-none lg:h-9" onClick={onClose}>Đóng</button>
            <button type="button" className="btn-secondary h-11 flex-1 sm:flex-none lg:h-9" disabled={!bb || !!busy} onClick={() => xuat('word')}><FileText className="h-4 w-4" />Word</button>
            <button type="button" className="btn-secondary h-11 flex-1 sm:flex-none lg:h-9" disabled={!bb || !!busy} onClick={() => xuat('pdf')}><FileDown className="h-4 w-4" />PDF</button>
            <button type="button" className="btn-primary h-11 flex-1 sm:flex-none lg:h-9" disabled={!bb || !!busy} onClick={() => xuat('print')}><Printer className="h-4 w-4" />In</button>
          </div>
        </div>
      </div>
    </Portal>
  )
}
