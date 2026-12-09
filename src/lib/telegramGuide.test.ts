import { describe, it, expect } from 'vitest'
import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { LENH_TELEGRAM, TIN_TU_DONG, GHI_CHU_TELEGRAM } from './telegramGuide'

describe('hướng dẫn lệnh Telegram', () => {
  it('mỗi lệnh có tên duy nhất, cú pháp bắt đầu bằng / và đủ mô tả', () => {
    const names = LENH_TELEGRAM.map((l) => l.lenh)
    expect(new Set(names).size).toBe(names.length)
    for (const l of LENH_TELEGRAM) {
      expect(l.cu_phap.startsWith('/' + l.lenh)).toBe(true)
      expect(l.mo_ta.length).toBeGreaterThan(10)
      expect(l.quyen.length).toBeGreaterThan(0)
    }
    expect(TIN_TU_DONG.length).toBeGreaterThan(0)
    expect(GHI_CHU_TELEGRAM.length).toBeGreaterThan(0)
  })

  it('mọi lệnh bot xử lý đều có trong hướng dẫn, và ngược lại', () => {
    const src = readFileSync(join(__dirname, 'telegramBot.ts'), 'utf-8')
    const handled = [...src.matchAll(/case '([a-z]+)':/g)].map((m) => m[1])
    expect(handled.sort()).toEqual(LENH_TELEGRAM.map((l) => l.lenh).sort())
  })
})
