import { describe, it, expect, vi } from 'vitest'

vi.mock('server-only', () => ({}))
vi.mock('@/lib/supabase/admin', () => ({ supabaseAdmin: () => ({}) }))
vi.mock('@/lib/crud', () => ({ todayVN: () => '2026-12-08' }))
import { statusMessage, overdueMessage, notifyStatusChange, morningSummaryMessage, createdMessage, khoMessage, danhSachMessage } from './telegramNotify'

describe('thông báo Telegram', () => {
  it('tin đổi trạng thái có mã, hai trạng thái, người cập nhật và hạn', () => {
    const m = statusMessage({ id: 'CV0100', noi_dung: 'Tường <WC> tầng 4', before: 'Chưa thực hiện', after: 'Hoàn thành', by: 'Nguyễn A', deadline: '2026-11-30' })
    expect(m).toContain('<b>CV0100</b>')
    expect(m).toContain('Chưa thực hiện → <b>Hoàn thành</b>')
    expect(m).toContain('Cập nhật bởi: Nguyễn A · hạn 30/11/2026')
    expect(m).toContain('Tường &lt;WC&gt; tầng 4')
  })

  it('không gửi khi trạng thái không đổi', async () => {
    const f = vi.fn() as unknown as typeof fetch
    const r = await notifyStatusChange({ id: 'CV1', before: 'A', after: 'A', by: 'x' }, f)
    expect(r).toEqual({ ok: true, skipped: true })
    expect(f).not.toHaveBeenCalled()
  })

  it('tóm tắt quá hạn: không có việc thì trả null, có việc thì liệt kê và ghi số còn lại', () => {
    expect(overdueMessage([])).toBeNull()
    const rows = Array.from({ length: 17 }, (_, i) => ({ id: `CV${i}`, noi_dung: 'việc', deadline: '2026-09-30', so_ngay_con_lai: -68, phu_trach: 'Thợ' }))
    const m = overdueMessage(rows)!
    expect(m.startsWith('⚠️ <b>Việc quá hạn: 17 mục</b>')).toBe(true)
    expect(m).toContain('trễ 68 ngày')
    expect(m).toContain('… và 2 mục khác')
  })

  it('tóm tắt buổi sáng: không có việc thì null; có thì chia ba nhóm', () => {
    expect(morningSummaryMessage([])).toBeNull()
    const m = morningSummaryMessage([
      { id: 'CV1', noi_dung: 'Sơn', deadline: '2026-12-01', so_ngay_con_lai: -7, phu_trach: 'A' },
      { id: 'CV2', noi_dung: 'Vệ sinh', deadline: '2026-12-08', so_ngay_con_lai: 0, phu_trach: 'B' },
      { id: 'CV3', noi_dung: 'Kiểm tra', deadline: '2026-12-10', so_ngay_con_lai: 2, phu_trach: null },
    ])!
    expect(m).toContain('⚠️ Quá hạn (1)')
    expect(m).toContain('📅 Đến hạn hôm nay (1)')
    expect(m).toContain('⏳ Sắp đến hạn (trong 3 ngày) (1)')
    expect(m).toContain('Chưa giao')
  })

  it('tin tạo mới: đề xuất không có số tiền trong tin dù bản ghi có đơn giá', () => {
    const names = new Map([['NV1', 'Nguyễn A']])
    const m = createdMessage('de_xuat', { id: 'DX0009', loai_de_xuat: 'MUA_VAT_TU', noi_dung: 'Bơm nước', id_nguoi_de_xuat: 'NV1', don_gia: 5000000 }, names, 'Nguyễn A')!
    expect(m).toContain('<b>DX0009</b>')
    expect(m).toContain('Mua vật tư: Bơm nước')
    expect(m).toContain('người đề xuất: Nguyễn A')
    expect(m).not.toContain('5000000')
    expect(m).not.toContain('5.000.000')
  })
  it('tin tạo mới: loại không báo thì trả null', () => {
    expect(createdMessage('khach_ra_vao', { id: 'K1' }, new Map(), 'A')).toBeNull()
  })
  it('tin nhập/xuất kho không có đơn giá', () => {
    const m = khoMessage('NHAP', 'VT0001', 10, 'Nguyễn A', 'giao sáng')
    expect(m).toContain('Nhập kho')
    expect(m).toContain('số lượng 10')
    expect(m).not.toMatch(/đơn giá|đ\b/)
  })
  it('tin đổi trạng thái có nhãn loại khi được truyền vào', () => {
    const m = statusMessage({ id: 'DX0009', noi_dung: 'Bơm', before: 'Chờ duyệt', after: 'Đã duyệt', by: 'A', label: 'Đề xuất' })
    expect(m.startsWith('🔔 Đề xuất <b>DX0009</b>')).toBe(true)
  })

  it('danh sách tra cứu: rỗng thì báo không có, nhiều thì cắt 20 dòng', () => {
    expect(danhSachMessage('Việc hằng ngày 09/12/2026', [])).toBe('Việc hằng ngày 09/12/2026: không có việc nào.')
    const rows = Array.from({ length: 23 }, (_, i) => ({ id: `HN${i}`, noi_dung: 'Vệ sinh <hồ bơi>', trang_thai: 'Hoàn thành', nguoi: 'Thợ A' }))
    const m = danhSachMessage('Việc hằng ngày', rows)
    expect(m.startsWith('<b>Việc hằng ngày</b> (23)')).toBe(true)
    expect(m).toContain('Vệ sinh &lt;hồ bơi&gt;')
    expect(m).toContain('… và 3 việc khác')
  })
})
