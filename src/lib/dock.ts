'use client'

import { useCallback, useEffect, useState } from 'react'

export type DockSide = 'left' | 'right'
const KEY = 'pl_dock_side'
const EVT = 'pl-dock-side'

/** Which side of the screen the phone's floating menu / filter buttons sit on (kept per device). */
export function useDockSide(): [DockSide, (s: DockSide) => void] {
  const [side, setSide] = useState<DockSide>('left')
  useEffect(() => {
    try { const v = localStorage.getItem(KEY); if (v === 'left' || v === 'right') setSide(v) } catch { /* private mode */ }
    const on = (e: Event) => setSide((e as CustomEvent<DockSide>).detail)
    window.addEventListener(EVT, on)
    return () => window.removeEventListener(EVT, on)
  }, [])
  const set = useCallback((s: DockSide) => {
    setSide(s)
    try { localStorage.setItem(KEY, s) } catch { /* ignore */ }
    window.dispatchEvent(new CustomEvent(EVT, { detail: s }))
  }, [])
  return [side, set]
}

const KEY_THU = 'pl_side_thu'
const EVT_THU = 'pl-side-thu'

/** Sidebar trên máy tính: thu gọn chỉ còn icon hay mở rộng (nhớ theo máy). */
export function useSideThu(): [boolean, (v: boolean) => void] {
  const [thu, setThu] = useState(false)
  useEffect(() => {
    try { setThu(localStorage.getItem(KEY_THU) === '1') } catch { /* private mode */ }
    const on = (e: Event) => setThu((e as CustomEvent<boolean>).detail)
    window.addEventListener(EVT_THU, on)
    return () => window.removeEventListener(EVT_THU, on)
  }, [])
  const set = useCallback((v: boolean) => {
    setThu(v)
    try { localStorage.setItem(KEY_THU, v ? '1' : '0') } catch { /* ignore */ }
    window.dispatchEvent(new CustomEvent(EVT_THU, { detail: v }))
  }, [])
  return [thu, set]
}
