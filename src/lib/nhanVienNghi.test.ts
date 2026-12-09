import { describe, it, expect } from 'vitest'
import { getResource, NV_NGHI } from './resources'

describe('nhân viên nghỉ việc', () => {
  const nv = getResource('nhan_vien')!
  it('trạng thái chỉ đổi qua thao tác, không sửa tay trong form', () => {
    const f = nv.fields.find((x) => x.name === 'trang_thai')!
    expect(f.ro).toBe(true)
    expect(f.options).toEqual(['Đang làm việc', NV_NGHI])
  })
  it('người nghỉ việc bị đánh dấu không chọn được', () => {
    expect(nv.retired?.({ trang_thai: NV_NGHI })).toBe(true)
    expect(nv.retired?.({ trang_thai: 'Đang làm việc' })).toBe(false)
  })
  it('"Cho nghỉ việc" chỉ hiện với người đang làm, "Đi làm lại" chỉ Super Admin và chỉ với người đã nghỉ', () => {
    const a = (k: string) => nv.actions!.find((x) => x.key === k)!
    expect(a('nghi_viec').show!({ trang_thai: 'Đang làm việc' })).toBe(true)
    expect(a('nghi_viec').show!({ trang_thai: NV_NGHI })).toBe(false)
    expect(a('di_lam_lai').adminOnly).toBe(true)
    expect(a('di_lam_lai').show!({ trang_thai: NV_NGHI })).toBe(true)
    expect(a('ds_ban_giao').show!({})).toBe(false)
  })
})
