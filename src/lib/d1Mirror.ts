import 'server-only'
import { getCloudflareContext } from '@opennextjs/cloudflare'
import { supabaseAdmin } from '@/lib/supabase/admin'
import { D1_VIEWS, d1ViewStmts } from '@/lib/d1Views'
import { D1_LOG_TABLE, D1_PK, D1_TABLES, d1BangKhop, d1TenBangCu, d1Cols, d1CreateTable, d1Inserts, d1MissingCols, d1RowKey, d1Value } from '@/lib/d1Spec'

/* Bản sao Cloudflare D1 (giai đoạn 1): Supabase vẫn là dữ liệu chính; mỗi đêm chép toàn bộ sang D1 (binding "DB").
 * Mỗi bảng được xóa và ghi lại trong một lô (batch) nên không bao giờ còn nửa cũ nửa mới. */

interface D1Stmt { run(): Promise<unknown>; all<T = any>(): Promise<{ results: T[] }> }
export interface D1Like { prepare(sql: string): D1Stmt; batch(stmts: D1Stmt[]): Promise<unknown[]> }

export async function d1Binding(): Promise<D1Like | null> {
  try {
    const { env } = await getCloudflareContext({ async: true })
    return ((env as Record<string, unknown>).DB as D1Like | undefined) ?? null
  } catch { return null }
}

export interface KetQuaD1 { so_bang: number; so_dong: number; chi_tiet: Record<string, number>; cot_moi: Record<string, string[]>; loi: Record<string, string>; khop: number; lech: Record<string, string>; bang_cu: Record<string, string> }

/** đọc lại bảng trên D1 và so từng dòng, từng ô với dữ liệu vừa đọc từ Supabase. Trả về mô tả chỗ lệch đầu tiên, hoặc null nếu khớp 100%. */
async function doiChieu(db: D1Like, table: string, rows: Record<string, unknown>[]): Promise<string | null> {
  const cols = d1Cols(table), pk = D1_PK[table] ?? ['id']
  const { results } = await db.prepare(`SELECT ${cols.map((c) => c.name).join(', ')} FROM ${table} ORDER BY ${pk.join(', ')}`).all<Record<string, unknown>>()
  if (results.length !== rows.length) return `Supabase ${rows.length} dòng, D1 ${results.length} dòng`
  const can = rows.map((r) => d1RowKey(cols, cols.map((c) => d1Value(r[c.name], c.kind)))).sort()
  const co = results.map((r) => d1RowKey(cols, cols.map((c) => (r[c.name] === undefined ? null : r[c.name])))).sort()
  for (let i = 0; i < can.length; i++) if (can[i] !== co[i]) return `dòng lệch: ${co[i].slice(0, 120)}`
  return null
}

/** đọc cả bảng theo thứ tự khóa chính: phân trang không sắp xếp có thể lặp hoặc sót dòng */
async function docBang(table: string) {
  const rows: Record<string, unknown>[] = []
  for (let from = 0; ; from += 1000) {
    let q = supabaseAdmin().from(table).select('*')
    for (const k of D1_PK[table] ?? ['id']) q = q.order(k, { ascending: true })
    const { data, error } = await q.range(from, from + 999)
    if (error) throw new Error(error.message)
    rows.push(...(data ?? []))
    if (!data || data.length < 1000) break
  }
  return rows
}

export async function dongBoD1(db: D1Like): Promise<KetQuaD1> {
  const batDau = new Date().toISOString()
  const tables = Object.keys(D1_TABLES)
  const kq: KetQuaD1 = { so_bang: 0, so_dong: 0, chi_tiet: {}, cot_moi: {}, loi: {}, khop: 0, lech: {}, bang_cu: {} }
  // bỏ view trước khi đổi tên/dựng lại bảng; dựng lại view ở cuối
  await db.batch(Object.keys(D1_VIEWS).map((v) => db.prepare(`DROP VIEW IF EXISTS ${v}`)))
  // database D1 có thể đã có bảng trùng tên nhưng khác cột (tạo từ trước): cất sang tên khác rồi dựng lại đúng cấu trúc
  for (const t of tables) {
    const { results } = await db.prepare(`PRAGMA table_info(${t})`).all<{ name: string }>()
    if (results.length && !d1BangKhop(t, results.map((r) => r.name))) {
      const cu = d1TenBangCu(t)
      await db.prepare(`ALTER TABLE ${t} RENAME TO ${cu}`).run()
      kq.bang_cu[t] = cu
    }
  }
  await db.batch([db.prepare(D1_LOG_TABLE), ...tables.map((t) => db.prepare(d1CreateTable(t)))])
  try { await db.batch(d1ViewStmts().map((s) => db.prepare(s))) } catch (e: any) { kq.loi.view = String(e?.message ?? e).slice(0, 200) }
  for (const t of tables) {
    try {
      const rows = await docBang(t)
      const moi = d1MissingCols(t, rows)
      if (moi.length) kq.cot_moi[t] = moi
      await db.batch([db.prepare(`DELETE FROM ${t}`), ...d1Inserts(t, rows).map((s) => db.prepare(s))])
      kq.chi_tiet[t] = rows.length; kq.so_bang++; kq.so_dong += rows.length
      const lech = await doiChieu(db, t, rows)
      if (lech) kq.lech[t] = lech.slice(0, 200); else kq.khop++
    } catch (e: any) {
      kq.loi[t] = String(e?.message ?? e).slice(0, 200)
    }
  }
  const trangThai = Object.keys(kq.loi).length ? 'LỖI MỘT PHẦN' : Object.keys(kq.lech).length ? 'LỆCH DỮ LIỆU' : 'THÀNH CÔNG'
  await db.prepare(`INSERT INTO _dong_bo (bat_dau, ket_thuc, trang_thai, so_bang, so_dong, chi_tiet) VALUES ('${batDau}', '${new Date().toISOString()}', '${trangThai}', ${kq.so_bang}, ${kq.so_dong}, '${JSON.stringify(kq).replace(/'/g, "''")}')`).run()
  await db.prepare('DELETE FROM _dong_bo WHERE id NOT IN (SELECT id FROM _dong_bo ORDER BY id DESC LIMIT 60)').run()
  return kq
}

export async function lanChepGanNhat(db: D1Like) {
  try {
    const { results } = await db.prepare('SELECT bat_dau, ket_thuc, trang_thai, so_bang, so_dong, chi_tiet FROM _dong_bo ORDER BY id DESC LIMIT 1').all()
    const r = results[0]
    if (!r) return null
    const ct = JSON.parse(r.chi_tiet || '{}')
    return { bat_dau: r.bat_dau, ket_thuc: r.ket_thuc, trang_thai: r.trang_thai, so_bang: r.so_bang, so_dong: r.so_dong, loi: ct.loi ?? {}, cot_moi: ct.cot_moi ?? {}, khop: ct.khop ?? null, lech: ct.lech ?? {}, bang_cu: ct.bang_cu ?? {} }
  } catch { return null } // chưa chép lần nào: bảng nhật ký chưa có
}
