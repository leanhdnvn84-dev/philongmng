import { describe, expect, it } from 'vitest'
import { diemTay, hanBaoTri, kyRange, tinhDanhGia, type ViecIn } from './danhGia'

const viec = (o: Partial<ViecIn>): ViecIn => ({ id: 'CV', id_nguoi_thuc_hien: null, nguoi_lam_cung: null, muc_do: 'Bình thường', deadline: null, ngay_hoan_thanh: null, xong: false, ...o })

describe('kyRange', () => {
  it('tháng, quý, năm', () => {
    expect(kyRange('2026-02')).toEqual({ from: '2026-02-01', to: '2026-02-28', ten: 'Tháng 2/2026' })
    expect(kyRange('2026-Q4')).toEqual({ from: '2026-10-01', to: '2026-12-31', ten: 'Quý 4/2026' })
    expect(kyRange('2026')).toEqual({ from: '2026-01-01', to: '2026-12-31', ten: 'Năm 2026' })
    expect(kyRange('2026-13')).toBeNull()
  })
})

describe('diemTay', () => {
  it('đủ 4 tiêu chí mới tính', () => {
    expect(diemTay({ chuyen_mon: 5, xu_ly: 4, an_toan: 5, thai_do: 3 })).toBe(34)
    expect(diemTay({ chuyen_mon: 5 })).toBeNull()
    expect(diemTay(null)).toBeNull()
  })
})

describe('hanBaoTri', () => {
  it('lần đầu không có hạn, lần sau = lần trước + chu kỳ', () => {
    const h = hanBaoTri([
      { id: 'N2', id_khu_vuc: 'K', id_hang_muc: 'H', ngay_thuc_hien: '2026-02-10' },
      { id: 'N1', id_khu_vuc: 'K', id_hang_muc: 'H', ngay_thuc_hien: '2026-01-01' },
    ], () => 30)
    expect(h.get('N1')).toBeNull()
    expect(h.get('N2')).toBe('2026-01-31')
  })
})

describe('tinhDanhGia', () => {
  const base = {
    ids: ['A', 'B', 'C'],
    viec: [
      viec({ id_nguoi_thuc_hien: 'A', muc_do: 'Gấp', deadline: '2026-12-05', ngay_hoan_thanh: '2026-12-04', xong: true }),
      viec({ id_nguoi_thuc_hien: 'A', deadline: '2026-12-05', ngay_hoan_thanh: '2026-12-08', xong: true }),
      viec({ id_nguoi_thuc_hien: 'A', deadline: '2026-12-06', nguoi_lam_cung: 'B' }), // quá hạn, chưa xong
      viec({ id_nguoi_thuc_hien: 'A', deadline: '2026-12-30' }), // chưa đến hạn: không tính
    ],
    hangNgay: [{ id_nguoi_thuc_hien: 'B', ngay: '2026-12-01', ngay_hoan_thanh: '2026-12-01', xong: true }, { id_nguoi_thuc_hien: 'B', ngay: '2026-12-02', ngay_hoan_thanh: null, xong: false }],
    baoTri: [
      ...Array.from({ length: 6 }, (_, i) => ({ id_nguoi_thuc_hien: 'B', ngay_thuc_hien: `2026-12-0${i + 1}`, han: i ? '2026-12-03' : null })),
    ],
    keHoachTre: { B: 1 },
    cham: { A: { chuyen_mon: 5, xu_ly: 5, an_toan: 5, thai_do: 5 } },
    chot: '2026-12-12',
  }
  const r = Object.fromEntries(tinhDanhGia(base).map((x) => [x.id, x]))

  it('khối lượng quy về người cao nhất', () => {
    // A: 2 + 1 + 1 + 1 = 5; B: 0.5 + 6 + 0.2 = 6.7
    expect(r.B.khoiLuong).toBe(20)
    expect(r.A.khoiLuong).toBe(14.9)
  })
  it('đúng hạn, hoàn thành, tồn đọng', () => {
    // có trọng số: việc Gấp ×2 → 3 việc có hạn = 4 điểm công, đúng hạn 2 (việc Gấp)
    expect(r.A.so.coHan).toBe(4)
    expect(r.A.dungHan).toBe(10)
    expect(r.A.hoanThanh).toBe(7.5) // 3/4 điểm công đã xong
    expect(r.A.tonDong).toBe(8) // 1 việc quá hạn
    // B: đúng hạn = bảo trì 3/6 + hằng ngày 1/2 (×0,1) = 3,1/6,2
    expect(r.B.dungHan).toBe(10)
    // hoàn thành = (6 bảo trì + 1 hằng ngày ×0,1) / (6 bảo trì + 1 kế hoạch trễ + 2 hằng ngày ×0,1) = 6,1/7,2
    expect(r.B.hoanThanh).toBe(8.5)
    expect(r.B.tonDong).toBe(9)
  })
  it('chưa chấm tay: tạm tính trên thang 100; ít dữ liệu: không xếp hạng', () => {
    expect(r.A.tamTinh).toBe(false)
    expect(r.A.tong).toBe(80.4) // 14,9 + 10 + 7,5 + 8 + 40
    expect(r.B.tamTinh).toBe(true)
    expect(r.B.tong).toBeCloseTo((r.B.tuDong * 100) / 60, 0)
    expect(r.A.duDuLieu).toBe(false) // 4 việc chính
    expect(r.B.duDuLieu).toBe(true) // 6 bảo trì + 1 làm cùng + 2 hằng ngày
    expect(r.B.hang).toBe(1)
    expect(r.A.hang).toBeNull()
    expect(r.C.tong).toBeCloseTo((r.C.tuDong * 100) / 60, 0)
  })
})

function lam(n: number) { return Math.round(n * 10) / 10 }
