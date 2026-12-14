'use client'
import { useEffect } from 'react'

/**
 * Đo tốc độ trên máy người dùng: thời gian tải trang và từng lần gọi API (kể cả phần server qua Server-Timing).
 * Gom lại rồi gửi 30 giây một lần, và khi rời trang. Không gửi nội dung, chỉ đường dẫn và số mili giây.
 */
type Mau = { loai: 'trang' | 'api'; duong: string; ms: number; may_chu_ms?: number | null; mang?: string | null }

export default function DoTocDo() {
  useEffect(() => {
    if (typeof PerformanceObserver === 'undefined') return
    const hang: Mau[] = []
    const mang = () => ((navigator as any).connection?.effectiveType as string | undefined) ?? null
    const duongCua = (u: string) => { try { return new URL(u, location.href).pathname } catch { return '' } }
    const gui = () => {
      if (!hang.length) return
      const body = JSON.stringify({ mau: hang.splice(0, 60) })
      if (!(navigator.sendBeacon?.('/api/he_thong/toc_do', new Blob([body], { type: 'application/json' }))))
        fetch('/api/he_thong/toc_do', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body, keepalive: true }).catch(() => {})
    }
    // tải trang lần đầu: từ lúc bấm tới khi trang dùng được
    const nav = performance.getEntriesByType('navigation')[0] as PerformanceNavigationTiming | undefined
    const ghiTrang = () => { if (nav && nav.domInteractive > 0) hang.push({ loai: 'trang', duong: location.pathname, ms: Math.round(nav.domInteractive), mang: mang() }) }
    if (document.readyState === 'complete') ghiTrang(); else window.addEventListener('load', ghiTrang, { once: true })
    const ob = new PerformanceObserver((list) => {
      for (const e of list.getEntries() as PerformanceResourceTiming[]) {
        const d = duongCua(e.name)
        if (!d.startsWith('/api/') || d.startsWith('/api/he_thong/toc_do') || d.startsWith('/api/thay_doi') || d.startsWith('/api/chat')) continue
        const sv = (e.serverTiming ?? []).find((x) => x.name === 'app')?.duration
        hang.push({ loai: 'api', duong: d, ms: Math.round(e.duration), may_chu_ms: sv == null ? null : Math.round(sv), mang: mang() })
        if (hang.length >= 60) gui()
      }
    })
    try { ob.observe({ type: 'resource', buffered: true }) } catch { return }
    const t = setInterval(gui, 30_000)
    const roi = () => { if (document.visibilityState === 'hidden') gui() }
    document.addEventListener('visibilitychange', roi)
    window.addEventListener('pagehide', gui) // đóng tab / chuyển trang: gửi nốt phần còn lại
    return () => { ob.disconnect(); clearInterval(t); document.removeEventListener('visibilitychange', roi); window.removeEventListener('pagehide', gui); gui() }
  }, [])
  return null
}
