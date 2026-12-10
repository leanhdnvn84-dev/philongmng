import { describe, it, expect } from 'vitest'
import { catChu, soVN, ngayVN } from './format'

describe('định dạng dùng chung', () => {
  it('catChu gộp khoảng trắng và cắt kèm dấu …', () => {
    expect(catChu('  a   b \n c ', 10)).toBe('a b c')
    expect(catChu('abcdefghij', 5)).toBe('abcd…')
    expect(catChu('abcde', 5)).toBe('abcde')
    expect(catChu(null, 5)).toBe('')
  })
  it('soVN dùng dấu chấm phân cách nghìn', () => {
    expect(soVN(1234567)).toBe('1.234.567')
  })
  it('ngayVN đổi sang ngày/tháng/năm, rỗng trả giá trị mặc định', () => {
    expect(ngayVN('2026-12-08')).toBe('08/12/2026')
    expect(ngayVN('2026-12-08T10:00:00Z')).toBe('08/12/2026')
    expect(ngayVN(null)).toBe('')
    expect(ngayVN(undefined, '—')).toBe('—')
  })
})
