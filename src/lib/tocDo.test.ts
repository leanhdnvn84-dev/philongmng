import { describe, it, expect } from 'vitest'
import { gonDuong, locMau, tongHop } from './tocDo'

describe('tốc độ', () => {
  it('gom đường dẫn có mã bản ghi', () => {
    expect(gonDuong('/api/cong_viec/CV0012/tien_do?x=1')).toBe('/api/cong_viec/:id/tien_do')
    expect(gonDuong('/api/users/3f2a1b4c-1111-2222-3333-444455556666')).toBe('/api/users/:id')
    expect(gonDuong('/cong_viec')).toBe('/cong_viec')
  })
  it('bỏ mẫu sai, giới hạn 60 mẫu', () => {
    const m = locMau([{ loai: 'api', duong: '/api/vat_tu', ms: 120.4, may_chu_ms: 30 }, { loai: 'x', duong: '/', ms: 1 }, { loai: 'trang', duong: '/', ms: -5 }, { loai: 'trang', duong: '/', ms: 999999 }])
    expect(m).toEqual([{ loai: 'api', duong: '/api/vat_tu', ms: 120, may_chu_ms: 30, mang: null }])
    expect(locMau(Array(100).fill({ loai: 'trang', duong: '/', ms: 1 }))).toHaveLength(60)
    expect(locMau('x')).toEqual([])
  })
  it('trung vị, p90 và phần server; chậm nhất lên trước', () => {
    const rows = [100, 200, 300, 400, 1000].map((ms) => ({ loai: 'api', duong: '/api/a', ms, may_chu_ms: 20 }))
      .concat([{ loai: 'trang', duong: '/', ms: 50, may_chu_ms: null as any }])
    const t = tongHop(rows as any)
    expect(t[0]).toEqual({ loai: 'api', duong: '/api/a', so_lan: 5, trung_vi: 300, p90: 1000, may_chu: 20 })
    expect(t[1].may_chu).toBeNull()
  })
})
