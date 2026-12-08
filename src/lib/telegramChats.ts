/**
 * Rút danh sách nhóm/chat từ kết quả getUpdates của Telegram Bot API.
 * Hàm thuần, không gọi mạng và không chứa token, nên kiểm thử được.
 */
export interface TelegramChat { id: string; title: string; type: string }

export function chatsFromUpdates(updates: unknown): TelegramChat[] {
  const seen = new Map<string, TelegramChat>()
  if (!Array.isArray(updates)) return []
  for (const u of updates) {
    const msg = (u as any)?.message ?? (u as any)?.channel_post ?? (u as any)?.my_chat_member?.chat
    const chat = msg?.chat ?? msg
    if (!chat || chat.id === undefined || chat.id === null) continue
    const id = String(chat.id)
    if (seen.has(id)) continue
    const title = String(chat.title ?? [chat.first_name, chat.last_name].filter(Boolean).join(' ') ?? '').trim() || '(không tên)'
    seen.set(id, { id, title, type: String(chat.type ?? '') })
  }
  return [...seen.values()]
}
