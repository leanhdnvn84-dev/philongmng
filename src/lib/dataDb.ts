import 'server-only'
import type { SupabaseClient } from '@supabase/supabase-js'
import { getCloudflareContext } from '@opennextjs/cloudflare'
import { supabaseAdmin } from '@/lib/supabase/admin'
import { taoD1Client, type D1Db } from '@/lib/d1Query'

/* Công tắc nơi đọc/ghi dữ liệu nghiệp vụ.
 *   DATA_BACKEND chưa đặt hoặc = "supabase": dùng Supabase như hiện nay (mặc định).
 *   DATA_BACKEND = "d1": dùng Cloudflare D1 (binding DB). Chỉ đọc, trừ khi đặt thêm D1_CHO_GHI = "1".
 * Đăng nhập (auth) luôn ở Supabase cho tới đợt chuyển đăng nhập. */

export type DataBackend = 'supabase' | 'd1'
export const dataBackend = (): DataBackend => (process.env.DATA_BACKEND === 'd1' ? 'd1' : 'supabase')

/** client D1 có cùng cách gọi với supabase-js; dùng cho công cụ đối chiếu và khi bật công tắc */
export function d1Client(db: D1Db, choGhi = process.env.D1_CHO_GHI === '1'): SupabaseClient {
  return taoD1Client(db, { choGhi, auth: () => supabaseAdmin().auth, supabase: () => supabaseAdmin() }) as unknown as SupabaseClient
}

export function dataDb(): SupabaseClient {
  if (dataBackend() === 'supabase') return supabaseAdmin()
  const db = (getCloudflareContext().env as Record<string, unknown>).DB as D1Db | undefined
  if (!db) throw new Error('DATA_BACKEND=d1 nhưng worker chưa gắn database D1 (binding "DB")')
  return d1Client(db)
}
