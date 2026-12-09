// Sửa đề xuất đã duyệt và hủy duyệt: phần thuần, không gọi cơ sở dữ liệu.

export type DongKeHoach = {
  id_vat_tu: string; ten: string | null; dvt: string | null
  cu: number; moi: number; chenh_lech: number; don_gia: number | null; ton: number; ton_sau: number; chan: boolean
}

const so = (n: number) => new Intl.NumberFormat('vi-VN', { maximumFractionDigits: 3 }).format(n)

/** Đổi lỗi từ hàm SQL thành câu tiếng Việt; trả null nếu không phải lỗi nghiệp vụ đã biết. */
export function loiDeXuatSua(message: string, ten?: (id: string) => string | undefined): string | null {
  const m = /DA_XUAT:([^:\s]+):(-?[\d.]+)/.exec(message)
  if (m) return `Vật tư ${ten?.(m[1]) ?? m[1]} đã xuất khỏi kho, tồn hiện tại chỉ còn ${so(Number(m[2]))}. Không thể giảm hoặc hủy phần đã xuất.`
  if (message.includes('DE_XUAT_CHUA_DUYET')) return 'Đề xuất không còn ở trạng thái "Đã duyệt", tải lại trang'
  if (message.includes('DE_XUAT_KHONG_TON_TAI')) return 'Không tìm thấy đề xuất'
  if (message.includes('THIEU_LY_DO')) return 'Nhập lý do sửa'
  if (message.includes('THIEU_DONG')) return 'Thêm ít nhất một dòng'
  return null
}

/** Chỉ giữ các dòng có thay đổi kho, để hiện bảng xem trước. */
export const dongThayDoi = (ke_hoach: DongKeHoach[]) => ke_hoach.filter((d) => Number(d.chenh_lech) !== 0)

/** Câu tóm tắt điều chỉnh kho (không có số tiền) cho thông báo và lịch sử. */
export function tomTatKeHoach(ke_hoach: DongKeHoach[]): string {
  const doi = dongThayDoi(ke_hoach)
  if (!doi.length) return 'Kho không thay đổi'
  return doi.map((d) => `${d.ten ?? d.id_vat_tu} ${d.chenh_lech > 0 ? '+' : '−'}${so(Math.abs(Number(d.chenh_lech)))}${d.dvt ? ' ' + d.dvt : ''}`).join(', ')
}
