import { describe, it, expect } from 'vitest'
import { parseCommand, isValidWebhookSecret, linkCode, confirmCode, webhookSecretProblem, botTokenProblem, parseKhoArgs, parseTuChoiArgs, hasAmount, bangTheoMa, parseNgay, tuKhoa } from './telegramCommands'

describe('parseCommand', () => {
  it('đọc lệnh và tham số', () => {
    expect(parseCommand('/tiendo CV-001 đã đo đạc xong')).toEqual({ name: 'tiendo', args: 'CV-001 đã đo đạc xong' })
  })
  it('bỏ đuôi tên bot khi gọi trong nhóm', () => {
    expect(parseCommand('/hoanthanh@PhiLongBot CV-002')).toEqual({ name: 'hoanthanh', args: 'CV-002' })
  })
  it('tin thường không phải lệnh', () => {
    expect(parseCommand('hôm nay làm việc gì')).toBeNull()
    expect(parseCommand(undefined)).toBeNull()
  })
})

describe('isValidWebhookSecret', () => {
  const secret = 'abcdefghijklmnop1234'
  it('chấp nhận đúng bí mật', () => { expect(isValidWebhookSecret(secret, secret)).toBe(true) })
  it('từ chối khi sai, thiếu hoặc cấu hình quá ngắn', () => {
    expect(isValidWebhookSecret('abcdefghijklmnop123X', secret)).toBe(false)
    expect(isValidWebhookSecret(null, secret)).toBe(false)
    expect(isValidWebhookSecret('ngan', 'ngan')).toBe(false)
    expect(isValidWebhookSecret(secret, undefined)).toBe(false)
  })
})

describe('mã', () => {
  it('mã liên kết có đúng 6 chữ số', () => {
    expect(linkCode(new Uint8Array([0, 0, 0, 1]))).toBe('000001')
    expect(linkCode(new Uint8Array([255, 255, 255, 255]))).toMatch(/^\d{6}$/)
  })
  it('mã xác nhận dài 8 ký tự, không có chữ dễ nhầm', () => {
    const code = confirmCode(new Uint8Array(8).map((_, i) => i * 37))
    expect(code).toHaveLength(8)
    expect(code).toMatch(/^[A-HJ-NP-Z2-9]{8}$/)
  })
})

describe('kiểm tra cấu hình Telegram trước khi gọi', () => {
  it('bí mật webhook: nhận chữ, số, _ và -; báo lỗi ký tự khác', () => {
    expect(webhookSecretProblem('abcdefghij_KLMNOP-1234')).toBeNull()
    expect(webhookSecretProblem('abc')).toMatch(/16 ký tự/)
    expect(webhookSecretProblem('abcdefghij klmnop12')).toMatch(/chỉ được gồm/)
    expect(webhookSecretProblem('abcdefghij+klmnop12')).toMatch(/chỉ được gồm/)
    expect(webhookSecretProblem(undefined)).toMatch(/Chưa có/)
  })
  it('token bot: đúng dạng số:chuỗi; báo khoảng trắng hoặc sai dạng, không hiển thị token', () => {
    expect(botTokenProblem('123456:ABC-def_GHI')).toBeNull()
    expect(botTokenProblem('123456:ABC def')).toMatch(/khoảng trắng/)
    expect(botTokenProblem('123456-ABC')).toMatch(/sai định dạng/)
    expect(botTokenProblem(undefined)).toMatch(/Chưa có/)
  })
})

describe('cú pháp lệnh nghiệp vụ', () => {
  it('nhập/xuất kho: mã, số lượng (cho phép dấu phẩy), ghi chú tùy chọn; số lượng không hợp lệ thì bỏ', () => {
    expect(parseKhoArgs('VT0001 10')).toEqual({ id: 'VT0001', qty: 10, ghi_chu: '' })
    expect(parseKhoArgs('VT0001 2,5 giao sáng')).toEqual({ id: 'VT0001', qty: 2.5, ghi_chu: 'giao sáng' })
    expect(parseKhoArgs('VT0001 0')).toBeNull()
    expect(parseKhoArgs('VT0001 abc')).toBeNull()
    expect(parseKhoArgs('VT0001')).toBeNull()
  })
  it('từ chối đề xuất: bắt buộc có lý do', () => {
    expect(parseTuChoiArgs('DX0002 không đúng loại vật tư')).toEqual({ id: 'DX0002', ly_do: 'không đúng loại vật tư' })
    expect(parseTuChoiArgs('DX0002')).toBeNull()
  })
  it('có số tiền khi một dòng có đơn giá > 0', () => {
    expect(hasAmount([{ don_gia: 0 }, { don_gia: null }])).toBe(false)
    expect(hasAmount([{ don_gia: 0 }, { don_gia: 15000 }])).toBe(true)
    expect(hasAmount([])).toBe(false)
  })
})

describe('tra cứu công việc hằng ngày', () => {
  it('mã HN là việc hằng ngày, mã khác là công việc', () => {
    expect(bangTheoMa('HN1604')).toBe('cong_viec_hang_ngay')
    expect(bangTheoMa('hn12')).toBe('cong_viec_hang_ngay')
    expect(bangTheoMa('CV0001')).toBe('cong_viec')
  })
  it('đọc ngày: trống là hôm nay, dd/mm lấy năm nay, ngày sai trả null', () => {
    expect(parseNgay('', '2026-12-09')).toBe('2026-12-09')
    expect(parseNgay('8/12', '2026-12-09')).toBe('2026-12-08')
    expect(parseNgay('31/01/2025', '2026-12-09')).toBe('2025-01-31')
    expect(parseNgay('31/02', '2026-12-09')).toBeNull()
    expect(parseNgay('hôm qua', '2026-12-09')).toBeNull()
  })
  it('từ khóa bỏ ký tự đặc biệt của bộ lọc và cần ít nhất 2 ký tự', () => {
    expect(tuKhoa('  thấm  tầng 15 ')).toBe('thấm tầng 15')
    expect(tuKhoa('a,b(c)%')).toBe('a b c')
    expect(tuKhoa('"thấm" tầng')).toBe('thấm tầng')
    expect(tuKhoa('x')).toBeNull()
  })
})
