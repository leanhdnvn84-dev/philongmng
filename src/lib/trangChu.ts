/** Số liệu trang chủ trên điện thoại: việc của tôi hôm nay và các thẻ thao tác nhanh. Hàm thuần để kiểm thử. */
export type ViecTC = { id: string; noi_dung: string | null; canh_bao: string | null; id_nguoi_thuc_hien: string | null; nguoi_lam_cung: string | null }
export type LichTC = { id: string; ten_hang_muc: string | null; ten_khu_vuc: string | null; so_ngay_con_lai: number | null; canh_bao: string | null; id_nguoi_phu_trach: string | null }
export type HangNgayTC = { trang_thai: string | null; id_nguoi_thuc_hien: string | null; nguoi_lam_cung: string | null }

const coTrong = (ds: string | null, id: string) => String(ds ?? '').split(/[,;]+/).map((x) => x.trim()).includes(id)
const cuaToi = (r: { id_nguoi_thuc_hien: string | null; nguoi_lam_cung: string | null }, nv: string) => r.id_nguoi_thuc_hien === nv || coTrong(r.nguoi_lam_cung, nv)
export const daXongHN = (st: string | null) => { const s = (st ?? '').toLowerCase(); return (s.includes('hoàn thành') && !s.includes('chưa')) || ['xong', 'đã xong'].includes(s) }

const BT_CAN = ['TRỄ LỊCH', 'ĐẾN HẠN HÔM NAY', 'SẮP ĐẾN HẠN']
const thuTuBT = (c: string | null) => BT_CAN.indexOf(c ?? '')

export function tomTatTrangChu(nv: string | null, viec: ViecTC[], lich: LichTC[], hangNgay: HangNgayTC[]) {
  const vt = nv ? viec.filter((v) => cuaToi(v, nv) && v.canh_bao !== 'HOÀN THÀNH') : []
  const bt = (nv ? lich.filter((l) => l.id_nguoi_phu_trach === nv && BT_CAN.includes(l.canh_bao ?? '')) : [])
    .sort((a, b) => thuTuBT(a.canh_bao) - thuTuBT(b.canh_bao) || (a.so_ngay_con_lai ?? 0) - (b.so_ngay_con_lai ?? 0))
  const hn = nv ? hangNgay.filter((h) => cuaToi(h, nv)) : []
  const hnChua = hn.filter((h) => !daXongHN(h.trang_thai)).length
  const btDau = bt[0]
  const moTaBT = (l: LichTC) => {
    const n = l.so_ngay_con_lai ?? 0
    const han = n < 0 ? `trễ ${-n} ngày` : n === 0 ? 'đến hạn hôm nay' : `còn ${n} ngày`
    return `${l.id} ${l.ten_hang_muc ?? ''} · ${han}`.replace(/\s+/g, ' ').trim()
  }
  return {
    canLam: vt.length,
    quaHan: vt.filter((v) => v.canh_bao === 'QUÁ HẠN').length,
    baoTriDenHan: bt.filter((l) => l.canh_bao !== 'SẮP ĐẾN HẠN').length,
    baoTri: { tong: bt.length, dauTien: btDau ? moTaBT(btDau) : null, idDau: btDau?.id ?? null },
    hangNgay: { tong: hn.length, chua: hnChua },
  }
}
