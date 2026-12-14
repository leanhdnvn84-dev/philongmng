/**
 * Gộp các lần đọc danh sách xảy ra gần như cùng lúc (trong ~12 ms) thành một yêu cầu POST /api/gop.
 * Trả về Response giống fetch để nơi gọi không phải đổi cách đọc kết quả.
 * URL không gộp được (xem một bản ghi, route riêng) đi thẳng bằng fetch.
 */
const CHO_MS = 12
const TOI_DA = 16
const GOP = /^\/api\/[a-z0-9_]+(\?[^#]*)?$/

type Cho = { url: string; ok: (r: Response) => void; loi: (e: unknown) => void }
let hang: Cho[] = []
let hen: ReturnType<typeof setTimeout> | null = null

const traLoi = (status: number, body: unknown) => new Response(JSON.stringify(body), { status, headers: { 'Content-Type': 'application/json' } })

export function docGop(url: string, f: typeof fetch = fetch): Promise<Response> {
  if (!GOP.test(url)) return f(url, { headers: { 'Content-Type': 'application/json' } })
  return new Promise((ok, loi) => {
    hang.push({ url, ok, loi })
    if (hang.length >= TOI_DA) gui(f)
    else if (!hen) hen = setTimeout(() => gui(f), CHO_MS)
  })
}

async function gui(f: typeof fetch) {
  if (hen) { clearTimeout(hen); hen = null }
  const lo = hang; hang = []
  if (!lo.length) return
  // một yêu cầu thì gọi thẳng, không cần gộp
  if (lo.length === 1) { f(lo[0].url, { headers: { 'Content-Type': 'application/json' } }).then(lo[0].ok, lo[0].loi); return }
  // URL trùng trong cùng lô chỉ hỏi một lần
  const urls = Array.from(new Set(lo.map((c) => c.url)))
  try {
    const r = await f('/api/gop', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ urls }) })
    if (r.status === 401) { for (const c of lo) c.ok(traLoi(401, { success: false, error: 'Phiên đăng nhập đã hết' })); return }
    const j = await r.json().catch(() => null)
    if (!r.ok || !j?.success || !Array.isArray(j.data) || j.data.length !== urls.length) throw new Error('gop')
    const theoUrl = new Map(urls.map((u, i) => [u, j.data[i] as { status: number; body: unknown }]))
    for (const c of lo) { const x = theoUrl.get(c.url)!; c.ok(traLoi(x.status, x.body)) }
  } catch {
    // máy chủ cũ chưa có /api/gop hoặc mạng chập chờn: gọi riêng từng cái như trước
    for (const c of lo) f(c.url, { headers: { 'Content-Type': 'application/json' } }).then(c.ok, c.loi)
  }
}
