/** Đo tốc độ: kiểm tra mẫu gửi lên và tổng hợp trung vị / p90 theo đường dẫn. Dùng chung cho API và test. */
export type MauTocDo = { loai: 'trang' | 'api'; duong: string; ms: number; may_chu_ms?: number | null; mang?: string | null }

/** Bỏ số thứ tự / mã bản ghi khỏi đường dẫn để gom nhóm: /api/cong_viec/CV0012 → /api/cong_viec/:id */
export function gonDuong(d: string): string {
  const p = d.split('?')[0].split('#')[0].slice(0, 120)
  return p.replace(/\/[A-Z]{1,4}[0-9]{2,}(?=\/|$)/g, '/:id').replace(/\/[0-9a-f]{8}-[0-9a-f-]{27}(?=\/|$)/gi, '/:id').replace(/\/\d+(?=\/|$)/g, '/:id') || '/'
}

/** Lọc mẫu hợp lệ (tối đa 60 mẫu mỗi lần gửi, thời gian 0–120 giây). */
export function locMau(x: unknown): MauTocDo[] {
  if (!Array.isArray(x)) return []
  const out: MauTocDo[] = []
  for (const m of x.slice(0, 60)) {
    if (!m || (m.loai !== 'trang' && m.loai !== 'api') || typeof m.duong !== 'string') continue
    const ms = Math.round(Number(m.ms))
    if (!Number.isFinite(ms) || ms < 0 || ms > 120_000) continue
    const sv = m.may_chu_ms == null ? null : Math.round(Number(m.may_chu_ms))
    out.push({ loai: m.loai, duong: gonDuong(m.duong), ms, may_chu_ms: Number.isFinite(sv as number) && (sv as number) >= 0 ? sv : null, mang: typeof m.mang === 'string' ? m.mang.slice(0, 12) : null })
  }
  return out
}

const phanVi = (a: number[], q: number) => { if (!a.length) return null; const s = [...a].sort((x, y) => x - y); return s[Math.min(s.length - 1, Math.floor(q * s.length))] }

export type DongTongHop = { loai: string; duong: string; so_lan: number; trung_vi: number | null; p90: number | null; may_chu: number | null }

/** Gom theo loại + đường dẫn: số lần, trung vị, p90 (ms) và trung vị phần server. Sắp chậm nhất (p90) trước. */
export function tongHop(rows: { loai: string; duong: string; ms: number; may_chu_ms: number | null }[]): DongTongHop[] {
  const g = new Map<string, { loai: string; duong: string; ms: number[]; sv: number[] }>()
  for (const r of rows) {
    const k = `${r.loai} ${r.duong}`
    const e = g.get(k) ?? { loai: r.loai, duong: r.duong, ms: [], sv: [] }
    e.ms.push(r.ms); if (r.may_chu_ms != null) e.sv.push(r.may_chu_ms)
    g.set(k, e)
  }
  return Array.from(g.values()).map((e) => ({ loai: e.loai, duong: e.duong, so_lan: e.ms.length, trung_vi: phanVi(e.ms, 0.5), p90: phanVi(e.ms, 0.9), may_chu: phanVi(e.sv, 0.5) }))
    .sort((a, b) => (b.p90 ?? 0) - (a.p90 ?? 0))
}
