'use client'

import { CalendarDays } from 'lucide-react'

// ô chọn ngày luôn hiện dd/mm/yyyy, bất kể ngôn ngữ trình duyệt; bấm vào mở lịch của máy
export default function NgayVN({ value, onChange, disabled, className = '', ...aria }: {
  value: string; onChange: (v: string) => void; disabled?: boolean; className?: string; 'aria-label'?: string
}) {
  const hien = /^\d{4}-\d{2}-\d{2}/.test(value) ? `${value.slice(8, 10)}/${value.slice(5, 7)}/${value.slice(0, 4)}` : 'dd/mm/yyyy'
  return (
    <span className={`input relative inline-flex w-auto items-center gap-2 tabular-nums ${disabled ? 'opacity-60' : ''} ${className}`}>
      <span className={value ? '' : 'text-ink-mute'}>{hien}</span>
      <CalendarDays className="h-4 w-4 text-ink-mute" aria-hidden />
      <input type="date" value={value} disabled={disabled} aria-label={aria['aria-label']}
        onChange={(e) => onChange(e.target.value)}
        onClick={(e) => { try { e.currentTarget.showPicker?.() } catch { /* trình duyệt cũ: tự mở khi bấm */ } }}
        className="absolute inset-0 h-full w-full cursor-pointer opacity-0 disabled:cursor-not-allowed" />
    </span>
  )
}
