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

/** Telegram chỉ nhận bí mật webhook gồm chữ không dấu, số, "_" và "-", dài 1 đến 256 ký tự. */
export function webhookSecretProblem(secret: string | undefined): string | null {
  if (!secret) return 'Chưa có TELEGRAM_WEBHOOK_SECRET trên Cloudflare'
  if (secret.length < 16) return 'TELEGRAM_WEBHOOK_SECRET phải dài ít nhất 16 ký tự'
  if (!/^[A-Za-z0-9_-]{16,256}$/.test(secret)) return 'TELEGRAM_WEBHOOK_SECRET chỉ được gồm chữ không dấu, số, dấu gạch dưới _ hoặc gạch ngang -, không có khoảng trắng'
  return null
}

/** Token bot có dạng "số:chuỗi", không có khoảng trắng hay xuống dòng. Chỉ kiểm tra định dạng, không hiển thị token. */
export function botTokenProblem(token: string | undefined): string | null {
  if (!token) return 'Chưa có TELEGRAM_BOT_TOKEN trên Cloudflare'
  if (/\s/.test(token)) return 'TELEGRAM_BOT_TOKEN có khoảng trắng hoặc xuống dòng. Dán lại token, không kèm dấu cách'
  if (!/^\d+:[A-Za-z0-9_-]+$/.test(token)) return 'TELEGRAM_BOT_TOKEN sai định dạng (phải có dạng số, dấu hai chấm, rồi chuỗi chữ và số)'
  return null
}

/** "/nhapkho MÃ SỐ_LƯỢNG ghi chú" → { id, qty, ghi_chu }. Số lượng phải lớn hơn 0. */
export function parseKhoArgs(args: string): { id: string; qty: number; ghi_chu: string } | null {
  const m = /^(\S+)\s+(\d+(?:[.,]\d+)?)(?:\s+([\s\S]+))?$/.exec(args.trim())
  if (!m) return null
  const qty = Number(m[2].replace(',', '.'))
  if (!(qty > 0)) return null
  return { id: m[1], qty, ghi_chu: (m[3] ?? '').trim() }
}

/** "/tuchoi MÃ lý do" → { id, ly_do }. */
export function parseTuChoiArgs(args: string): { id: string; ly_do: string } | null {
  const m = /^(\S+)\s+([\s\S]+)$/.exec(args.trim())
  if (!m) return null
  return { id: m[1], ly_do: m[2].trim() }
}

/** Đề xuất có dòng nào đơn giá > 0 thì coi là có số tiền: chỉ duyệt trên web (có kiểm tra ngưỡng 2 cấp). */
export function hasAmount(lines: Array<{ don_gia?: unknown }>): boolean {
  return lines.some((l) => Number(l.don_gia ?? 0) > 0)
}
