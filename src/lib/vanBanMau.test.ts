import { describe, it, expect } from 'vitest'
import { docSoTien, htmlMau, htmlTuDo, MAU_VB, KHUNG_TU_DO } from './vanBanMau'

describe('docSoTien', () => {
  it('đọc đúng các số thường gặp', () => {
    expect(docSoTien(0)).toBe('Không đồng')
    expect(docSoTien(15)).toBe('Mười lăm đồng')
    expect(docSoTien(21)).toBe('Hai mươi mốt đồng')
    expect(docSoTien(105)).toBe('Một trăm lẻ năm đồng')
    expect(docSoTien(1500000)).toBe('Một triệu năm trăm nghìn đồng')
    expect(docSoTien(2005000)).toBe('Hai triệu không trăm lẻ năm nghìn đồng')
    expect(docSoTien(1000000000)).toBe('Một tỷ đồng')
    expect(docSoTien('12.345.000')).toBe('Mười hai triệu ba trăm bốn mươi lăm nghìn đồng')
  })
})

describe('htmlMau', () => {
  it('in đầu trang, tiêu đề, giá trị và tự đọc số tiền', () => {
    const m = MAU_VB.find((x) => x.id === 'FM_DE_NGHI_TAM_UNG')!
    const h = htmlMau(m, { ngayLap: '2026-12-19', requester: 'Nguyễn <A>', amount: '1500000' })
    expect(h).toContain('CỘNG HÒA XÃ HỘI CHỦ NGHĨA VIỆT NAM')
    expect(h).toContain('Đà Nẵng, ngày 19 tháng 12 năm 2026')
    expect(h).toContain('<h1>Giấy đề nghị tạm ứng</h1>')
    expect(h).toContain('Nguyễn &lt;A&gt;')
    expect(h).toContain('1.500.000 đồng')
    expect(h).toContain('Một triệu năm trăm nghìn đồng')
  })
  it('văn bản tự do dùng ký hiệu của khung', () => {
    const k = KHUNG_TU_DO.find((x) => x.id === 'congvan')!
    expect(htmlTuDo(k, { noiDung: 'A\n\nB' })).toContain('Số: ……/CV-PL')
  })
})
