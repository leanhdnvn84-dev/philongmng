import { describe, it, expect } from 'vitest'
import { loiDeXuatSua, dongThayDoi, tomTatKeHoach, type DongKeHoach } from './deXuatSua'

const dong = (p: Partial<DongKeHoach>): DongKeHoach => ({ id_vat_tu: 'VT1', ten: 'Sơn', dvt: 'thùng', cu: 10, moi: 10, chenh_lech: 0, don_gia: 0, ton: 0, ton_sau: 0, chan: false, ...p })

describe('sửa đề xuất đã duyệt', () => {
  it('báo lỗi hàng đã xuất bằng tên vật tư', () => {
    expect(loiDeXuatSua('DA_XUAT:VT1:3', (id) => (id === 'VT1' ? 'Sơn' : undefined))).toBe('Vật tư Sơn đã xuất khỏi kho, tồn hiện tại chỉ còn 3. Không thể giảm hoặc hủy phần đã xuất.')
    expect(loiDeXuatSua('DA_XUAT:VT9:0')).toContain('VT9')
  })
  it('đổi các mã lỗi khác và bỏ qua lỗi lạ', () => {
    expect(loiDeXuatSua('DE_XUAT_CHUA_DUYET')).toContain('Đã duyệt')
    expect(loiDeXuatSua('THIEU_LY_DO')).toBe('Nhập lý do sửa')
    expect(loiDeXuatSua('connection reset')).toBeNull()
  })
  it('tóm tắt chỉ các dòng có chênh lệch, không có số tiền', () => {
    const k = [dong({ chenh_lech: -2 }), dong({ id_vat_tu: 'VT2', ten: 'Ống', dvt: 'm', chenh_lech: 2.5, don_gia: 60 }), dong({ id_vat_tu: 'VT3', chenh_lech: 0 })]
    expect(dongThayDoi(k)).toHaveLength(2)
    expect(tomTatKeHoach(k)).toBe('Sơn −2 thùng, Ống +2,5 m')
    expect(tomTatKeHoach([dong({})])).toBe('Kho không thay đổi')
  })
})
