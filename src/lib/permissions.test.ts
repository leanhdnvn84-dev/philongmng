import { describe, expect, it, vi } from 'vitest'

// the modules below import server-only helpers that cannot load outside Next.js: stub them
vi.mock('server-only', () => ({}))
vi.mock('react', async (orig) => ({ ...(await orig<typeof import('react')>()), cache: <T,>(f: T) => f }))
vi.mock('@/lib/supabase/server', () => ({ supabaseServer: vi.fn() }))
vi.mock('@/lib/supabase/admin', () => ({ supabaseAdmin: vi.fn() }))

import { can, type AuthContext } from './auth'
import { validId } from './http'
import type { Resource } from './resources'

const base = (over: Partial<AuthContext> = {}): AuthContext => ({
  userId: 'u1', email: 'a@x.vn', name: 'A', roleId: 'VT1', roleName: 'Nhân viên', superAdmin: false,
  perms: { mat_bang: { view: true, create: false, edit: false, delete: false, approve: false } },
  ...over,
} as AuthContext)

describe('can()', () => {
  it('cho phép quyền đã được cấp đúng', () => {
    expect(can(base(), 'mat_bang', 'view')).toBe(true)
  })
  it('từ chối quyền chưa được cấp', () => {
    expect(can(base(), 'mat_bang', 'delete')).toBe(false)
    expect(can(base(), 'mat_bang', 'create')).toBe(false)
  })
  it('từ chối module không có trong bảng quyền', () => {
    expect(can(base(), 'tai_chinh', 'view')).toBe(false)
  })
  it('Super Admin được mọi quyền', () => {
    expect(can(base({ superAdmin: true, perms: {} }), 'tai_chinh', 'delete')).toBe(true)
  })
  it('giá trị không phải true bị từ chối', () => {
    const a = base({ perms: { mat_bang: { view: 'yes' as unknown as boolean, create: false, edit: false, delete: false, approve: false } } })
    expect(can(a, 'mat_bang', 'view')).toBe(false)
  })
})

describe('validId()', () => {
  it('người dùng dùng UUID, mục khác dùng mã văn bản', () => {
    const users = { key: 'users' } as Resource
    const other = { key: 'vat_tu' } as Resource
    expect(validId(users, '3f2504e0-4f89-11d3-9a0c-0305e82c3301')).toBe(true)
    expect(validId(users, 'CV0001')).toBe(false)
    expect(validId(other, 'CV0001')).toBe(true)
  })
  it('từ chối ký tự lạ và chuỗi quá dài', () => {
    const other = { key: 'vat_tu' } as Resource
    expect(validId(other, "CV1'; drop")).toBe(false)
    expect(validId(other, 'A'.repeat(65))).toBe(false)
  })
})
