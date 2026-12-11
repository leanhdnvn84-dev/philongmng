import { D1_CHI_SUPABASE, D1_KHONG_CHU, D1_PK, D1_TABLES, d1Cols, type D1Col } from '@/lib/d1Spec'
import { D1_VIEWS, d1ViewSpec, lowerVN } from '@/lib/d1Views'

/** so chữ như collation ICU "en-US" của Supabase; hai chuỗi tương đương (vd. dấu dựng sẵn và dấu tổ hợp) thì so từng byte như Postgres */
const ICU = new Intl.Collator('en-US')
export const soChu = (a: string, b: string) => ICU.compare(a, b) || (a < b ? -1 : a > b ? 1 : 0)

/** cột và kiểu của một bảng hoặc view trên D1 */
const cotCua = (t: string): D1Col[] | null =>
  D1_TABLES[t] ? d1Cols(t) : D1_VIEWS[t] ? d1ViewSpec(t).split(' ').map((c) => { const [name, k] = c.split(':'); return { name, kind: (k ?? 't') as D1Col['kind'] } }) : null

/* Lớp truy vấn trên Cloudflare D1 có cùng cách gọi với supabase-js (from().select().eq()…), để code hiện tại
 * chạy được trên cả hai nơi. Chỉ hỗ trợ đúng phần ứng dụng đang dùng. Mọi giá trị đi qua tham số (?),
 * tên bảng/cột được kiểm tra chặt nên không thể chèn SQL. */

export interface D1Stmt {
  bind(...v: unknown[]): D1Stmt
  all<T = Record<string, unknown>>(): Promise<{ results: T[] }>
  run(): Promise<unknown>
}
export interface D1Db { prepare(sql: string): D1Stmt; batch(stmts: D1Stmt[]): Promise<{ results?: unknown[] }[]> }

export interface D1Err { message: string; code?: string }
export interface D1Res<T = any> { data: T; error: D1Err | null; count: number | null; status: number; statusText: string }

const ID = /^[a-z_][a-z0-9_]*$/
function col(c: string) {
  const s = c.trim()
  if (!ID.test(s)) throw new D1QueryError(`Tên cột không hợp lệ: ${s}`)
  return s
}
class D1QueryError extends Error {}

/** tách theo dấu phẩy ở cấp ngoài cùng (không tách trong ngoặc) */
export function tachCap(s: string): string[] {
  const out: string[] = []
  let depth = 0, cur = '', quote = false
  for (const ch of s) {
    if (ch === '"') quote = !quote
    if (!quote && ch === '(') depth++
    if (!quote && ch === ')') depth--
    if (!quote && depth === 0 && ch === ',') { out.push(cur); cur = ''; continue }
    cur += ch
  }
  if (cur.trim()) out.push(cur)
  return out.map((x) => x.trim()).filter(Boolean)
}

type W = { sql: string; params: unknown[] }

/** giá trị gửi xuống SQLite: đúng/sai → 1/0, đối tượng → JSON */
export function enc(v: unknown): unknown {
  if (v === undefined) return null
  if (typeof v === 'boolean') return v ? 1 : 0
  if (v instanceof Date) return v.toISOString()
  if (v !== null && typeof v === 'object') return JSON.stringify(v)
  return v
}

function soSanh(c: string, op: string, v: unknown): W {
  const k = col(c)
  switch (op) {
    case 'eq': return { sql: `${k} = ?`, params: [enc(v)] }
    case 'neq': return { sql: `${k} <> ?`, params: [enc(v)] } // như Postgres: dòng NULL không khớp
    case 'gt': return { sql: `${k} > ?`, params: [enc(v)] }
    case 'gte': return { sql: `${k} >= ?`, params: [enc(v)] }
    case 'lt': return { sql: `${k} < ?`, params: [enc(v)] }
    case 'lte': return { sql: `${k} <= ?`, params: [enc(v)] }
    case 'like': return { sql: `${k} LIKE ? ESCAPE '\\'`, params: [String(v)] }
    case 'ilike': return { sql: `${lowerVN(k)} LIKE ${lowerVN('?')} ESCAPE '\\'`, params: [String(v)] }
    case 'in': return { sql: `${k} IN (SELECT value FROM json_each(?))`, params: [JSON.stringify((v as unknown[]).map(enc))] }
    case 'is':
      if (v === null || v === 'null') return { sql: `${k} IS NULL`, params: [] }
      if (v === true || v === 'true') return { sql: `${k} = 1`, params: [] }
      if (v === false || v === 'false') return { sql: `${k} = 0`, params: [] }
      throw new D1QueryError(`is() không hỗ trợ giá trị ${String(v)}`)
    default: throw new D1QueryError(`Toán tử chưa hỗ trợ: ${op}`)
  }
}

/** giá trị trong chuỗi or(): bỏ nháy kép; * là ký tự đại diện của like/ilike */
const giaTri = (s: string) => (s.startsWith('"') && s.endsWith('"') ? s.slice(1, -1) : s)

/** chuyển chuỗi lọc kiểu PostgREST (or/and lồng nhau) sang SQL */
export function boLoc(s: string, noi: 'OR' | 'AND'): W {
  const parts: W[] = tachCap(s).map((p) => {
    const m = /^(and|or)\((.*)\)$/s.exec(p)
    if (m) return boLoc(m[2], m[1] === 'and' ? 'AND' : 'OR')
    const i = p.indexOf('.'), j = p.indexOf('.', i + 1)
    if (i < 0 || j < 0) throw new D1QueryError(`Điều kiện lọc không hợp lệ: ${p}`)
    let c = p.slice(0, i), op = p.slice(i + 1, j), rest = p.slice(j + 1), phu = false
    if (op === 'not') { phu = true; const k = rest.indexOf('.'); op = rest.slice(0, k); rest = rest.slice(k + 1) }
    let v: unknown = giaTri(rest)
    if (op === 'like' || op === 'ilike') v = String(v).replace(/\*/g, '%')
    if (op === 'in') v = tachCap(String(v).replace(/^\(|\)$/g, '')).map(giaTri)
    const w = soSanh(c, op, v)
    return phu ? { sql: `NOT (${w.sql})`, params: w.params } : w
  })
  return { sql: `(${parts.map((p) => p.sql).join(` ${noi} `)})`, params: parts.flatMap((p) => p.params) }
}

/** đổi một dòng SQLite về đúng kiểu như Supabase trả: đúng/sai, JSON */
export function giaiMa(table: string, r: Record<string, unknown>) {
  for (const c of cotCua(table) ?? []) {
    if (!(c.name in r)) continue
    const v = r[c.name]
    if (c.kind === 'b' && v !== null) r[c.name] = v === 1 || v === true || v === '1'
    else if (c.kind === 'j' && typeof v === 'string') { try { r[c.name] = JSON.parse(v) } catch { /* giữ chuỗi */ } }
  }
  return r
}

interface Nhung { ten: string; cot: string[]; khoa: string; them: boolean }

/** tách danh sách cột của select(); mục dạng bang(cot1, cot2) là bảng liên kết qua cột id_bang */
function phanTichSelect(s: string) {
  const cot: string[] = [], nhung: Nhung[] = []
  let tatCa = false
  for (const p of tachCap(s || '*')) {
    if (p === '*') { tatCa = true; continue }
    const m = /^([a-z_][a-z0-9_]*)\s*\((.*)\)$/s.exec(p)
    if (m) { nhung.push({ ten: m[1], cot: tachCap(m[2]).map(col), khoa: `id_${m[1]}`, them: false }); continue }
    cot.push(col(p))
  }
  for (const n of nhung) if (!tatCa && !cot.includes(n.khoa)) { cot.push(n.khoa); n.them = true }
  return { tatCa, cot, nhung }
}

type Op = 'select' | 'insert' | 'update' | 'delete' | 'upsert'

export class D1Query<T = any> implements PromiseLike<D1Res<T>> {
  private op: Op = 'select'
  private chon = '*'
  private traVe: string | null = null
  private dem: 'exact' | null = null
  private chiDem = false
  private loc: W[] = []
  private xep: { k: string; tang: boolean; nullDau: boolean; chu: boolean }[] = []
  private gioiHan: number | null = null
  private boQua = 0
  private mot: 'single' | 'maybe' | null = null
  private duLieu: Record<string, unknown>[] = []
  private trung: string[] = []
  private boQuaTrung = false
  private loiSom: string | null = null

  constructor(private db: D1Db, private table: string, private choGhi: boolean) {}

  private them(f: () => W) { try { this.loc.push(f()) } catch (e: any) { this.loiSom ??= e.message } return this }

  select(cols = '*', opts?: { count?: 'exact'; head?: boolean }) {
    if (this.op === 'select') { this.chon = cols; this.dem = opts?.count ?? null; this.chiDem = !!opts?.head }
    else this.traVe = cols
    return this
  }
  insert(rows: Record<string, unknown> | Record<string, unknown>[]) { this.op = 'insert'; this.duLieu = Array.isArray(rows) ? rows : [rows]; return this }
  upsert(rows: Record<string, unknown> | Record<string, unknown>[], o?: { onConflict?: string; ignoreDuplicates?: boolean }) {
    this.op = 'upsert'; this.duLieu = Array.isArray(rows) ? rows : [rows]
    this.trung = (o?.onConflict ?? (D1_PK[this.table] ?? ['id']).join(',')).split(',').map((x) => x.trim())
    this.boQuaTrung = !!o?.ignoreDuplicates
    return this
  }
  update(v: Record<string, unknown>) { this.op = 'update'; this.duLieu = [v]; return this }
  delete() { this.op = 'delete'; return this }

  eq(c: string, v: unknown) { return this.them(() => soSanh(c, 'eq', v)) }
  neq(c: string, v: unknown) { return this.them(() => soSanh(c, 'neq', v)) }
  gt(c: string, v: unknown) { return this.them(() => soSanh(c, 'gt', v)) }
  gte(c: string, v: unknown) { return this.them(() => soSanh(c, 'gte', v)) }
  lt(c: string, v: unknown) { return this.them(() => soSanh(c, 'lt', v)) }
  lte(c: string, v: unknown) { return this.them(() => soSanh(c, 'lte', v)) }
  like(c: string, v: string) { return this.them(() => soSanh(c, 'like', v)) }
  ilike(c: string, v: string) { return this.them(() => soSanh(c, 'ilike', v)) }
  in(c: string, v: unknown[]) { return this.them(() => soSanh(c, 'in', v)) }
  is(c: string, v: unknown) { return this.them(() => soSanh(c, 'is', v)) }
  not(c: string, op: string, v: unknown) { return this.them(() => { const w = soSanh(c, op, v); return { sql: `NOT (${w.sql})`, params: w.params } }) }
  or(s: string) { return this.them(() => boLoc(s, 'OR')) }
  match(o: Record<string, unknown>) { for (const [k, v] of Object.entries(o)) this.eq(k, v); return this }

  /** Postgres: tăng dần thì NULL ở cuối, giảm dần thì NULL ở đầu; SQLite ngược lại nên ghi rõ.
   *  Cột chữ (không phải ngày/giờ/uuid) xếp như collation ICU en-US của Supabase, xem doc(). */
  order(c: string, o?: { ascending?: boolean; nullsFirst?: boolean }) {
    try {
      const k = col(c), tang = o?.ascending ?? true, nullDau = o?.nullsFirst ?? !tang
      const chu = cotCua(this.table)?.find((x) => x.name === c)?.kind === 't' && !D1_KHONG_CHU.has(`${this.table}.${c}`)
      this.xep.push({ k, tang, nullDau, chu })
    } catch (e: any) { this.loiSom ??= e.message }
    return this
  }
  limit(n: number) { this.gioiHan = n; return this }
  range(a: number, b: number) { this.boQua = a; this.gioiHan = b - a + 1; return this }
  single() { this.mot = 'single'; return this }
  maybeSingle() { this.mot = 'maybe'; return this }

  then<A = D1Res<T>, B = never>(ok?: ((v: D1Res<T>) => A | PromiseLike<A>) | null, fail?: ((e: unknown) => B | PromiseLike<B>) | null) {
    return this.chay().then(ok, fail)
  }

  private where() {
    return this.loc.length ? { sql: ` WHERE ${this.loc.map((w) => w.sql).join(' AND ')}`, params: this.loc.flatMap((w) => w.params) } : { sql: '', params: [] as unknown[] }
  }

  private async chay(): Promise<D1Res<T>> {
    const tra = (data: any, error: D1Err | null, count: number | null = null): D1Res<T> =>
      ({ data, error, count, status: error ? 400 : 200, statusText: error ? 'Bad Request' : 'OK' })
    try {
      if (this.loiSom) return tra(null, { message: this.loiSom, code: 'D1_TRUY_VAN' })
      if (!ID.test(this.table) || !cotCua(this.table)) return tra(null, { message: `Bảng ${this.table} chưa có trên D1`, code: 'D1_CHUA_CO' })
      if (this.op !== 'select' && D1_VIEWS[this.table]) return tra(null, { message: `${this.table} là view, chỉ đọc`, code: 'D1_TRUY_VAN' })
      if (this.op !== 'select' && !this.choGhi) return tra(null, { message: 'D1 đang ở chế độ chỉ đọc', code: 'D1_CHI_DOC' })
      if (this.op === 'select') return await this.doc(tra)
      return await this.ghi(tra)
    } catch (e: any) {
      return tra(null, { message: String(e?.message ?? e), code: e instanceof D1QueryError ? 'D1_TRUY_VAN' : 'D1_LOI' })
    }
  }

  private async doc(tra: (d: any, e: D1Err | null, c?: number | null) => D1Res<T>) {
    const w = this.where()
    let count: number | null = null
    if (this.dem) {
      const { results } = await this.db.prepare(`SELECT count(*) AS n FROM ${this.table}${w.sql}`).bind(...w.params).all<{ n: number }>()
      count = Number(results[0]?.n ?? 0)
      if (this.chiDem) return tra(null, null, count)
    }
    const sel = phanTichSelect(this.chon)
    let results: Record<string, unknown>[]
    if (this.xep.some((x) => x.chu)) {
      // SQLite chỉ so từng byte, còn biểu thức đổi dấu quá sâu so với giới hạn 100 tầng của D1,
      // nên lấy hết dòng khớp điều kiện rồi xếp bằng Intl.Collator('en-US') (cùng ICU với Supabase), sau đó mới cắt trang.
      const an = sel.tatCa ? [] : this.xep.filter((x) => !sel.cot.includes(x.k)).map((x) => x.k)
      const cols = sel.tatCa ? '*' : [...sel.cot, ...an.map((k) => `${k} AS __xep_${k}`)].join(', ')
      const tat = (await this.db.prepare(`SELECT ${cols} FROM ${this.table}${w.sql}`).bind(...w.params).all()).results
      const gt = (r: Record<string, unknown>, k: string) => (an.includes(k) ? r[`__xep_${k}`] : r[k])
      tat.sort((a, b) => {
        for (const x of this.xep) {
          const p = gt(a, x.k) ?? null, q = gt(b, x.k) ?? null
          if (p === null || q === null) { if (p !== q) return (p === null) === x.nullDau ? -1 : 1; continue }
          const d = x.chu ? soChu(String(p), String(q)) : p < q ? -1 : p > q ? 1 : 0
          if (d) return x.tang ? d : -d
        }
        return 0
      })
      results = tat.slice(this.boQua, this.gioiHan === null ? undefined : this.boQua + this.gioiHan)
      for (const r of results) for (const k of an) delete r[`__xep_${k}`]
    } else {
      let sql = `SELECT ${sel.tatCa ? '*' : sel.cot.join(', ')} FROM ${this.table}${w.sql}`
      if (this.xep.length) sql += ` ORDER BY ${this.xep.map((x) => `(${x.k} IS NULL) ${x.nullDau ? 'DESC' : 'ASC'}, ${x.k} ${x.tang ? 'ASC' : 'DESC'}`).join(', ')}`
      if (this.gioiHan !== null || this.boQua) sql += ` LIMIT ${this.gioiHan ?? -1} OFFSET ${this.boQua}`
      results = (await this.db.prepare(sql).bind(...w.params).all()).results
    }
    const rows = results.map((r) => giaiMa(this.table, r))
    for (const n of sel.nhung) await this.nhung(rows, n)
    return this.ketQua(rows, tra, count)
  }

  /** gắn bảng liên kết (nhiều-một) theo cột id_<bảng> */
  private async nhung(rows: Record<string, unknown>[], n: Nhung) {
    if (!D1_TABLES[n.ten]) throw new D1QueryError(`Bảng liên kết ${n.ten} chưa có trên D1`)
    const ids = [...new Set(rows.map((r) => r[n.khoa]).filter((x) => x !== null && x !== undefined))]
    const map = new Map<unknown, Record<string, unknown>>()
    if (ids.length) {
      const cot = n.cot.includes('id') ? n.cot : [...n.cot, 'id']
      const { results } = await this.db.prepare(`SELECT ${cot.join(', ')} FROM ${n.ten} WHERE id IN (SELECT value FROM json_each(?))`).bind(JSON.stringify(ids)).all()
      for (const r of results) { const x = giaiMa(n.ten, r); const id = x.id; if (!n.cot.includes('id')) delete x.id; map.set(id, x) }
    }
    for (const r of rows) { r[n.ten] = map.get(r[n.khoa]) ?? null; if (n.them) delete r[n.khoa] }
  }

  private ketQua(rows: Record<string, unknown>[], tra: (d: any, e: D1Err | null, c?: number | null) => D1Res<T>, count: number | null = null) {
    if (this.mot === 'single' && rows.length !== 1) return tra(null, { message: 'JSON object requested, multiple (or no) rows returned', code: 'PGRST116' })
    if (this.mot === 'maybe') {
      if (rows.length > 1) return tra(null, { message: 'JSON object requested, multiple (or no) rows returned', code: 'PGRST116' })
      return tra(rows[0] ?? null, null, count)
    }
    return tra(this.mot === 'single' ? rows[0] : rows, null, count)
  }

  private async ghi(tra: (d: any, e: D1Err | null, c?: number | null) => D1Res<T>) {
    const ret = this.traVe === null ? '' : ` RETURNING ${phanTichSelect(this.traVe).tatCa ? '*' : phanTichSelect(this.traVe).cot.join(', ')}`
    const stmts: D1Stmt[] = []
    if (this.op === 'insert' || this.op === 'upsert') {
      if (!this.duLieu.length) return tra(this.traVe === null ? null : [], null)
      const cot = [...new Set(this.duLieu.flatMap((r) => Object.keys(r)))].map(col)
      // D1 giới hạn 100 tham số mỗi câu: chia lô, chạy chung một batch nên vẫn là tất cả hoặc không gì
      const moiCau = Math.max(1, Math.floor(100 / cot.length))
      let duoi = ''
      if (this.op === 'upsert') {
        const k = this.trung.map(col), capNhat = cot.filter((c) => !k.includes(c))
        duoi = ` ON CONFLICT (${k.join(', ')}) DO ${this.boQuaTrung || !capNhat.length ? 'NOTHING' : `UPDATE SET ${capNhat.map((c) => `${c} = excluded.${c}`).join(', ')}`}`
      }
      for (let i = 0; i < this.duLieu.length; i += moiCau) {
        const lo = this.duLieu.slice(i, i + moiCau)
        const sql = `INSERT INTO ${this.table} (${cot.join(', ')}) VALUES ${lo.map(() => `(${cot.map(() => '?').join(', ')})`).join(', ')}${duoi}${ret}`
        stmts.push(this.db.prepare(sql).bind(...lo.flatMap((r) => cot.map((c) => enc(r[c])))))
      }
    } else if (this.op === 'update') {
      const v = this.duLieu[0], cot = Object.keys(v).map(col), w = this.where()
      if (!cot.length) return tra(this.traVe === null ? null : [], null)
      stmts.push(this.db.prepare(`UPDATE ${this.table} SET ${cot.map((c) => `${c} = ?`).join(', ')}${w.sql}${ret}`).bind(...cot.map((c) => enc(v[c])), ...w.params))
    } else {
      const w = this.where()
      stmts.push(this.db.prepare(`DELETE FROM ${this.table}${w.sql}${ret}`).bind(...w.params))
    }
    const kq = await this.db.batch(stmts)
    if (this.traVe === null) return tra(null, null)
    const rows = kq.flatMap((r) => (r.results ?? []) as Record<string, unknown>[]).map((r) => giaiMa(this.table, r))
    return this.ketQua(rows, tra)
  }
}

/** đối tượng có cùng cách gọi from()/rpc()/auth như supabase-js, chạy trên D1. Đăng nhập (auth) và các bảng phiên/bảo mật vẫn ở Supabase. */
export function taoD1Client(db: D1Db, opts: { choGhi: boolean; auth: () => unknown; supabase?: () => { from(t: string): unknown } }) {
  return {
    from: (table: string) => (opts.supabase && D1_CHI_SUPABASE.includes(table) ? opts.supabase().from(table) : new D1Query(db, table, opts.choGhi)),
    rpc: async (fn: string) => ({ data: null, error: { message: `Hàm ${fn} chưa chuyển sang D1`, code: 'D1_CHUA_CO' }, count: null, status: 400, statusText: 'Bad Request' }),
    get auth() { return opts.auth() },
  }
}
