import { describe, expect, it } from 'vitest'
import { tinhDanhGia } from './danhGia'
import { htmlInDanhGia, nhanXetTuDong } from './danhGiaIn'

const rows = tinhDanhGia({
  ids: ['NV1', 'NV2'],
  viec: [
    ...Array.from({ length: 6 }, (_, i) => ({ id: `CV${i}`, id_nguoi_thuc_hien: 'NV1', nguoi_lam_cung: null, muc_do: 'Bình thường', deadline: '2026-10-10', ngay_hoan_thanh: '2026-10-05', xong: true })),
    { id: 'CVX', id_nguoi_thuc_hien: 'NV1', nguoi_lam_cung: null, muc_do: 'Gấp', deadline: '2026-10-10', ngay_hoan_thanh: null, xong: false },
  ],
  baoTri: [], hangNgay: [], keHoachTre: {}, cham: { NV1: { chuyen_mon: 4, xu_ly: 4, an_toan: 5, thai_do: 4, nhan_xet: '<b>Tốt</b>' } }, chot: '2026-12-12',
} as any)

describe('bản in đánh giá', () => {
  it('có xếp hạng, phân tích, việc quá hạn và chống chèn HTML', () => {
    const h = htmlInDanhGia({
      ten: 'Quý 4/2026', from: '2026-10-01', to: '2026-12-31', chot: '2026-12-12', rows,
      nhanVien: [{ id: 'NV1', ho_ten: 'Nguyễn <A>', chuc_vu: 'Kỹ thuật' }, { id: 'NV2', ho_ten: 'Trần B', chuc_vu: null }],
      chiTiet: { NV1: { viec: [{ id: 'CVX', noi_dung: 'Sửa bơm', muc_do: 'Gấp', deadline: '2026-10-10', ngay_hoan_thanh: null, canh_bao: 'QUÁ HẠN' }], lamCung: [], baoTri: [], hangNgay: [] } },
    }, '12/12/2026 09:00')
    expect(h).toContain('BẢNG PHÂN TÍCH ĐÁNH GIÁ KỸ THUẬT')
    expect(h).toContain('Nguyễn &lt;A&gt;')
    expect(h).not.toContain('Nguyễn <A>')
    expect(h).toContain('&lt;b&gt;Tốt&lt;/b&gt;')
    expect(h).toContain('Công việc đang quá hạn (1)')
    expect(h).toContain('Chưa đủ dữ liệu')
    expect(h).toContain('size:A4 landscape')
  })
  it('nhận xét tự động nêu việc quá hạn', () => {
    const r = rows.find((x) => x.id === 'NV1')!
    expect(nhanXetTuDong(r).yeu.join(' ')).toContain('1 công việc đang quá hạn')
  })
})
