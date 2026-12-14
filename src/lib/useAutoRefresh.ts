'use client'
import { useEffect, useRef } from 'react'
import { ngheThayDoi, thayDoiHoatDong } from '@/lib/thayDoi'

/**
 * Tự làm mới khi người khác thay đổi dữ liệu.
 * Có `bang`: tải lại ngay khi một trong các bảng đó vừa đổi (qua Realtime), không tải lại khi không có gì đổi.
 * Không có `bang`, hoặc máy chủ chưa hỗ trợ báo thay đổi: tải lại mỗi `ms` và khi quay lại tab như trước.
 */
export function useAutoRefresh(refresh: () => unknown, ms = 30_000, bang?: string[]) {
  const fn = useRef(refresh); fn.current = refresh
  const khoa = (bang ?? []).join(',')
  useEffect(() => {
    let last = Date.now(), running = false, lai = false
    const run = async () => {
      if (document.hidden) return
      if (running) { lai = true; return } // đang tải thì tải thêm một lần nữa khi xong, không bỏ lỡ thay đổi
      running = true; last = Date.now()
      try { await fn.current() } catch { /* a refresh that fails waits for the next one */ } finally {
        running = false
        if (lai) { lai = false; run() }
      }
    }
    const theoBang = khoa ? new Set(khoa.split(',')) : null
    let cho: ReturnType<typeof setTimeout> | null = null
    // nhiều lệnh ghi liền nhau (lưu đề xuất + chi tiết + kho) chỉ tải lại một lần
    const huy = theoBang ? ngheThayDoi((b) => { if (theoBang.has(b)) { if (cho) clearTimeout(cho); cho = setTimeout(run, 300) } }) : () => {}
    const dungGio = () => !theoBang || !thayDoiHoatDong()
    const t = setInterval(() => { if (dungGio() && Date.now() - last >= ms) run() }, 5_000)
    const back = () => { if (dungGio() && !document.hidden && Date.now() - last > 5_000) run() }
    document.addEventListener('visibilitychange', back); window.addEventListener('focus', back)
    return () => { huy(); if (cho) clearTimeout(cho); clearInterval(t); document.removeEventListener('visibilitychange', back); window.removeEventListener('focus', back) }
  }, [ms, khoa])
}
