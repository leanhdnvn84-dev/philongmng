import { getResource } from '@/lib/resources'

/** Số yêu cầu tối đa trong một lần gộp. */
export const GOP_TOI_DA = 16

/**
 * Tên danh sách trong một URL được phép gộp: chỉ `/api/<danh sách>?…` đọc qua API danh sách chung.
 * Trả về null với mọi đường khác (xem một bản ghi, route riêng, URL lạ).
 */
export function tenGop(url: unknown): string | null {
  if (typeof url !== 'string' || url.length > 2000) return null
  const m = /^\/api\/([a-z0-9_]+)(\?[^#]*)?$/.exec(url)
  if (!m || !getResource(m[1])) return null
  return m[1]
}
