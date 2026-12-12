import { describe, expect, it } from 'vitest'
import { tomTatLamMoi, KE_HOACH_TU_NGUNG, boTuNgung } from './lamMoiKeHoach'

const rong = { xoa_trung: [], tao: [], bat_lai: [], tam_ngung: [], xoa: [], gan_lai: 0, tu_ngung_co_nhat_ky: [] }

describe('tomTatLamMoi', () => {
  it('không có gì thay đổi', () => {
    expect(tomTatLamMoi(rong, false)).toBe('Xem trước, chưa thay đổi gì:\n• Kế hoạch đã khớp với nhật ký bảo trì, không có gì cần làm mới')
  })
  it('xem trước và đã làm, rút gọn danh sách dài', () => {
    const k = { ...rong, tao: [{ kv: 'KV1', hm: 'HM1' }], xoa: Array.from({ length: 10 }, (_, i) => `LB${i}`), gan_lai: 3, tu_ngung_co_nhat_ky: ['LB9'] }
    const xem = tomTatLamMoi(k, false)
    expect(xem).toContain('• Sẽ tạo 1 kế hoạch')
    expect(xem).toContain('Sẽ xóa 10 kế hoạch tạm ngưng không có nhật ký: LB0, LB1, LB2, LB3, LB4, LB5, LB6, LB7… (+2)')
    expect(xem).toContain('Giữ nguyên 1 kế hoạch do người dùng tự tạm ngưng: LB9')
    const lam = tomTatLamMoi(k, true)
    expect(lam.startsWith('Đã làm mới kế hoạch:')).toBe(true)
    expect(lam).toContain('Đã gắn lại 3 nhật ký')
    expect(lam).toContain('nhật ký hệ thống')
  })
})

describe('boTuNgung', () => {
  it('bỏ ghi chú tự tạm ngưng, giữ phần còn lại', () => {
    expect(KE_HOACH_TU_NGUNG.test('Tạm ngưng vì chưa có lần bảo trì nào (chuẩn hóa 12/2026)')).toBe(true)
    expect(boTuNgung('Tạm ngưng vì chưa có lần bảo trì nào (chuẩn hóa 12/2026)')).toBeNull()
    expect(boTuNgung('Máy tầng 5\nTạm ngưng vì chưa có lần bảo trì nào (chuẩn hóa 12/2026)')).toBe('Máy tầng 5')
    expect(KE_HOACH_TU_NGUNG.test('Khách yêu cầu dừng')).toBe(false)
  })
})

describe('noiDungMacDinh', () => {
  it('ghép tên hạng mục với "định kỳ"', async () => {
    const { noiDungMacDinh } = await import('./resources')
    expect(noiDungMacDinh('Vệ Sinh Điều Hoà')).toBe('Vệ Sinh Điều Hoà định kỳ')
    expect(noiDungMacDinh('  ')).toBe('')
    expect(noiDungMacDinh(null)).toBe('')
  })
})
