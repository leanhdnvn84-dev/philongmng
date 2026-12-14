import { getAuth } from '@/lib/auth'
import { fail, ok } from '@/lib/http'
import { supabaseAdmin } from '@/lib/supabase/admin'

/** Phiên bản thay đổi của từng bảng: dự phòng khi trình duyệt không nhận được tin Realtime. */
export async function GET() {
  const auth = await getAuth().catch(() => null)
  if (!auth) return fail('Chưa đăng nhập', 401)
  const { data, error } = await supabaseAdmin().from('thay_doi').select('bang, phien_ban')
  if (error) return fail('Lỗi cơ sở dữ liệu', 500)
  return ok({ data: Object.fromEntries((data ?? []).map((r) => [r.bang, Number(r.phien_ban)])) })
}
