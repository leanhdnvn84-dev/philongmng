'use client'

import { useEffect } from 'react'

/** Báo cho máy chủ biết người dùng đang hoạt động: gửi ngay, rồi mỗi 60 giây khi tab đang hiển thị. */
export default function Presence() {
  useEffect(() => {
    const beat = () => { if (!document.hidden) fetch('/api/chat/heartbeat', { method: 'POST', keepalive: true }).catch(() => {}) }
    beat()
    const t = setInterval(beat, 60_000)
    document.addEventListener('visibilitychange', beat)
    return () => { clearInterval(t); document.removeEventListener('visibilitychange', beat) }
  }, [])
  return null
}
