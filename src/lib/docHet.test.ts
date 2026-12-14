import { describe, it, expect } from 'vitest'
import { docHet } from './docHet'

// truy vấn giả: trả `tong` dòng, mỗi lần đọc theo range(from, to)
const gia = (tong: number, loiTai = -1) => {
  const goi: number[] = []
  const q = () => ({ range: async (a: number, b: number) => {
    goi.push(a)
    if (a === loiTai) return { data: null, error: { message: 'hỏng' } }
    const data = Array.from({ length: Math.max(0, Math.min(b, tong - 1) - a + 1) }, (_, i) => a + i)
    return { data, error: null }
  } })
  return { q, goi }
}

describe('docHet', () => {
  it('đọc hết qua nhiều lô 1.000 dòng', async () => {
    const { q, goi } = gia(2500)
    const rows = await docHet<number>(q)
    expect(rows).toHaveLength(2500)
    expect(rows[2499]).toBe(2499)
    expect(goi).toEqual([0, 1000, 2000])
  })
  it('đúng 1.000 dòng thì đọc thêm một lô rỗng rồi dừng', async () => {
    const { q, goi } = gia(1000)
    expect(await docHet(q)).toHaveLength(1000)
    expect(goi).toEqual([0, 1000])
  })
  it('ném nguyên lỗi, hoặc lỗi đã đổi qua `loi`', async () => {
    await expect(docHet(gia(3000, 1000).q)).rejects.toEqual({ message: 'hỏng' })
    await expect(docHet(gia(3000, 1000).q, (e) => new Error(`bang: ${e.message}`))).rejects.toThrow('bang: hỏng')
  })
})
