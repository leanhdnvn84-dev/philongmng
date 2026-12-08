import { describe, it, expect, vi, beforeEach } from 'vitest'
import { NextRequest } from 'next/server'

const T: Record<string, any[]> = {}
vi.mock('server-only', () => ({}))
vi.mock('@/lib/auth', () => ({ getAuth: async () => ({ id: 'me' }), can: () => true }))
vi.mock('@/lib/supabase/admin', () => ({
  supabaseAdmin: () => ({ from: (t: string) => builder(t) }),
}))

// bộ lọc tối thiểu của Supabase: chỉ đủ cho các truy vấn của báo cáo
function builder(table: string) {
  let rows = [...(T[table] ?? [])]
  const b: any = {
    select() { return b },
    order() { return b },
    gte(c: string, v: string) { rows = rows.filter((r) => r[c] != null && String(r[c]) >= v); return b },
    lte(c: string, v: string) { rows = rows.filter((r) => r[c] != null && String(r[c]) <= v); return b },
    gt(c: string, v: number) { rows = rows.filter((r) => Number(r[c]) > v); return b },
    eq(c: string, v: unknown) { rows = rows.filter((r) => r[c] === v); return b },
    range(f: number, t: number) { return Promise.resolve({ data: rows.slice(f, t + 1), error: null }) },
    maybeSingle() { return Promise.resolve({ data: rows[0] ?? null, error: null }) },
    then(res: any, rej: any) { return Promise.resolve({ data: rows, error: null, count: rows.length }).then(res, rej) },
  }
  return b
}

import { GET } from './route'
const call = (qs: string) => GET(new NextRequest(`https://x.test/api/bao_cao_thang?${qs}`))

beforeEach(() => {
  for (const k of Object.keys(T)) delete T[k]
  T.nhan_vien = [{ id: 'NV0001', ho_ten: 'Nguyễn A' }, { id: 'NV0002', ho_ten: 'Trần B' }]
  T.v_cong_viec = [
    { id: 'CV1', noi_dung: 'việc 1', ngay_giao: '2026-03-05', deadline: '2026-03-10', id_nguoi_thuc_hien: 'NV0001', canh_bao: 'QUÁ HẠN' },
    { id: 'CV2', noi_dung: 'việc 2', ngay_giao: '2026-12-02', deadline: '2026-12-30', id_nguoi_thuc_hien: 'NV0002', canh_bao: 'ĐANG LÀM' },
  ]
  T.cong_viec = [{ id: 'CV1', ngay_hoan_thanh: '2026-03-20', id_nguoi_thuc_hien: 'NV0001' }]
  T.cong_viec_hang_ngay = [
    { id: 'HN1', ngay: '2026-03-01', trang_thai: 'Hoàn thành', id_nguoi_thuc_hien: 'NV0001' },
    { id: 'HN2', ngay: '2026-03-02', trang_thai: 'Chưa thực hiện', id_nguoi_thuc_hien: 'NV0002' },
    { id: 'HN3', ngay: '2026-12-03', trang_thai: 'Hoàn thành', id_nguoi_thuc_hien: 'NV0001' },
  ]
  T.v_nhat_ky_bao_tri = [{ id: 'NB1', ngay_thuc_hien: '2026-03-15', id_hang_muc: 'HM1', chi_phi: 500000, id_nguoi_thuc_hien: 'NV0001' }]
  T.hang_muc_bao_tri = [{ id: 'HM1', ten_hang_muc: 'PCCC' }]
  T.v_lich_bao_tri = []
  T.v_de_xuat = [
    { id: 'DX1', loai_de_xuat: 'MUA_VAT_TU', trang_thai: 'Đã duyệt', ngay_de_xuat: '2026-03-02', ngay_duyet: '2026-03-03', tong_tien: 1000, id_nguoi_de_xuat: 'NV0001' },
    { id: 'DX2', loai_de_xuat: 'BAO_TRI', trang_thai: 'Chờ duyệt', ngay_de_xuat: '2026-12-04', tong_tien: 0, id_nguoi_de_xuat: 'NV0002' },
  ]
  T.nhap_xuat_kho = [{ id: 'K1', ngay: '2026-03-04', loai_giao_dich: 'NHAP', thanh_tien: 700 }, { id: 'K2', ngay: '2026-03-06', loai_giao_dich: 'XUAT', thanh_tien: 0 }]
  T.tien_dien = [
    { id: 'TD1', ky: '2026-03', nhom_hoa_don: 'H1', so_kwh: 100, thanh_tien: 1000, vat: 0.1, trang_thai: 'Đã chốt' },
    { id: 'TD2', ky: '2026-12', nhom_hoa_don: 'H2', so_kwh: 50, thanh_tien: 500, vat: 0, trang_thai: 'Nháp' },
  ]
  T.thanh_toan_dien = [{ id: 'P1', ky: '2026-03', so_tien: 400 }]
  T.khach_ra_vao = [{ id: 'K1', ngay: '2026-03-07' }, { id: 'K2', ngay: '2026-12-07' }]
  T.nhat_ky_bao_tri = []
})

describe('GET /api/bao_cao_thang', () => {
  it('từ chối kỳ không hợp lệ và mã nhân viên sai', async () => {
    expect((await call('thang=2026-13')).status).toBe(400)
    expect((await call('nam=abc')).status).toBe(400)
    expect((await call('nam=2026&nguoi=a%20b')).status).toBe(400)
  })

  it('báo cáo tháng chỉ tính trong tháng đã chọn', async () => {
    const j = await (await call('thang=2026-03')).json()
    expect(j.success).toBe(true)
    expect(j.data.thang).toBe('2026-03')
    expect(j.data.cong_viec.giao).toBe(1)
    expect(j.data.cong_viec.xong).toBe(1)
    expect(j.data.cong_viec.qua_han).toBe(1)
    expect(j.data.kho.nhap_tien).toBe(700)
    expect(j.data.tien_dien.kwh).toBe(100)
    expect(j.data.tien_dien.da_thu).toBe(400)
    expect(j.data.tien_dien.da_chot).toBe(true)
    expect(j.data.bang_thang).toBeUndefined()
  })

  it('báo cáo năm có 12 dòng theo tháng và cộng đúng tổng', async () => {
    const j = await (await call('nam=2026')).json()
    expect(j.data.nam).toBe(2026)
    expect(j.data.bang_thang).toHaveLength(12)
    expect(j.data.bang_thang[2]).toMatchObject({ thang: '2026-03', cv_giao: 1, cv_xong: 1, bt_chi_phi: 500000, dx_duyet_tien: 1000 })
    expect(j.data.bang_thang[11]).toMatchObject({ thang: '2026-12', cv_giao: 1, hn_tong: 1 })
    expect(j.data.cong_viec.giao).toBe(2)
    expect(j.data.tien_dien.kwh).toBe(150)
    expect(j.data.tien_dien.da_chot).toBe(false)
    expect(j.data.khach.luot).toBe(2)
    const sum = j.data.bang_thang.reduce((s: number, r: any) => s + r.cv_giao, 0)
    expect(sum).toBe(j.data.cong_viec.giao)
  })

  it('báo cáo theo nhân viên: chỉ phần của người đó, không có kho/điện/khách', async () => {
    const j = await (await call('thang=2026-03&nguoi=NV0001')).json()
    expect(j.data.nguoi).toEqual({ id: 'NV0001', ten: 'Nguyễn A' })
    expect(j.data.cong_viec.giao).toBe(1)
    expect(j.data.cvhn.tong).toBe(1)
    expect(j.data.bao_tri.lan).toBe(1)
    expect(j.data.bao_tri.tre_lich).toBeNull()
    expect(j.data.de_xuat.lap).toBe(1)
    expect(j.data.kho).toBeUndefined()
    expect(j.data.tien_dien).toBeUndefined()
    expect(j.data.khach).toBeUndefined()
    expect(j.data.chart).toEqual([])
  })

  it('theo nhân viên và theo năm', async () => {
    const j = await (await call('nam=2026&nguoi=NV0002')).json()
    expect(j.data.cong_viec.giao).toBe(1)
    expect(j.data.bang_thang).toHaveLength(12)
    expect(j.data.de_xuat.lap).toBe(1)
    expect(j.data.de_xuat.duyet_so).toBe(0)
  })

  it('nhân viên không tồn tại trả 404', async () => {
    expect((await call('thang=2026-03&nguoi=NV9999')).status).toBe(404)
  })
})
