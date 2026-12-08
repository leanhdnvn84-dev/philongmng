import 'server-only'

/**
 * Trạng thái các tích hợp của hệ thống, cho trang Cài đặt hệ thống.
 * Chỉ trả về "đã cấu hình hay chưa" và nơi nhập biến. Không bao giờ trả về giá trị khóa.
 */
export interface IntegrationCheck { key: string; label: string; ok: boolean; cach_bat: string }

type Env = Record<string, string | undefined>
const set = (env: Env, ...names: string[]) => names.every((n) => Boolean(env[n] && env[n]!.trim()))

export function integrationChecks(env: Env): IntegrationCheck[] {
  return [
    { key: 'db', label: 'Cơ sở dữ liệu (Supabase service role)', ok: set(env, 'SUPABASE_SERVICE_ROLE_KEY'), cach_bat: 'Thêm SUPABASE_SERVICE_ROLE_KEY trong Cloudflare → Variables and Secrets' },
    { key: 'cron', label: 'Lịch tự động 01:00 và 08:00 (sao lưu, cảnh báo)', ok: env.CRON_ENABLED === '1' && set(env, 'CRON_SECRET'), cach_bat: 'Đặt CRON_ENABLED = 1 và có CRON_SECRET' },
    { key: 'drive', label: 'Gửi email cảnh báo và sao lưu qua script', ok: set(env, 'DRIVE_UPLOAD_URL', 'DRIVE_UPLOAD_TOKEN'), cach_bat: 'Thêm DRIVE_UPLOAD_URL và DRIVE_UPLOAD_TOKEN' },
    { key: 'push', label: 'Thông báo đẩy trên điện thoại (VAPID)', ok: set(env, 'VAPID_PUBLIC_KEY', 'VAPID_PRIVATE_KEY', 'VAPID_SUBJECT'), cach_bat: 'Thêm VAPID_PUBLIC_KEY, VAPID_PRIVATE_KEY, VAPID_SUBJECT' },
    { key: 'telegram', label: 'Telegram (thông báo công việc)', ok: set(env, 'TELEGRAM_BOT_TOKEN', 'TELEGRAM_CHAT_ID'), cach_bat: 'Thêm TELEGRAM_BOT_TOKEN và TELEGRAM_CHAT_ID' },
  ]
}
