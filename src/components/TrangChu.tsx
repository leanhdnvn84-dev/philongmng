'use client'
import { useEffect, useState } from 'react'
import MasterCalendar from '@/components/MasterCalendar'
import TrangChuMobile from '@/components/TrangChuMobile'

/** Trang chủ: điện thoại (< 1024px) xem bảng việc của tôi, máy tính xem Lịch tổng như cũ. Chỉ tải phần đang hiện. */
export default function TrangChu() {
  const [dt, setDt] = useState<boolean | null>(null)
  useEffect(() => {
    const m = window.matchMedia('(max-width: 1023px)')
    const on = () => setDt(m.matches)
    on(); m.addEventListener('change', on)
    return () => m.removeEventListener('change', on)
  }, [])
  if (dt === null) return null
  return dt ? <TrangChuMobile /> : <MasterCalendar />
}
