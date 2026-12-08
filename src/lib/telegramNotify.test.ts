import { describe, it, expect, vi } from 'vitest'

vi.mock('server-only', () => ({}))
vi.mock('@/lib/supabase/admin', () => ({ supabaseAdmin: () => ({}) }))
vi.mock('@/lib/crud', () => ({ todayVN: () => '2026-12-08' }))
import { statusMessage, overdueMessage, notifyStatusChange, morningSummaryMessage } from './telegramNotify'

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
})
