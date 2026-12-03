import 'server-only'
import * as webpush from 'web-push'
import { supabaseAdmin } from '@/lib/supabase/admin'

export interface PushPayload { title: string; body: string; url: string; tag?: string }

let ready: boolean | null = null

/** Khóa VAPID lấy từ biến môi trường. Thiếu khóa thì chức năng thông báo đẩy tắt, các chức năng khác vẫn chạy. */
function configured(): boolean {
  if (ready !== null) return ready
  const pub = process.env.VAPID_PUBLIC_KEY, priv = process.env.VAPID_PRIVATE_KEY
  ready = !!(pub && priv)
  if (ready) webpush.setVapidDetails(process.env.VAPID_SUBJECT || 'https://philong.cloud', pub!, priv!)
  return ready
}

export const pushConfigured = () => !!(process.env.VAPID_PUBLIC_KEY && process.env.VAPID_PRIVATE_KEY)

/** Gửi thông báo tới mọi thiết bị đã đăng ký của các khóa người dùng. Không ném lỗi ra ngoài; trả về số lần gửi thành công. */
export async function guiThongBaoDay(userKeys: string[], payload: PushPayload): Promise<number> {
  if (!userKeys.length || !configured()) return 0
  try {
    const db = supabaseAdmin()
    const { data } = await db.from('push_dang_ky').select('id, endpoint, p256dh, auth_key').in('user_key', userKeys)
    const body = JSON.stringify(payload)
    const results = await Promise.allSettled((data ?? []).map((r: any) =>
      webpush.sendNotification({ endpoint: r.endpoint, keys: { p256dh: r.p256dh, auth: r.auth_key } }, body, { TTL: 3600 })
        .catch(async (e: any) => {
          // 404/410: trình duyệt đã hủy đăng ký, xóa để không gửi lại
          if (e?.statusCode === 404 || e?.statusCode === 410) await db.from('push_dang_ky').delete().eq('id', r.id)
          throw e
        })))
    return results.filter((x) => x.status === 'fulfilled').length
  } catch {
    return 0
  }
}
