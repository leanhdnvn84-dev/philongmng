'use client'

import { useEffect, useState } from 'react'

// Trang báo tên của mình cho thanh đỏ phía trên (máy tính không còn hàng tiêu đề riêng trong trang).
const EVT = 'pl-tieu-de'
let hienTai = ''

export function useTieuDe(ten: string | null) {
  useEffect(() => {
    if (!ten) return
    hienTai = ten; window.dispatchEvent(new CustomEvent(EVT, { detail: ten }))
    return () => { if (hienTai === ten) { hienTai = ''; window.dispatchEvent(new CustomEvent(EVT, { detail: '' })) } }
  }, [ten])
}

export function useTieuDeTrang(): string {
  const [ten, setTen] = useState('')
  useEffect(() => {
    setTen(hienTai)
    const on = (e: Event) => setTen((e as CustomEvent<string>).detail)
    window.addEventListener(EVT, on)
    return () => window.removeEventListener(EVT, on)
  }, [])
  return ten
}
