import { describe, it, expect } from 'vitest'
import { createRequire } from 'node:module'
import { D1_TABLES, D1_LOG_TABLE, d1CreateTable, d1Inserts, d1Literal, d1MissingCols, d1Value, d1RowKey, d1Cols, d1BangKhop, d1TenBangCu } from '@/lib/d1Spec'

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

  it('đối chiếu: giá trị đọc lại từ SQLite trùng khớp từng ô với giá trị tính trước', () => {
    const db = new DatabaseSync(':memory:')
    for (const t of ['nhan_vien', 'vat_tu', 'tien_dien', 'phan_quyen', 'de_xuat_chi_tiet']) db.exec(d1CreateTable(t))
    const mau: Record<string, Record<string, unknown>[]> = {
      nhan_vien: [{ id: 'NV1', ho_ten: "Lê 'A'", doi_pccc: true, extra: { a: [1, 'x'] }, created_at: '2026-12-09T01:00:00+00:00' }, { id: 'NV2', ho_ten: null, doi_pccc: false, extra: null }],
      vat_tu: [{ id: 'VT1', ten_vat_tu: 'Ống', ton_dau: '12', ton_toi_thieu: 0 }, { id: 'VT2', ten_vat_tu: '123', ton_dau: 3.5 }],
      tien_dien: [{ id: 'TD1', chi_so_cu: '1000.50', chi_so_moi: 1200, don_gia: '2.75', thanh_tien: 550.625, vat: null }],
      phan_quyen: [{ id: 'PQ1', xem: true, them: 'true', sua: 0, xoa: null, duyet: false }],
      de_xuat_chi_tiet: [{ id: 'C1', so_luong: '2', don_gia: '15000', thanh_tien: 30000, ten: 'Bóng đèn\nLED' }],
    }
    for (const [t, rows] of Object.entries(mau)) {
      for (const s of d1Inserts(t, rows)) db.exec(s)
      const cols = d1Cols(t)
      const doc = db.prepare(`SELECT ${cols.map((c) => c.name).join(', ')} FROM ${t} ORDER BY id`).all()
      const can = rows.map((r) => d1RowKey(cols, cols.map((c) => d1Value(r[c.name], c.kind)))).sort()
      const co = doc.map((r: any) => d1RowKey(cols, cols.map((c) => r[c.name] ?? null))).sort()
      expect(co).toEqual(can)
    }
  })

  it('đối chiếu phát hiện ô bị sai', () => {
    const cols = d1Cols('danh_muc')
    expect(d1RowKey(cols, cols.map((c) => d1Value({ id: 'D1', loai: 'a' }[c.name as 'id'], c.kind)))).not.toBe(d1RowKey(cols, cols.map((c) => d1Value({ id: 'D1', loai: 'b' }[c.name as 'id'], c.kind))))
  })

  it('nhận ra bảng có sẵn khác cấu trúc và đặt tên cất bảng cũ', () => {
    const db = new DatabaseSync(':memory:')
    db.exec('CREATE TABLE users (id TEXT PRIMARY KEY, email TEXT, name TEXT)')
    const cot = db.prepare('PRAGMA table_info(users)').all().map((r: any) => r.name)
    expect(d1BangKhop('users', cot)).toBe(false)
    db.exec(d1CreateTable('nhan_vien'))
    expect(d1BangKhop('nhan_vien', db.prepare('PRAGMA table_info(nhan_vien)').all().map((r: any) => r.name))).toBe(true)
    const cu = d1TenBangCu('users', new Date('2026-12-10T10:30:05Z'))
    expect(cu).toBe('users__cu_20261210103005')
    db.exec(`ALTER TABLE users RENAME TO ${cu}`)
    db.exec(d1CreateTable('users'))
    expect(d1BangKhop('users', db.prepare('PRAGMA table_info(users)').all().map((r: any) => r.name))).toBe(true)
  })
})
