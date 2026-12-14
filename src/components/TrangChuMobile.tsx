'use client'
import Link from 'next/link'
import { useEffect, useState } from 'react'
import { useAutoRefresh } from '@/lib/useAutoRefresh'
import { docAnh, ghiAnh } from '@/lib/anhNhanh'
import { CalendarDays, CalendarClock, ChevronRight, ClipboardCheck, Loader2, MessageCircle, ShoppingCart, Wrench, type LucideIcon } from 'lucide-react'

/** Trang chủ trên điện thoại: lời chào, thẻ "Việc của tôi hôm nay" và các thẻ thao tác nhanh (chỉ hiện module được xem). */
type Data = {
  ten: string; coNhanVien: boolean
  quyen: { viec: boolean; baoTri: boolean; hangNgay: boolean; deXuat: boolean; duyet: boolean }
  canLam: number; quaHan: number; baoTriDenHan: number
  baoTri: { tong: number; dauTien: string | null }
  hangNgay: { tong: number; chua: number }
  deXuat: { soLuong: number; choToiDuyet: boolean }
}

const loiChao = () => {
  const h = Number(new Intl.DateTimeFormat('en-GB', { hour: 'numeric', timeZone: 'Asia/Ho_Chi_Minh' }).format(new Date()))
  return h < 11 ? 'Xin chào buổi sáng' : h < 14 ? 'Xin chào buổi trưa' : h < 18 ? 'Xin chào buổi chiều' : 'Xin chào buổi tối'
}

function The({ href, onClick, Icon, title, sub, canhBao }: { href?: string; onClick?: () => void; Icon: LucideIcon; title: string; sub: string; canhBao?: boolean }) {
  const inner = (
    <>
      <span className="grid h-11 w-11 shrink-0 place-items-center rounded-xl bg-white/10"><Icon className="h-[22px] w-[22px]" strokeWidth={1.9} /></span>
      <span className="min-w-0 flex-1">
        <span className="block text-[15.5px] font-bold">{title}</span>
        <span className={`mt-0.5 block truncate text-[13px] ${canhBao ? 'font-semibold text-[#ffb4b7]' : 'text-[#a9b8d6]'}`}>{sub}</span>
      </span>
      <ChevronRight className="h-5 w-5 shrink-0 text-[#a9b8d6]" />
    </>
  )
  const cls = 'flex w-full min-w-0 items-center gap-3.5 rounded-2xl border border-white/20 px-4 py-3.5 text-left transition active:bg-white/10'
  return href ? <Link href={href} className={cls}>{inner}</Link> : <button type="button" onClick={onClick} className={cls}>{inner}</button>
}

export default function TrangChuMobile() {
  const [d, setD] = useState<Data | null>(null)
  const [err, setErr] = useState('')
  const [chua, setChua] = useState(0)
  const [chao, setChao] = useState('Xin chào')
  // số lần trước hiện ngay, số mới thay vào khi tải xong
  const tai = () => fetch('/api/trang_chu', { cache: 'no-store' }).then((r) => r.json()).then((j) => { if (j.success) { setD(j); setErr(''); ghiAnh('trang_chu', j) } else setErr(j.error || 'Không tải được') }).catch(() => setErr('Mất kết nối mạng'))
  useEffect(() => {
    setChao(loiChao())
    const a = docAnh<Data>('trang_chu'); if (a) setD(a)
    tai()
    fetch('/api/chat/unread', { cache: 'no-store' }).then((r) => r.json()).then((j) => { if (j.success) setChua(j.unread) }).catch(() => {})
  }, []) // eslint-disable-line react-hooks/exhaustive-deps
  useAutoRefresh(tai, 30_000, ['cong_viec', 'cong_viec_hang_ngay', 'lich_bao_tri', 'nhat_ky_bao_tri', 'de_xuat'])
  const moChat = () => window.dispatchEvent(new CustomEvent('pl-open-chat'))

  return (
    <div className="flex-1 bg-[linear-gradient(180deg,#1b3360_0%,#13274a_40%,#0b1830_75%,#070f1f_100%)] px-5 pb-6 pt-5 text-white">
      <p className="text-[14px] text-[#a9b8d6]">{chao}</p>
      <p className="mt-0.5 text-[24px] font-extrabold leading-tight">{d?.ten ?? ' '}</p>

      {err && <p role="alert" className="mt-4 rounded-xl bg-red-500/15 px-3.5 py-2.5 text-[13.5px] text-[#ffb4b7] ring-1 ring-red-400/40">{err}</p>}
      {!d && !err && <div className="mt-10 grid place-items-center"><Loader2 className="h-7 w-7 animate-spin text-[#a9b8d6]" /></div>}

      {d && (
        <>
          <Link href={d.quyen.viec ? '/cong_viec' : '#'} className="mt-5 block rounded-[20px] bg-[linear-gradient(135deg,#ef4a4e,#b41e24)] p-[18px] shadow-[0_12px_30px_rgba(0,0,0,.35)]">
            <p className="text-[13px] opacity-90">Việc của tôi hôm nay</p>
            {d.coNhanVien ? (
              <div className="mt-2 flex gap-6">
                <div><b className="text-[30px] leading-none tabular-nums">{d.canLam}</b><small className="mt-1 block text-[12px] opacity-85">cần làm</small></div>
                <div><b className="text-[30px] leading-none tabular-nums">{d.quaHan}</b><small className="mt-1 block text-[12px] opacity-85">quá hạn</small></div>
                <div><b className="text-[30px] leading-none tabular-nums">{d.baoTriDenHan}</b><small className="mt-1 block text-[12px] opacity-85">bảo trì đến hạn</small></div>
              </div>
            ) : <p className="mt-2 text-[14px]">Tài khoản chưa gắn với nhân viên nên chưa có việc riêng. Nhờ quản trị gắn nhân viên trong mục Người dùng.</p>}
          </Link>

          <p className="mb-2.5 mt-6 text-[12.5px] font-bold tracking-[.08em] text-[#a9b8d6]">THAO TÁC NHANH</p>
          <div className="grid grid-cols-1 gap-2.5">
            {d.quyen.baoTri && <The href="/lich_bao_tri" Icon={Wrench} title="Ghi nhận bảo trì" canhBao={d.baoTriDenHan > 0}
              sub={d.baoTri.dauTien ?? (d.coNhanVien ? 'Không có kế hoạch nào sắp đến hạn' : 'Mở kế hoạch bảo trì')} />}
            {d.quyen.viec && <The href="/cong_viec" Icon={ClipboardCheck} title="Công việc" canhBao={d.quaHan > 0}
              sub={d.coNhanVien ? (d.canLam ? `${d.canLam} việc cần làm${d.quaHan ? `, ${d.quaHan} quá hạn` : ''}` : 'Không có việc nào đang chờ bạn') : 'Danh sách công việc'} />}
            {d.quyen.hangNgay && <The href="/cong_viec_hang_ngay" Icon={CalendarClock} title="Công việc hằng ngày"
              sub={!d.hangNgay.tong ? 'Hôm nay chưa có việc nào' : d.hangNgay.chua ? `${d.hangNgay.chua}/${d.hangNgay.tong} việc hôm nay chưa xong` : `Đã xong cả ${d.hangNgay.tong} việc hôm nay`} />}
            {d.quyen.deXuat && <The href="/de_xuat?loai_de_xuat=MUA_VAT_TU" Icon={ShoppingCart} title="Đề xuất" canhBao={d.deXuat.choToiDuyet && d.deXuat.soLuong > 0}
              sub={d.deXuat.choToiDuyet ? (d.deXuat.soLuong ? `${d.deXuat.soLuong} đề xuất chờ bạn duyệt` : 'Không có đề xuất chờ duyệt') : (d.deXuat.soLuong ? `${d.deXuat.soLuong} đề xuất của bạn đang chờ duyệt` : 'Tạo đề xuất mua vật tư, thiết bị')} />}
            <The onClick={moChat} Icon={MessageCircle} title="Tin nhắn" sub={chua ? `${chua} tin chưa đọc` : 'Trao đổi nội bộ'} canhBao={chua > 0} />
            <The href="/lich" Icon={CalendarDays} title="Lịch tổng" sub="Hạn việc, bảo trì, khách hẹn, hợp đồng" />
          </div>
        </>
      )}
    </div>
  )
}
