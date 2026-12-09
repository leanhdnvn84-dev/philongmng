import { describe, it, expect } from 'vitest'
import { createRequire } from 'node:module'
import { D1_TABLES, D1_LOG_TABLE, d1CreateTable, d1Inserts, d1Literal, d1MissingCols } from '@/lib/d1Spec'

const { DatabaseSync } = createRequire(import.meta.url)('node:sqlite')

describe('bản sao D1', () => {
  it('tạo được mọi bảng trên SQLite', () => {
    const db = new DatabaseSync(':memory:')
    db.exec(D1_LOG_TABLE)
    for (const t of Object.keys(D1_TABLES)) db.exec(d1CreateTable(t))
    const n = db.prepare("SELECT count(*) n FROM sqlite_master WHERE type='table' AND name NOT LIKE 'sqlite_%'").get().n
    expect(n).toBe(Object.keys(D1_TABLES).length + 1)
  })

  it('không chép bảng chứa mật khẩu, mã đặt lại hay bản sao lưu', () => {
    for (const t of ['legacy_auth', 'dat_lai_mat_khau', 'sao_luu', 'push_dang_ky', 'telegram_ma_lien_ket']) expect(D1_TABLES[t]).toBeUndefined()
  })

  it('đổi giá trị đúng kiểu và thoát nháy đơn', () => {
    expect(d1Literal(null, 't')).toBe('NULL')
    expect(d1Literal(true, 'b')).toBe('1')
    expect(d1Literal(false, 'b')).toBe('0')
    expect(d1Literal('12.50', 'r')).toBe('12.5')
    expect(d1Literal("O'Neil", 't')).toBe("'O''Neil'")
    expect(d1Literal({ a: "x'y" }, 'j')).toBe(`'{"a":"x''y"}'`)
    expect(d1Literal("a'); DROP TABLE x; --", 't')).toBe("'a''); DROP TABLE x; --'")
  })

  it('ghi rồi đọc lại đúng dữ liệu, chia câu theo kích thước', () => {
    const db = new DatabaseSync(':memory:')
    db.exec(d1CreateTable('nhan_vien'))
    const rows = Array.from({ length: 300 }, (_, i) => ({
      id: `NV${String(i).padStart(4, '0')}`, ho_ten: `Tên "${i}" O'Neil`, doi_pccc: i % 2 === 0, extra: { ghi: `x'${i}`, so: i }, created_at: '2026-12-09T01:00:00+00:00',
    }))
    const stmts = d1Inserts('nhan_vien', rows, 4000)
    expect(stmts.length).toBeGreaterThan(1)
    for (const s of stmts) { expect(s.length).toBeLessThanOrEqual(4000); db.exec(s) }
    expect(db.prepare('SELECT count(*) n FROM nhan_vien').get().n).toBe(300)
    const r = db.prepare("SELECT * FROM nhan_vien WHERE id = 'NV0007'").get()
    expect(r.ho_ten).toBe(`Tên "7" O'Neil`)
    expect(r.doi_pccc).toBe(0)
    expect(JSON.parse(r.extra)).toEqual({ ghi: "x'7", so: 7 })
  })

  it('báo cột mới chưa có trong bản sao', () => {
    expect(d1MissingCols('danh_muc', [{ id: 'DM1', loai: 'a', cot_moi: 1 }])).toEqual(['cot_moi'])
  })
})
