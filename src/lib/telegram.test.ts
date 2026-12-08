import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'

vi.mock('server-only', () => ({}))
import { sendTelegram, escHtml, telegramConfigured } from './telegram'

const ORIG = { ...process.env }
beforeEach(() => { process.env.TELEGRAM_BOT_TOKEN = '123:SECRET'; process.env.TELEGRAM_CHAT_ID = '-1001' })
afterEach(() => { process.env = { ...ORIG } })

const okFetch = () => vi.fn(async () => new Response('{"ok":true}', { status: 200 })) as unknown as typeof fetch

describe('telegram', () => {
  it('thiếu cấu hình thì bỏ qua, không gọi mạng', async () => {
    delete process.env.TELEGRAM_BOT_TOKEN
    const f = okFetch()
    expect(telegramConfigured()).toBe(false)
    const r = await sendTelegram('hi', f)
    expect(r.ok).toBe(false)
    expect(f).not.toHaveBeenCalled()
  })

  it('gửi đúng địa chỉ, chat và chế độ HTML', async () => {
    const f = okFetch()
    const r = await sendTelegram('<b>x</b>', f)
    expect(r.ok).toBe(true)
    const [url, init] = (f as any).mock.calls[0]
    expect(url).toBe('https://api.telegram.org/bot123:SECRET/sendMessage')
    const body = JSON.parse(init.body)
    expect(body).toMatchObject({ chat_id: '-1001', text: '<b>x</b>', parse_mode: 'HTML' })
  })

  it('cắt tin quá dài', async () => {
    const f = okFetch()
    await sendTelegram('a'.repeat(9000), f)
    expect(JSON.parse((f as any).mock.calls[0][1].body).text.length).toBe(4000)
  })

  it('lỗi mạng hoặc mã lỗi không ném ra và không lộ token', async () => {
    const boom = vi.fn(async () => { throw new TypeError('network down 123:SECRET') }) as unknown as typeof fetch
    const r1 = await sendTelegram('x', boom)
    expect(r1.ok).toBe(false)
    expect(r1.error).not.toContain('SECRET')
    const bad = vi.fn(async () => new Response('no', { status: 401 })) as unknown as typeof fetch
    const r2 = await sendTelegram('x', bad)
    expect(r2).toEqual({ ok: false, error: 'Telegram trả về mã 401' })
  })

  it('thoát ký tự HTML', () => {
    expect(escHtml('<a & b>')).toBe('&lt;a &amp; b&gt;')
    expect(escHtml(null)).toBe('')
  })
})
