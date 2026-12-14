import { describe, it, expect, vi } from 'vitest'
import { readdirSync, existsSync } from 'node:fs'
import { join } from 'node:path'
import { docGop } from './gopGet'
import { tenGop } from './gopDuong'
import { getResource } from './resources'

const json = (status: number, body: unknown) => new Response(JSON.stringify(body), { status })

describe('docGop', () => {
  it('gộp các lần đọc cùng lúc thành một POST /api/gop, URL trùng chỉ hỏi một lần', async () => {
    const f = vi.fn(async (_u: any, init?: any) => {
      const urls = JSON.parse(init.body).urls as string[]
      return json(200, { success: true, data: urls.map((u) => ({ status: 200, body: { success: true, u } })) })
    })
    const [a, b, c] = await Promise.all([docGop('/api/cong_viec?page=1', f as any), docGop('/api/cong_viec?countBy=trang_thai', f as any), docGop('/api/cong_viec?page=1', f as any)])
    expect(f).toHaveBeenCalledTimes(1)
    expect(JSON.parse((f.mock.calls[0][1] as any).body).urls).toEqual(['/api/cong_viec?page=1', '/api/cong_viec?countBy=trang_thai'])
    expect((await a.json()).u).toBe('/api/cong_viec?page=1')
    expect((await b.json()).u).toBe('/api/cong_viec?countBy=trang_thai')
    expect((await c.json()).u).toBe('/api/cong_viec?page=1')
  })
  it('một yêu cầu, hoặc URL không gộp được, thì gọi thẳng', async () => {
    const f = vi.fn(async (u: any) => json(200, { success: true, u }))
    await docGop('/api/cong_viec?page=1', f as any)
    await docGop('/api/cong_viec/CV0001', f as any)
    expect(f.mock.calls.map((c) => c[0])).toEqual(['/api/cong_viec?page=1', '/api/cong_viec/CV0001'])
  })
  it('máy chủ chưa có /api/gop: gọi riêng từng cái như cũ', async () => {
    const f = vi.fn(async (u: any) => (u === '/api/gop' ? json(404, {}) : json(200, { success: true, u })))
    const r = await Promise.all([docGop('/api/vat_tu', f as any), docGop('/api/vat_tu?countBy=trang_thai', f as any)])
    expect((await r[1].json()).u).toBe('/api/vat_tu?countBy=trang_thai')
    expect(f).toHaveBeenCalledTimes(3)
  })
  it('giữ đúng mã trạng thái từng phần (401, 403)', async () => {
    const f = vi.fn(async () => json(200, { success: true, data: [{ status: 403, body: { success: false } }, { status: 200, body: { success: true } }] }))
    const [a, b] = await Promise.all([docGop('/api/users', f as any), docGop('/api/vat_tu', f as any)])
    expect(a.status).toBe(403); expect(b.status).toBe(200)
  })
})

describe('tenGop', () => {
  it('chỉ nhận /api/<danh sách> có thật', () => {
    expect(tenGop('/api/cong_viec?page=1&pageSize=50')).toBe('cong_viec')
    expect(tenGop('/api/cong_viec/CV0001')).toBeNull()
    expect(tenGop('/api/khong_co')).toBeNull()
    expect(tenGop('https://evil.example/api/cong_viec')).toBeNull()
    expect(tenGop('/api/gop')).toBeNull()
    expect(tenGop(123)).toBeNull()
  })
  it('không danh sách nào bị một route riêng cùng tên che (gộp phải chạy đúng route)', () => {
    const goc = join(process.cwd(), 'src/app/api')
    const rieng = readdirSync(goc).filter((d) => !d.startsWith('[') && existsSync(join(goc, d, 'route.ts')))
    expect(rieng.filter((d) => getResource(d))).toEqual([])
  })
})
