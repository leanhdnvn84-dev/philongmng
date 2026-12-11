import { describe, expect, it } from 'vitest'
import { DoiMa, doiMaCu } from '@/lib/doiMa'

const m: DoiMa = new Map([
  ['tang', new Map([['HN-T01', 'HNG-T01']])],
  ['tin_nhan', new Map([['TN0001', 'MSG000052']])],
])

describe('doiMaCu: bản sao lưu cũ đổi sang mã mới', () => {
  it('đổi mã của chính dòng', () => {
    expect(doiMaCu('tang', [{ id: 'HN-T01', ten_tang: 'Tầng 1' }, { id: 'NVL-T01' }], m)).toEqual([{ id: 'HNG-T01', ten_tang: 'Tầng 1' }, { id: 'NVL-T01' }])
    expect(doiMaCu('tin_nhan', [{ id: 'TN0001' }, { id: 'MSG000010' }], m)).toEqual([{ id: 'MSG000052' }, { id: 'MSG000010' }])
  })
  it('đổi cột trỏ tới bảng đã đổi mã, giữ nguyên dòng gốc', () => {
    const goc = [{ id: 'KT0001', id_tang: 'HN-T01' }]
    expect(doiMaCu('khach_thue', goc, m)).toEqual([{ id: 'KT0001', id_tang: 'HNG-T01' }])
    expect(goc[0].id_tang).toBe('HN-T01')
    expect(doiMaCu('khach_hang_tiem_nang', [{ id: 'KHTN0001', id_khu_vuc_quan_tam: 'HN-T01' }], m)[0].id_khu_vuc_quan_tam).toBe('HNG-T01')
  })
  it('bảng không liên quan trả lại nguyên mảng', () => {
    const rows = [{ id: 'CV0001' }]
    expect(doiMaCu('cong_viec', rows, m)).toBe(rows)
    expect(doiMaCu('tang', rows, new Map())).toEqual(rows)
  })
})
