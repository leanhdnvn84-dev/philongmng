import { describe, it, expect } from 'vitest'
import { parseCommand, isValidWebhookSecret, linkCode, confirmCode } from './telegramCommands'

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
