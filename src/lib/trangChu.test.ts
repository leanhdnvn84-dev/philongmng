import { describe, expect, it } from 'vitest'
import { tomTatTrangChu } from './trangChu'

describe('trang chủ điện thoại', () => {
  const viec = [
    { id: 'CV1', noi_dung: 'a', canh_bao: 'QUÁ HẠN', id_nguoi_thuc_hien: 'NV1', nguoi_lam_cung: null },
    { id: 'CV2', noi_dung: 'b', canh_bao: 'ĐANG LÀM', id_nguoi_thuc_hien: 'NV2', nguoi_lam_cung: 'NV3, NV1' },
    { id: 'CV3', noi_dung: 'c', canh_bao: 'HOÀN THÀNH', id_nguoi_thuc_hien: 'NV1', nguoi_lam_cung: null },
    { id: 'CV4', noi_dung: 'd', canh_bao: 'QUÁ HẠN', id_nguoi_thuc_hien: 'NV2', nguoi_lam_cung: 'NV10' },
  ]
  const lich = [
    { id: 'LB2', ten_hang_muc: 'Vệ sinh điều hòa', ten_khu_vuc: 'T2', so_ngay_con_lai: 2, canh_bao: 'SẮP ĐẾN HẠN', id_nguoi_phu_trach: 'NV1' },
    { id: 'LB1', ten_hang_muc: 'Kiểm tra máy phát', ten_khu_vuc: 'MP', so_ngay_con_lai: -5, canh_bao: 'TRỄ LỊCH', id_nguoi_phu_trach: 'NV1' },
    { id: 'LB3', ten_hang_muc: 'PCCC', ten_khu_vuc: 'H', so_ngay_con_lai: 40, canh_bao: 'CÒN LỊCH', id_nguoi_phu_trach: 'NV1' },
  ]
  const hn = [
    { trang_thai: 'Hoàn thành', id_nguoi_thuc_hien: 'NV1', nguoi_lam_cung: null },
    { trang_thai: 'Chưa hoàn thành', id_nguoi_thuc_hien: 'NV1', nguoi_lam_cung: null },
    { trang_thai: 'Chưa thực hiện', id_nguoi_thuc_hien: 'NV2', nguoi_lam_cung: 'NV1' },
  ]
  it('đếm việc của tôi, kể cả làm cùng; không nhầm NV1 với NV10', () => {
    const t = tomTatTrangChu('NV1', viec, lich, hn)
    expect(t.canLam).toBe(2)
    expect(t.quaHan).toBe(1)
    expect(t.hangNgay).toEqual({ tong: 3, chua: 2 })
  })
  it('bảo trì: trễ trước, mô tả lần đầu', () => {
    const t = tomTatTrangChu('NV1', viec, lich, hn)
    expect(t.baoTri.tong).toBe(2)
    expect(t.baoTriDenHan).toBe(1)
    expect(t.baoTri.dauTien).toBe('LB1 Kiểm tra máy phát · trễ 5 ngày')
  })
  it('tài khoản chưa gắn nhân viên: mọi số là 0', () => {
    const t = tomTatTrangChu(null, viec, lich, hn)
    expect([t.canLam, t.quaHan, t.baoTri.tong, t.hangNgay.tong]).toEqual([0, 0, 0, 0])
  })
})
