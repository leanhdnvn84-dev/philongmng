import { describe, expect, it } from 'vitest'
import { chuanHoaDoc } from './ai'
import { bienBanHtml, tenFile, type BienBan } from './nghiemThuDoc'

describe('chuanHoaDoc', () => {
  const kho = new Set(['VT001'])
  it('bỏ mã kho lạ, số âm và dòng không tên; đánh dấu ô thiếu', () => {
    const r = chuanHoaDoc({ nha_cung_cap: '  Điện Quang ', ngay: '2026-12-01', ghi_chu: null, dong: [
      { ten: 'Bóng LED 9W', id_vat_tu: 'VT001', dvt: 'Cái', so_luong: 10, don_gia: 45000.4, thanh_tien: 450000, chua_chac: [] },
      { ten: 'Ống nước', id_vat_tu: 'VT999', dvt: 'm', so_luong: -2, don_gia: null, thanh_tien: null, chua_chac: ['ten', 'xyz'] },
      { ten: '', id_vat_tu: null, dvt: null, so_luong: 1, don_gia: 1, thanh_tien: 1, chua_chac: [] },
    ] } as any, kho)
    expect(r.nha_cung_cap).toBe('Điện Quang')
    expect(r.dong).toHaveLength(2)
    expect(r.dong[0]).toMatchObject({ id_vat_tu: 'VT001', so_luong: 10, don_gia: 45000, chua_chac: [] })
    expect(r.dong[1].id_vat_tu).toBeNull()
    expect(r.dong[1].so_luong).toBeNull()
    expect(r.dong[1].chua_chac.sort()).toEqual(['don_gia', 'so_luong', 'ten'])
  })
  it('ngày sai định dạng thành null; kết quả hỏng không gây lỗi', () => {
    expect(chuanHoaDoc({ ngay: '01/12/2026', dong: [] } as any, kho).ngay).toBeNull()
    expect(chuanHoaDoc(null as any, kho).dong).toEqual([])
  })
})

describe('bienBanHtml', () => {
  const bb: BienBan = { ma: 'NT-CV0001', ma_ho_so: 'CV0001', tieu_de: 'Thay bóng <đèn>', ngay: '2026-12-18', dia_diem: 'Tầng 3', ben_thuc_hien: 'Anh A', ben_kiem_tra: 'Chị B',
    noi_dung: '- Thay 10 bóng', khoi_luong: [{ ten: 'Bóng LED', dvt: 'Cái', so_luong: '10', ghi_chu: '' }, { ten: ' ', dvt: '', so_luong: '', ghi_chu: '' }], danh_gia: 'Sáng đều', ket_luan: 'Đạt', anh: [{ src: 'data:image/jpeg;base64,AA', nhom: 'sau' }] }
  it('in có phụ lục ảnh, thoát ký tự HTML, bỏ dòng trống', () => {
    const h = bienBanHtml(bb)
    expect(h).toContain('BIÊN BẢN NGHIỆM THU')
    expect(h).toContain('Thay bóng &lt;đèn&gt;')
    expect(h).toContain('18/12/2026')
    expect(h).toContain('PHỤ LỤC')
    expect(h.match(/<tr><td class="ctr">\d+<\/td>/g)).toHaveLength(1)
  })
  it('bản Word không nhúng ảnh', () => {
    const h = bienBanHtml(bb, '', 'word')
    expect(h).not.toContain('data:image')
    expect(h).toContain('có trong bản in và bản PDF')
    expect(tenFile(bb)).toBe('BBNT - CV0001 - Thay bóng đèn')
  })
})
