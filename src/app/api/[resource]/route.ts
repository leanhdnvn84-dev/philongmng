import { NextRequest } from 'next/server'
import { dataDb } from '@/lib/dataDb'
import { guard, ok, fail, dbError } from '@/lib/http'
import { sanitize, validate, audit } from '@/lib/crud'
import { notifyCreated } from '@/lib/telegramNotify'

type Ctx = { params: Promise<{ resource: string }> }

/** PostgREST returns at most 1000 rows per request: read larger ranges in pages so counts and long lists are never silently cut. */
async function rangeAll(q: any, from: number, to: number) {
  const out: any[] = []; let count: number | null = null
  for (let s = from; s <= to; s += 1000) {
    const e = Math.min(to, s + 999)
    const { data, error, count: c } = await q.range(s, e)
    if (error) return { data: null, error, count: null }
    if (count === null) count = c ?? null
    out.push(...(data ?? []))
    if ((data?.length ?? 0) < e - s + 1) break
  }
  return { data: out, error: null, count }
}

// thời gian xử lý ở server gửi kèm (Server-Timing) để phần đo tốc độ tách được mạng và server
export async function GET(req: NextRequest, ctx: Ctx) {
  const t0 = Date.now()
  const r = await docDs(req, ctx)
  r.headers.set('Server-Timing', `app;dur=${Date.now() - t0}`)
  return r
}

async function docDs(req: NextRequest, ctx: Ctx) {
  const params = await ctx.params
  const url = new URL(req.url)
  const optionsMode = url.searchParams.get('options') === '1'
  // dropdown labels are available to every active user; full lists need 'view'
  const g = await guard(params.resource, 'view', { skipPermission: optionsMode })
  if (g instanceof Response) return g
  const { res } = g
  const db = dataDb()

  if (optionsMode) {
    const { data, error } = await rangeAll(db.from(res.table).select(res.optionSelect ?? '*').order('id'), 0, 4999)
    if (error) return dbError(error)
    const options = (data as any[]).map((r) => ({ value: r.id, label: res.optionLabel(r), ...(res.retired?.(r) ? { off: res.retiredText ?? 'đã nghỉ việc' } : {}) }))
      .sort((a, b) => String(a.label).localeCompare(String(b.label), 'vi'))
    return ok({ data: options })
  }

  // distinct values of one declared ref/select column (left filter panel)
  const distinct = url.searchParams.get('distinct')
  if (distinct) {
    const f = res.fields.find((x) => x.name === distinct && (x.type === 'ref' || x.type === 'select'))
    if (!f) return fail('Cột không hợp lệ')
    const { data, error } = await rangeAll(db.from(res.view ?? res.table).select(f.name).not(f.name, 'is', null).order('id'), 0, 19999)
    if (error) return dbError(error)
    return ok({ data: Array.from(new Set((data as any[]).map((r) => r[f.name]))) })
  }

  const page = Math.max(1, parseInt(url.searchParams.get('page') || '1') || 1)
  const pageSize = Math.min(2000, Math.max(1, parseInt(url.searchParams.get('pageSize') || '50') || 50))
  const countBy = url.searchParams.get('countBy')
  const countField = countBy ? res.fields.find((x) => x.name === countBy && ['date', 'select', 'ref', 'bool'].includes(x.type)) : undefined
  if (countBy && !countField) return fail('Cột không hợp lệ')
  let query: any = db.from(res.view ?? res.table).select(countField ? countField.name : '*', countField ? undefined : { count: 'exact' })

  // equality filters on declared fields only (column names never come from the client)
  for (const f of res.fields) {
    const v = url.searchParams.get(f.name)
    if (v === null || v === '' || f.type === 'password') continue
    query = v === '__NULL__' ? query.is(f.name, null) : f.type === 'bool' ? query.eq(f.name, v === 'true') : query.eq(f.name, v)
  }
  // "not equal" on declared select fields: ne_<field> (also keeps rows where the field is empty)
  for (const f of res.fields) {
    if (f.type !== 'select') continue
    const v = url.searchParams.get(`ne_${f.name}`)
    // several values separated by | (e.g. everything that is neither in store nor disposed of)
    if (v && /^[^,()"\\]{1,120}$/.test(v)) query = query.or(`${f.name}.is.null,${f.name}.not.in.(${v.split('|').map((x) => `"${x.trim()}"`).join(',')})`)
  }
  // numeric range filters on declared number/money fields: gt_<field>, gte_<field>, lt_<field>, lte_<field>
  for (const f of res.fields) {
    if (f.type !== 'number' && f.type !== 'money') continue
    for (const op of ['gt', 'gte', 'lt', 'lte'] as const) {
      const v = url.searchParams.get(`${op}_${f.name}`)
      if (v !== null && v !== '' && Number.isFinite(Number(v))) query = query[op](f.name, Number(v))
    }
  }
  // date range on a calendar column (from/to = YYYY-MM-DD); dateField picks one of the declared ones
  const dateCols = [res.dateField, ...(res.calendarFields ?? []).map((c) => c.name)].filter(Boolean) as string[]
  const reqCol = url.searchParams.get('dateField')
  const dateCol = reqCol && dateCols.includes(reqCol) ? reqCol : res.dateField
  if (dateCol) {
    const from = url.searchParams.get('from'), to = url.searchParams.get('to')
    const D = /^\d{4}-\d{2}-\d{2}$/
    if (from && D.test(from)) query = query.gte(dateCol, from)
    if (to && D.test(to)) query = query.lte(dateCol, to)
    if (url.searchParams.get('latest') === '1') query = query.not(dateCol, 'is', null).order(dateCol, { ascending: false })
  }
  const search = (url.searchParams.get('search') || '').replace(/[,()%*\\"]/g, ' ').trim().slice(0, 100)
  if (search && res.searchFields.length) {
    query = query.or(res.searchFields.map((f) => `${f}.ilike.%${search}%`).join(','))
  }
  if (countField) {
    // grouped counts for the status tabs / calendar badges: one small request instead of one per tab or 2000 rows
    const { data, error } = await rangeAll(query.order('id'), 0, 19999)
    if (error) return dbError(error)
    const counts: Record<string, number> = {}
    for (const r of data as any[]) { const k = String(r[countField.name] ?? '').slice(0, 10 + (countField.type === 'date' ? 0 : 190)); if (k) counts[k] = (counts[k] ?? 0) + 1 }
    return ok({ data: counts })
  }
  let ordered = query.order(res.orderBy.column, { ascending: res.orderBy.ascending, nullsFirst: false })
  for (const o of res.orderBy.thenBy ?? []) ordered = ordered.order(o.column, { ascending: o.ascending, nullsFirst: false })
  const { data, error, count } = await rangeAll(ordered.order('id', { ascending: false }), (page - 1) * pageSize, page * pageSize - 1)
  if (error) return dbError(error)
  return ok({ data, total: count ?? 0, page, pageSize })
}

export async function POST(req: NextRequest, ctx: Ctx) {
  const params = await ctx.params
  const g = await guard(params.resource, 'create')
  if (g instanceof Response) return g
  const { res, auth } = g
  const body = await req.json().catch(() => null)
  if (!body || typeof body !== 'object') return fail('Dữ liệu không hợp lệ')

  const { data, errors } = sanitize(res, body, true)
  if (res.key === 'users' && (!body.password || String(body.password).length < 8)) errors.push('Mật khẩu tối thiểu 8 ký tự')
  if (errors.length) return fail(errors.join('; '))
  const bad = await validate(res, data, null, auth)
  if (bad) return fail(bad)

  const db = dataDb()
  let authUserId: string | null = null
  if (res.key === 'users') {
    const { data: created, error: e } = await db.auth.admin.createUser({ email: data.email, password: String(body.password), email_confirm: true, user_metadata: { doi_mat_khau: true } })
    if (e) return fail(/already|registered|exists/i.test(e.message) ? 'Email đã tồn tại' : 'Không tạo được tài khoản', 409)
    authUserId = created.user.id
    data.id = authUserId
  }

  const { data: rows, error } = await db.from(res.table).insert(data).select()
  if (error) {
    if (authUserId) await db.auth.admin.deleteUser(authUserId) // no orphan login
    return dbError(error)
  }
  await audit(auth, res.table, rows[0].id, 'create', data)
  await notifyCreated(res.key, rows[0], auth.name)
  return ok({ data: rows[0] })
}
