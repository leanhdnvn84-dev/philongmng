import { describe, expect, it, vi } from 'vitest'

vi.mock('server-only', () => ({}))
vi.mock('@/lib/supabase/admin', () => ({ supabaseAdmin: vi.fn() }))
vi.mock('@/lib/driveUpload', () => ({ driveConfigured: () => false, sendMailViaScript: vi.fn() }))
vi.mock('@/lib/push', () => ({ guiThongBaoDay: vi.fn() }))

import { flagOn, summarize } from './alerts'

describe('flagOn()', () => {
  it.each(['Bật', 'bật', 'true', '1', 'có', 'x', ' 1 '])('nhận %s là bật', (v) => {
    expect(flagOn(v)).toBe(true)
  })
  it.each(['', 'Tắt', '0', 'false', undefined, null])('nhận %s là tắt', (v) => {
    expect(flagOn(v)).toBe(false)
  })
})

describe('summarize()', () => {
  it('không có cảnh báo nào được bật', () => {
    expect(summarize([], true)).toBe('Chưa bật cảnh báo nào')
  })
  it('ghi rõ chế độ xem trước và kết quả gửi', () => {
    const r = [{ code: 'A', name: 'Công việc quá hạn', count: 3, to: 2, status: 'XEM_TRUOC' as const }]
    expect(summarize(r, false)).toBe('Xem trước (chưa gửi): Công việc quá hạn: 3 mục → sẽ gửi')
    expect(summarize(r, true)).toMatch(/^Kết quả gửi: /)
  })
  it('hiện ghi chú lỗi khi gửi thất bại', () => {
    const r = [{ code: 'B', name: 'Tồn kho', count: 1, to: 1, status: 'LOI' as const, note: 'timeout' }]
    expect(summarize(r, true)).toContain('lỗi (timeout)')
  })
})
