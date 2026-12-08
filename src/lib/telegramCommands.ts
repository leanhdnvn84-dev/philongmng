/**
 * Phần thuần của Telegram giai đoạn 2: đọc lệnh và kiểm tra bí mật webhook. Không gọi mạng, không chứa token.
 */
export interface TelegramCommand { name: string; args: string }

/** "/tiendo@TenBot CV-001 nội dung" → { name: 'tiendo', args: 'CV-001 nội dung' }. Không phải lệnh thì trả về null. */
export function parseCommand(text: unknown): TelegramCommand | null {
  const t = String(text ?? '').trim()
  const m = /^\/([a-zA-Z_]+)(?:@[A-Za-z0-9_]+)?(?:\s+([\s\S]*))?$/.exec(t)
  if (!m) return null
  return { name: m[1].toLowerCase(), args: (m[2] ?? '').trim() }
}

/** Bí mật webhook phải khớp đúng và đủ dài. Thiếu cấu hình thì luôn từ chối. */
export function isValidWebhookSecret(got: string | null | undefined, want: string | undefined): boolean {
  if (!want || want.length < 16 || !got) return false
  if (got.length !== want.length) return false
  let diff = 0
  for (let i = 0; i < want.length; i++) diff |= got.charCodeAt(i) ^ want.charCodeAt(i)
  return diff === 0
}

/** Mã số 6 chữ số cho liên kết tài khoản, lấy từ bộ sinh ngẫu nhiên. */
export function linkCode(bytes: Uint8Array): string {
  const n = ((bytes[0] << 24) | (bytes[1] << 16) | (bytes[2] << 8) | bytes[3]) >>> 0
  return String(n % 1_000_000).padStart(6, '0')
}

/** Mã nút xác nhận, chữ và số in hoa, đủ ngắn để nằm trong giới hạn 64 byte của callback_data. */
export function confirmCode(bytes: Uint8Array): string {
  const alphabet = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'
  return Array.from(bytes.slice(0, 8), (b) => alphabet[b % alphabet.length]).join('')
}
