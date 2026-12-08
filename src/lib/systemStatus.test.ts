import { describe, it, expect, vi } from 'vitest'
vi.mock('server-only', () => ({}))
import { integrationChecks } from './systemStatus'

describe('integrationChecks', () => {
  it('chưa có biến nào thì mọi tích hợp đều chưa cấu hình', () => {
    const c = integrationChecks({})
    expect(c.every((x) => !x.ok)).toBe(true)
  })

  it('đủ biến thì báo đã cấu hình, và không lộ giá trị', () => {
    const env = { TELEGRAM_BOT_TOKEN: '123:SECRET', TELEGRAM_CHAT_ID: '-1001', CRON_ENABLED: '1', CRON_SECRET: 'cs', SUPABASE_SERVICE_ROLE_KEY: 'srk' }
    const c = integrationChecks(env)
    expect(c.find((x) => x.key === 'telegram')!.ok).toBe(true)
    expect(c.find((x) => x.key === 'cron')!.ok).toBe(true)
    expect(c.find((x) => x.key === 'db')!.ok).toBe(true)
    expect(JSON.stringify(c)).not.toContain('123:SECRET')
    expect(JSON.stringify(c)).not.toContain('"srk"')
  })

  it('CRON_ENABLED khác 1 thì lịch chưa bật, và biến rỗng không tính là đã cấu hình', () => {
    expect(integrationChecks({ CRON_ENABLED: '0', CRON_SECRET: 'x' }).find((x) => x.key === 'cron')!.ok).toBe(false)
    expect(integrationChecks({ TELEGRAM_BOT_TOKEN: '  ', TELEGRAM_CHAT_ID: '-1' }).find((x) => x.key === 'telegram')!.ok).toBe(false)
  })
})
