/** Tóm tắt kết quả "Làm mới kế hoạch bảo trì" (hàm lam_moi_ke_hoach_bao_tri) thành vài dòng cho người dùng. */
export interface KetQuaLamMoi {
  xoa_trung: string[]; tao: { kv: string; hm: string }[]; bat_lai: string[]; tam_ngung: string[]; xoa: string[]
  gan_lai: number; tu_ngung_co_nhat_ky: string[]
}

const ds = (a: string[], toiDa = 8) => (a.length > toiDa ? `${a.slice(0, toiDa).join(', ')}… (+${a.length - toiDa})` : a.join(', '))

export function tomTatLamMoi(k: KetQuaLamMoi, chay: boolean): string {
  const dong: string[] = []
  if (k.tao.length) dong.push(`${chay ? 'Đã tạo' : 'Sẽ tạo'} ${k.tao.length} kế hoạch cho vị trí + hạng mục đã có nhật ký`)
  if (k.bat_lai.length) dong.push(`${chay ? 'Đã bật lại' : 'Sẽ bật lại'} ${k.bat_lai.length} kế hoạch nay đã có nhật ký: ${ds(k.bat_lai)}`)
  if (k.tam_ngung.length) dong.push(`${chay ? 'Đã tạm ngưng' : 'Sẽ tạm ngưng'} ${k.tam_ngung.length} kế hoạch của vị trí/hạng mục đã ngưng: ${ds(k.tam_ngung)}`)
  if (k.xoa_trung.length) dong.push(`${chay ? 'Đã xóa' : 'Sẽ xóa'} ${k.xoa_trung.length} kế hoạch trùng: ${ds(k.xoa_trung)}`)
  if (k.xoa.length) dong.push(`${chay ? 'Đã xóa' : 'Sẽ xóa'} ${k.xoa.length} kế hoạch tạm ngưng không có nhật ký: ${ds(k.xoa)}`)
  if (k.gan_lai) dong.push(`${chay ? 'Đã gắn lại' : 'Sẽ gắn lại'} ${k.gan_lai} nhật ký vào đúng kế hoạch`)
  if (!dong.length) dong.push('Kế hoạch đã khớp với nhật ký bảo trì, không có gì cần làm mới')
  else if (chay) dong.push('Bản sao các kế hoạch bị xóa được lưu trong nhật ký hệ thống')
  if (k.tu_ngung_co_nhat_ky.length) dong.push(`Giữ nguyên ${k.tu_ngung_co_nhat_ky.length} kế hoạch do người dùng tự tạm ngưng: ${ds(k.tu_ngung_co_nhat_ky)}`)
  return `${chay ? 'Đã làm mới kế hoạch' : 'Xem trước, chưa thay đổi gì'}:\n${dong.map((d) => `• ${d}`).join('\n')}`
}

// kế hoạch do hệ thống tự tạm ngưng (chuẩn hóa 12/2026) vì chưa có lần bảo trì nào
export const KE_HOACH_TU_NGUNG = /chưa có lần bảo trì nào/
export const boTuNgung = (ghiChu: string | null | undefined) =>
  (ghiChu ?? '').replace(/\n?Tạm ngưng vì chưa có lần bảo trì nào[^\n]*/g, '').trim() || null
