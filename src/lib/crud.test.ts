import { describe, expect, it, vi } from 'vitest'

vi.mock('server-only', () => ({}))
vi.mock('@/lib/supabase/admin', () => ({ supabaseAdmin: vi.fn() }))

import { sanitize } from './crud'
import type { Resource } from './resources'

// minimal resource with the two contractor fields, as in the work-item form
const res = {
  key: 'cong_viec',
  fields: [
    { name: 'noi_dung', label: 'Nội dung', type: 'textarea' },
    { name: 'id_nha_thau', label: 'Nhà thầu chính', type: 'ref', ref: 'nha_thau' },
    { name: 'don_vi_thuc_hien', label: 'Đơn vị thực hiện', type: 'text', multiRef: 'nha_thau' },
  ],
} as unknown as Resource

describe('sanitize() — nhà thầu chính và đơn vị thực hiện', () => {
  it('nhà thầu chính được gửi lên thì đứng đầu đơn vị thực hiện', () => {
    const { data, errors } = sanitize(res, { noi_dung: 'x', id_nha_thau: 'NT002', don_vi_thuc_hien: 'NT001, NT002' }, false)
    expect(errors).toEqual([])
    expect(data.id_nha_thau).toBe('NT002')
    expect(data.don_vi_thuc_hien).toBe('NT002, NT001')
  })
  it('không gửi nhà thầu chính thì lấy mã NT đầu tiên trong đơn vị thực hiện', () => {
    const { data } = sanitize(res, { noi_dung: 'x', don_vi_thuc_hien: 'NT003, NT001' }, false)
    expect(data.id_nha_thau).toBe('NT003')
    expect(data.don_vi_thuc_hien).toBe('NT003, NT001')
  })
  it('đơn vị không có mã NT (tên tự do) thì nhà thầu chính là trống', () => {
    const { data } = sanitize(res, { noi_dung: 'x', don_vi_thuc_hien: 'Thợ bên ngoài' }, false)
    expect(data.id_nha_thau).toBeNull()
    expect(data.don_vi_thuc_hien).toBe('Thợ bên ngoài')
  })
  it('nhà thầu chính gửi lên không phải mã NT thì bị bỏ qua và dùng mã NT trong đơn vị', () => {
    const { data } = sanitize(res, { noi_dung: 'x', id_nha_thau: 'abc', don_vi_thuc_hien: 'NT005' }, false)
    expect(data.id_nha_thau).toBe('NT005')
  })
})
