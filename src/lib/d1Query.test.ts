import { describe, it, expect, beforeEach } from 'vitest'
import { createRequire } from 'node:module'
import { d1CreateTable, d1Inserts } from '@/lib/d1Spec'
import { taoD1Client, boLoc, tachCap, type D1Db, type D1Stmt } from '@/lib/d1Query'

const { DatabaseSync } = createRequire(import.meta.url)('node:sqlite')

/** giả lập D1 (prepare/bind/all/run/batch) trên SQLite trong bộ nhớ */
/** D1 thật báo "Expression tree is too large (maximum depth 100)"; SQLite của Node cho tới 1000 nên tự chặn ở đây (đếm độ sâu ngoặc) */
function sauNhat(sql: string) { let d = 0, m = 0; for (const c of sql) { if (c === '(') m = Math.max(m, ++d); else if (c === ')') d-- } return m }

function d1Gia(sq: any): D1Db {
  const mk = (sql: string, p: unknown[] = []): D1Stmt => {
    if (sauNhat(sql) >= 100) throw new Error('D1_ERROR: Expression tree is too large (maximum depth 100)')
    return {
    bind: (...v: unknown[]) => mk(sql, v),
    all: async () => ({ results: sq.prepare(sql).all(...p) }),
    run: async () => sq.prepare(sql).run(...p),
    _sql: sql, _p: p,
  } as any
  }
  return {
    prepare: (sql) => mk(sql),
    batch: async (stmts) => {
      sq.exec('BEGIN')
      try {
        const out = stmts.map((s: any) => ({ results: sq.prepare(s._sql).all(...s._p) }))
        sq.exec('COMMIT'); return out
      } catch (e) { sq.exec('ROLLBACK'); throw e }
    },
  }
}

let sq: any, db: any
beforeEach(() => {
  sq = new DatabaseSync(':memory:')
  for (const t of ['nhan_vien', 'vai_tro', 'users', 'cong_viec', 'canh_bao_ngay', 'tin_nhan']) sq.exec(d1CreateTable(t))
  const data: Record<string, Record<string, unknown>[]> = {
    nhan_vien: [
      { id: 'NV0001', ho_ten: 'Lê An', trang_thai: 'Đang làm việc', doi_pccc: true, extra: { a: 1 } },
      { id: 'NV0002', ho_ten: 'Trần Bình', trang_thai: 'Đã nghỉ việc', doi_pccc: false },
      { id: 'NV0003', ho_ten: "O'Neil", trang_thai: 'Đang làm việc', doi_pccc: null },
    ],
    vai_tro: [{ id: 'VR1', ten_vai_tro: 'Super Admin', sieu_quan_tri: true }, { id: 'VR2', ten_vai_tro: 'Nhân viên', sieu_quan_tri: false }],
    users: [{ id: 'u1', email: 'a@x', id_vai_tro: 'VR1', trang_thai: 'Hoạt động' }, { id: 'u2', email: 'b@x', id_vai_tro: null }],
    cong_viec: [
      { id: 'CV1', noi_dung: 'Sơn tầng 2', deadline: '2026-12-01', id_nguoi_thuc_hien: 'NV0001' },
      { id: 'CV2', noi_dung: 'Thấm WC', deadline: null, id_nguoi_thuc_hien: 'NV0002' },
      { id: 'CV3', noi_dung: 'SƠN tường', deadline: '2026-11-01', id_nguoi_thuc_hien: null },
    ],
  }
  for (const [t, rows] of Object.entries(data)) for (const s of d1Inserts(t, rows)) sq.exec(s)
  db = taoD1Client(d1Gia(sq), { choGhi: true, auth: () => 'AUTH' })
})

describe('lớp truy vấn D1 giả lập supabase-js', () => {
  it('đọc, lọc, sắp xếp, đổi kiểu đúng/sai và JSON', async () => {
    const { data, error } = await db.from('nhan_vien').select('id, doi_pccc, extra').eq('trang_thai', 'Đang làm việc').order('id', { ascending: false })
    expect(error).toBeNull()
    expect(data).toEqual([{ id: 'NV0003', doi_pccc: null, extra: null }, { id: 'NV0001', doi_pccc: true, extra: { a: 1 } }])
  })

  it('NULL xếp như Postgres: tăng dần ở cuối, giảm dần ở đầu', async () => {
    const tang = await db.from('cong_viec').select('id').order('deadline')
    expect(tang.data.map((r: any) => r.id)).toEqual(['CV3', 'CV1', 'CV2'])
    const giam = await db.from('cong_viec').select('id').order('deadline', { ascending: false })
    expect(giam.data.map((r: any) => r.id)).toEqual(['CV2', 'CV1', 'CV3'])
    const giamNullCuoi = await db.from('cong_viec').select('id').order('deadline', { ascending: false, nullsFirst: false })
    expect(giamNullCuoi.data.map((r: any) => r.id)).toEqual(['CV1', 'CV3', 'CV2'])
  })

  it('cột chữ xếp như collation ICU của Supabase (thứ tự lấy từ Supabase thật)', async () => {
    const { DatabaseSync: D } = createRequire(import.meta.url)('node:sqlite')
    const sq2 = new D(':memory:'); sq2.exec(d1CreateTable('khu_vuc'))
    // thứ tự đúng như Supabase trả về; 'Cải tạo' gõ bằng dấu tổ hợp (chữ + dấu rời)
    const dung = ['__GROUP__', '1 đoạn nối', 'Bắn keo kính', 'Bản lề cửa', 'Băng keo 2 mặt', 'Bánh xe cửa lùa', 'Ca\u0309i ta\u0323o', 'Cảm biến',
      'Đá mài', 'Daikin', 'Dán decal', 'Lê Đình Anh', 'Lê Đình Anh 1', 'Lê Nguyên Đức', 'NV0006', 'NX_DXVT0005', 'NX0001', 'Ổ cắm đôi', 'ONETECH', 'Ống Đồng 10']
    for (const x of d1Inserts('khu_vuc', [...dung].reverse().map((t, i) => ({ id: `K${i}`, ten_khu_vuc: t })))) sq2.exec(x)
    const c2 = taoD1Client(d1Gia(sq2), { choGhi: false, auth: () => null }) as any
    const tang = await c2.from('khu_vuc').select('ten_khu_vuc').order('ten_khu_vuc')
    expect(tang.data.map((r: any) => r.ten_khu_vuc)).toEqual(dung)
    const giam = await c2.from('khu_vuc').select('ten_khu_vuc').order('ten_khu_vuc', { ascending: false })
    expect(giam.data.map((r: any) => r.ten_khu_vuc)).toEqual([...dung].reverse())
    // cột xếp không nằm trong select, có phân trang: vẫn đúng thứ tự và không lộ cột phụ
    const trang = await c2.from('khu_vuc').select('id').order('ten_khu_vuc').range(8, 10)
    const theoTen = new Map([...dung].reverse().map((t, i) => [t, `K${i}`]))
    expect(trang.data).toEqual(dung.slice(8, 11).map((t) => ({ id: theoTen.get(t) })))
  })

  it('đếm, giới hạn, phân trang, single và maybeSingle', async () => {
    const c = await db.from('nhan_vien').select('id', { count: 'exact', head: true }).neq('trang_thai', 'Đã nghỉ việc')
    expect(c).toMatchObject({ data: null, count: 2, error: null })
    const p = await db.from('nhan_vien').select('id').order('id').range(1, 1)
    expect(p.data).toEqual([{ id: 'NV0002' }])
    expect((await db.from('nhan_vien').select('ho_ten').eq('id', 'NV0003').single()).data).toEqual({ ho_ten: "O'Neil" })
    expect((await db.from('nhan_vien').select('id').eq('id', 'X').maybeSingle())).toMatchObject({ data: null, error: null })
    expect((await db.from('nhan_vien').select('id').single()).error?.code).toBe('PGRST116')
  })

  it('in, is, not, ilike, or lồng and', async () => {
    expect((await db.from('nhan_vien').select('id').in('id', ['NV0001', 'NV0003']).order('id')).data.map((r: any) => r.id)).toEqual(['NV0001', 'NV0003'])
    expect((await db.from('cong_viec').select('id').is('deadline', null)).data).toEqual([{ id: 'CV2' }])
    expect((await db.from('cong_viec').select('id').not('id_nguoi_thuc_hien', 'is', null).order('id')).data.map((r: any) => r.id)).toEqual(['CV1', 'CV2'])
    const or = await db.from('cong_viec').select('id').or('id.eq.CV2,and(noi_dung.ilike.*tường*,deadline.lt.2026-12-01)').order('id')
    expect(or.data.map((r: any) => r.id)).toEqual(['CV2', 'CV3'])
  })

  it('bảng liên kết vai_tro(...) qua id_vai_tro, kể cả khi không chọn cột khóa', async () => {
    const { data } = await db.from('users').select('id, vai_tro(ten_vai_tro, sieu_quan_tri)').order('id')
    expect(data).toEqual([{ id: 'u1', vai_tro: { ten_vai_tro: 'Super Admin', sieu_quan_tri: true } }, { id: 'u2', vai_tro: null }])
  })

  it('ghi: insert trả về dòng, update, upsert theo khóa, delete', async () => {
    const ins = await db.from('tin_nhan').insert([{ id: 'T1', noi_dung: 'a', extra: { x: 1 } }, { id: 'T2', noi_dung: "b'c" }]).select('id, extra')
    expect(ins.data).toEqual([{ id: 'T1', extra: { x: 1 } }, { id: 'T2', extra: null }])
    const up = await db.from('tin_nhan').update({ noi_dung: 'sửa' }).eq('id', 'T2').select('noi_dung').single()
    expect(up.data).toEqual({ noi_dung: 'sửa' })
    await db.from('canh_bao_ngay').upsert({ ma_canh_bao: 'A', ngay: '2026-12-10', giu_luc: '1' }, { onConflict: 'ma_canh_bao,ngay', ignoreDuplicates: true })
    await db.from('canh_bao_ngay').upsert({ ma_canh_bao: 'A', ngay: '2026-12-10', giu_luc: '2' }, { onConflict: 'ma_canh_bao,ngay', ignoreDuplicates: true })
    expect((await db.from('canh_bao_ngay').select('giu_luc')).data).toEqual([{ giu_luc: '1' }])
    await db.from('tin_nhan').upsert({ id: 'T1', noi_dung: 'mới' })
    expect((await db.from('tin_nhan').select('noi_dung').eq('id', 'T1').single()).data.noi_dung).toBe('mới')
    const del = await db.from('tin_nhan').delete().eq('id', 'T1')
    expect(del.error).toBeNull()
    expect((await db.from('tin_nhan').select('id', { count: 'exact', head: true })).count).toBe(1)
  })

  it('insert nhiều dòng vượt 100 tham số vẫn là tất cả hoặc không gì', async () => {
    const rows = Array.from({ length: 60 }, (_, i) => ({ id: `T${i}`, noi_dung: 'x', id_nguoi_gui: 'a' }))
    rows.push({ id: 'T5', noi_dung: 'trùng khóa', id_nguoi_gui: 'a' })
    const r = await db.from('tin_nhan').insert(rows)
    expect(r.error).not.toBeNull()
    expect((await db.from('tin_nhan').select('id', { count: 'exact', head: true })).count).toBe(0)
  })

  it('an toàn: chặn tên cột lạ, bảng chưa có, ghi khi chỉ đọc, hàm rpc', async () => {
    expect((await db.from('nhan_vien').select('id').eq('id; DROP TABLE x', 1)).error?.code).toBe('D1_TRUY_VAN')
    expect((await db.from('nhan_vien').select('id').or("id.eq.x'); DROP TABLE nhan_vien; --")).error).toBeNull()
    expect(sq.prepare('SELECT count(*) n FROM nhan_vien').get().n).toBe(3)
    expect((await db.from('v_khong_co').select('*')).error?.code).toBe('D1_CHUA_CO')
    const ro = taoD1Client(d1Gia(sq), { choGhi: false, auth: () => null })
    expect((await (ro.from('nhan_vien') as any).delete().eq('id', 'NV0001')).error?.code).toBe('D1_CHI_DOC')
    expect((await db.rpc('kho_giao_dich')).error?.code).toBe('D1_CHUA_CO')
    expect(db.auth).toBe('AUTH')
  })

  it('tách chuỗi lọc PostgREST', () => {
    expect(tachCap('a.eq.1,and(b.eq.2,c.eq.3),d.in.(x,y)')).toEqual(['a.eq.1', 'and(b.eq.2,c.eq.3)', 'd.in.(x,y)'])
    expect(boLoc('a.not.is.null', 'OR')).toEqual({ sql: '(NOT (a IS NULL))', params: [] })
  })
})

describe('đối chiếu truy vấn Supabase và D1', () => {
  it('bộ truy vấn mẫu chạy được trên D1 đủ bảng, phát hiện đúng chỗ lệch', async () => {
    const { boTruyVanMau, doiChieuTruyVan } = await import('@/lib/d1DoiChieu')
    const { D1_TABLES } = await import('@/lib/d1Spec')
    const { d1ViewStmts } = await import('@/lib/d1Views')
    const tao = () => { const s = new DatabaseSync(':memory:'); for (const t of Object.keys(D1_TABLES)) s.exec(d1CreateTable(t)); for (const v of d1ViewStmts()) s.exec(v); for (const x of d1Inserts('nhan_vien', [{ id: 'NV0001', ho_ten: 'A', trang_thai: 'Đang làm việc' }])) s.exec(x); return s }
    const a = tao(), b = tao()
    const ca = taoD1Client(d1Gia(a), { choGhi: false, auth: () => null }), cb = taoD1Client(d1Gia(b), { choGhi: false, auth: () => null })
    const giong = await doiChieuTruyVan(ca as any, cb as any)
    expect(giong.lech).toEqual([])
    expect(giong.khop).toBe(boTruyVanMau().length)
    b.exec("UPDATE nhan_vien SET ho_ten = 'B' WHERE id = 'NV0001'")
    const lech = await doiChieuTruyVan(ca as any, cb as any)
    expect(lech.lech.map((x) => x.ten)).toEqual(['nhan_vien: 300 dòng đầu theo khóa', 'nhân viên đang làm việc', 'một nhân viên (maybeSingle)'])
    // dòng tạo sau lần chép không bị tính là lệch
    for (const x of d1Inserts('audit_logs', [{ id: 'A1', created_at: '2026-12-01T00:00:00+00:00' }])) { a.exec(x); b.exec(x) }
    for (const x of d1Inserts('audit_logs', [{ id: 'A2', created_at: '2026-12-11T05:00:00+00:00' }])) a.exec(x)
    const truoc = await doiChieuTruyVan(ca as any, cb as any, '2026-12-11T02:00:00.000Z')
    expect(truoc.lech.map((x) => x.ten).filter((t) => t.startsWith('audit_logs'))).toEqual([])
    const khongMoc = await doiChieuTruyVan(ca as any, cb as any)
    expect(khongMoc.lech.map((x) => x.ten).filter((t) => t.startsWith('audit_logs'))).toEqual(['audit_logs: 300 dòng đầu theo khóa', 'audit_logs: đếm dòng'])
  })
})
