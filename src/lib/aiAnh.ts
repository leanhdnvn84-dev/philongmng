import { MIME_ANH, type Anh } from '@/lib/ai'

const MAX = 4 * 1024 * 1024

/** Lấy ảnh từ form gửi lên (đã thu nhỏ ở trình duyệt). Trả lỗi bằng chữ nếu ảnh không hợp lệ. */
export async function layAnh(form: FormData, key: string, toiDa: number): Promise<Anh[] | string> {
  const files = form.getAll(key).filter((f): f is File => f instanceof File)
  if (files.length > toiDa) return `Tối đa ${toiDa} ảnh`
  const out: Anh[] = []
  for (const f of files) {
    if (!MIME_ANH.test(f.type || '')) return `${f.name || 'Tệp'}: chỉ nhận ảnh JPG, PNG, WEBP`
    if (f.size > MAX) return `${f.name || 'Ảnh'}: quá 4 MB`
    out.push({ mime: f.type as Anh['mime'], data: Buffer.from(await f.arrayBuffer()).toString('base64') })
  }
  return out
}
