/** Định dạng dùng chung cho client và server. Không import thư viện nào để dùng được ở mọi nơi. */

/** Gộp khoảng trắng, cắt còn tối đa n ký tự (thêm dấu …). */
export const catChu = (s: unknown, n: number) => {
  const t = String(s ?? '').replace(/\s+/g, ' ').trim()
  return t.length > n ? t.slice(0, n - 1) + '…' : t
}

/** Số kiểu Việt Nam: 1.234.567 */
export const soVN = (n: number) => new Intl.NumberFormat('vi-VN').format(n)

/** YYYY-MM-DD… → DD/MM/YYYY; rỗng thì trả `trong`. */
export const ngayVN = (iso: string | null | undefined, trong = '') => (iso ? `${iso.slice(8, 10)}/${iso.slice(5, 7)}/${iso.slice(0, 4)}` : trong)
