/**
 * Ảnh chụp kết quả lần đọc gần nhất (danh sách, ô đếm, danh sách chọn) để mở lại trang là thấy ngay,
 * rồi thay bằng dữ liệu mới khi tải xong. Giữ trong bộ nhớ và sessionStorage của tab (đóng tab là mất).
 * Trang đăng nhập xóa hết, để người dùng sau trên cùng máy không thấy dữ liệu của người trước.
 */
const TIEN_TO = 'pl-anh:'
const TOI_DA = 80
const bo = new Map<string, unknown>()

export function docAnh<T = any>(k: string): T | undefined {
  if (bo.has(k)) return bo.get(k) as T
  try { const s = sessionStorage.getItem(TIEN_TO + k); if (s) { const v = JSON.parse(s); bo.set(k, v); return v } } catch { /* bộ nhớ bị chặn */ }
  return undefined
}

export function ghiAnh(k: string, v: unknown) {
  bo.delete(k); bo.set(k, v)
  if (bo.size > TOI_DA) bo.delete(bo.keys().next().value as string)
  try {
    sessionStorage.setItem(TIEN_TO + k, JSON.stringify(v))
    const khoa = Object.keys(sessionStorage).filter((x) => x.startsWith(TIEN_TO))
    if (khoa.length > TOI_DA) for (const x of khoa.slice(0, khoa.length - TOI_DA)) sessionStorage.removeItem(x)
  } catch { /* đầy bộ nhớ hoặc bị chặn: chỉ giữ trong bộ nhớ */ }
}

export function xoaAnh() {
  bo.clear()
  try { for (const x of Object.keys(sessionStorage)) if (x.startsWith(TIEN_TO)) sessionStorage.removeItem(x) } catch { /* ignore */ }
}
