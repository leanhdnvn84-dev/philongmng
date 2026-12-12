/* Đánh giá kỹ thuật: so sánh các nhân viên được chọn trong một kỳ, xếp hạng từ cao xuống thấp.
 * 60 điểm tự động từ ba nguồn: công việc, công việc hằng ngày, bảo trì + 40 điểm quản lý chấm tay.
 * Mỗi đầu việc có trọng số (công việc theo mức độ, bảo trì 1, hằng ngày 0,1) dùng chung cho khối lượng, đúng hạn, hoàn thành. Không có 'server-only' để test chạy được. */

/** đánh giá nhân viên là dữ liệu nhạy cảm: chỉ Super Admin và vai trò Quản lý được xem, chấm */
export const laQuanLy = (a: { superAdmin: boolean; roleName: string }) => a.superAdmin || a.roleName.normalize('NFC').trim().toLowerCase() === 'quản lý'

export const DG_KHOA_CHON = 'danh_gia_nhan_vien'
export const dgKhoaKy = (ky: string) => `danh_gia:${ky}`

/** tiêu chí chấm tay: 1–5 điểm, quy đổi ×2 thành 10 điểm mỗi tiêu chí */
export const TIEU_CHI_TAY = [
  { key: 'chuyen_mon', label: 'Chuyên môn kỹ thuật' },
  { key: 'xu_ly', label: 'Xử lý sự cố, chủ động' },
  { key: 'an_toan', label: 'An toàn lao động, PCCC' },
  { key: 'thai_do', label: 'Thái độ, phối hợp, báo cáo' },
] as const
export type KeyTay = (typeof TIEU_CHI_TAY)[number]['key']
export type ChamTay = Partial<Record<KeyTay, number>> & { nhan_xet?: string; nguoi_cham?: string; luc?: string }

/** tối thiểu số đầu việc trong kỳ để được xếp hạng */
export const DU_LIEU_TOI_THIEU = 5
const HE_SO_MUC_DO: Record<string, number> = { 'Gấp': 2, 'Quan trọng': 1.5 }
const HE_SO = { lamCung: 0.5, baoTri: 1, hangNgay: 0.1 }

const pad = (n: number) => String(n).padStart(2, '0')
const cuoiThang = (y: number, m: number) => `${y}-${pad(m)}-${pad(new Date(Date.UTC(y, m, 0)).getUTCDate())}`

/** kỳ: "2026-12" (tháng), "2026-Q4" (quý), "2026" (năm) → khoảng ngày; sai định dạng trả null */
export function kyRange(ky: string): { from: string; to: string; ten: string } | null {
  let m = /^(\d{4})-(0[1-9]|1[0-2])$/.exec(ky)
  if (m) return { from: `${m[1]}-${m[2]}-01`, to: cuoiThang(+m[1], +m[2]), ten: `Tháng ${+m[2]}/${m[1]}` }
  m = /^(\d{4})-Q([1-4])$/.exec(ky)
  if (m) { const q = +m[2], y = +m[1]; return { from: `${y}-${pad(q * 3 - 2)}-01`, to: cuoiThang(y, q * 3), ten: `Quý ${q}/${y}` } }
  m = /^(\d{4})$/.exec(ky)
  if (m) return { from: `${m[1]}-01-01`, to: `${m[1]}-12-31`, ten: `Năm ${m[1]}` }
  return null
}

export interface ViecIn { id: string; id_nguoi_thuc_hien: string | null; nguoi_lam_cung: string | null; muc_do: string | null; deadline: string | null; ngay_hoan_thanh: string | null; xong: boolean }
export interface HangNgayIn { id_nguoi_thuc_hien: string | null; ngay: string; ngay_hoan_thanh: string | null; xong: boolean }
/** nhật ký bảo trì trong kỳ, kèm hạn của lần đó (= lần trước cùng kế hoạch + chu kỳ; null nếu là lần đầu) */
export interface BaoTriIn { id_nguoi_thuc_hien: string | null; ngay_thuc_hien: string; han: string | null }
export interface DanhGiaIn {
  ids: string[]; viec: ViecIn[]; hangNgay: HangNgayIn[]; baoTri: BaoTriIn[]
  /** số kế hoạch bảo trì đang trễ theo người phụ trách (chỉ khi kỳ có hôm nay) */
  keHoachTre: Record<string, number>
  cham: Record<string, ChamTay>
  /** ngày chốt: min(cuối kỳ, hôm nay) */
  chot: string
}
export interface DongDanhGia {
  id: string
  so: { viecChinh: number; diemCong: number; lamCung: number; baoTri: number; baoTriDungHan: number; hangNgay: number; hangNgayXong: number
    coHan: number; dungHan: number; canLam: number; daLam: number; denHan: number; daXong: number; quaHan: number; keHoachTre: number; dauViec: number }
  khoiLuong: number; dungHan: number | null; hoanThanh: number | null; tonDong: number
  tuDong: number; tay: number | null; tong: number; tamTinh: boolean; duDuLieu: boolean
  xepLoai: string; hang: number | null; cham: ChamTay | null
}

const lam = (n: number) => Math.round(n * 10) / 10
const coTrong = (ds: string | null, id: string) => String(ds ?? '').split(/[,;\s]+/).includes(id)
export const xepLoai = (d: number) => (d >= 85 ? 'A' : d >= 70 ? 'B' : d >= 55 ? 'C' : 'D')
export const TEN_LOAI: Record<string, string> = { A: 'Xuất sắc', B: 'Tốt', C: 'Đạt', D: 'Cần cải thiện' }

/** điểm tay /40 (null nếu chưa chấm đủ 4 tiêu chí) */
export function diemTay(c: ChamTay | null | undefined): number | null {
  if (!c) return null
  const v = TIEU_CHI_TAY.map((t) => Number(c[t.key]))
  if (v.some((x) => !(x >= 1 && x <= 5))) return null
  return v.reduce((a, b) => a + b * 2, 0)
}

export function tinhDanhGia(inp: DanhGiaIn): DongDanhGia[] {
  const tho = inp.ids.map((id) => {
    const chinh = inp.viec.filter((v) => v.id_nguoi_thuc_hien === id)
    const lamCung = inp.viec.filter((v) => v.id_nguoi_thuc_hien !== id && coTrong(v.nguoi_lam_cung, id)).length
    const hn = inp.hangNgay.filter((h) => h.id_nguoi_thuc_hien === id)
    const bt = inp.baoTri.filter((b) => b.id_nguoi_thuc_hien === id)
    const btDung = bt.filter((b) => !b.han || b.ngay_thuc_hien <= b.han).length
    const w = (v: ViecIn) => HE_SO_MUC_DO[v.muc_do ?? ''] ?? 1
    const diemCong = chinh.reduce((a, v) => a + w(v), 0) + lamCung * HE_SO.lamCung + bt.length * HE_SO.baoTri + hn.length * HE_SO.hangNgay
    const keHoachTre = inp.keHoachTre[id] ?? 0
    // đúng hạn (có trọng số): công việc có hạn đã xong hoặc đã quá hạn tới ngày chốt; mỗi lần bảo trì; việc hằng ngày đã tới ngày
    const coHanViec = chinh.filter((v) => v.deadline && (v.xong || v.deadline < inp.chot))
    const dungViec = coHanViec.filter((v) => v.xong && v.ngay_hoan_thanh && v.ngay_hoan_thanh <= v.deadline!)
    const hnToi = hn.filter((h) => h.xong || h.ngay < inp.chot)
    const hnDung = hnToi.filter((h) => h.xong && (h.ngay_hoan_thanh ?? h.ngay) <= h.ngay)
    const coHan = coHanViec.reduce((a, v) => a + w(v), 0) + bt.length * HE_SO.baoTri + hnToi.length * HE_SO.hangNgay
    const dungHan = dungViec.reduce((a, v) => a + w(v), 0) + btDung * HE_SO.baoTri + hnDung.length * HE_SO.hangNgay
    // hoàn thành (có trọng số): việc đến hạn đã xong; mỗi lần bảo trì là đã xong, mỗi kế hoạch đang trễ là một lần chưa làm
    const denHan = chinh.filter((v) => !v.deadline || v.deadline <= inp.chot || v.xong)
    const daXongViec = denHan.filter((v) => v.xong)
    const hnXong = hn.filter((h) => h.xong).length
    const canLam = denHan.reduce((a, v) => a + w(v), 0) + (bt.length + keHoachTre) * HE_SO.baoTri + hnToi.length * HE_SO.hangNgay
    const daLam = daXongViec.reduce((a, v) => a + w(v), 0) + bt.length * HE_SO.baoTri + hnToi.filter((h) => h.xong).length * HE_SO.hangNgay
    const quaHan = chinh.filter((v) => !v.xong && v.deadline && v.deadline < inp.chot).length
    return { id, chinh: chinh.length, lamCung, hn: hn.length, hnXong, bt: bt.length, btDung, diemCong, coHan, dungHan, canLam, daLam,
      denHan: denHan.length, daXong: daXongViec.length, quaHan, keHoachTre }
  })
  const maxCong = Math.max(0, ...tho.map((t) => t.diemCong))
  const rows: DongDanhGia[] = tho.map((t) => {
    const khoiLuong = maxCong ? (20 * t.diemCong) / maxCong : 0
    const dungHan = t.coHan ? (20 * t.dungHan) / t.coHan : null
    const hoanThanh = t.canLam ? (10 * t.daLam) / t.canLam : null
    const tonDong = Math.max(0, 10 - 2 * t.quaHan - t.keHoachTre)
    // tiêu chí không có dữ liệu thì không tính, phần còn lại quy về thang 60
    const parts: [number | null, number][] = [[khoiLuong, 20], [dungHan, 20], [hoanThanh, 10], [tonDong, 10]]
    const co = parts.filter(([v]) => v !== null) as [number, number][]
    const tuDong = (60 * co.reduce((a, [v]) => a + v, 0)) / co.reduce((a, [, w]) => a + w, 0)
    const cham = inp.cham[t.id] ?? null
    const tay = diemTay(cham)
    const tong = tay === null ? (tuDong * 100) / 60 : tuDong + tay
    const dauViec = t.chinh + t.lamCung + t.bt + t.hn
    return {
      id: t.id,
      so: { viecChinh: t.chinh, diemCong: lam(t.diemCong), lamCung: t.lamCung, baoTri: t.bt, baoTriDungHan: t.btDung, hangNgay: t.hn, hangNgayXong: t.hnXong,
        coHan: lam(t.coHan), dungHan: lam(t.dungHan), canLam: lam(t.canLam), daLam: lam(t.daLam), denHan: t.denHan, daXong: t.daXong, quaHan: t.quaHan, keHoachTre: t.keHoachTre, dauViec },
      khoiLuong: lam(khoiLuong), dungHan: dungHan === null ? null : lam(dungHan), hoanThanh: hoanThanh === null ? null : lam(hoanThanh), tonDong: lam(tonDong),
      tuDong: lam(tuDong), tay, tong: lam(tong), tamTinh: tay === null, duDuLieu: dauViec >= DU_LIEU_TOI_THIEU,
      xepLoai: xepLoai(lam(tong)), hang: null, cham,
    }
  })
  rows.sort((a, b) => Number(b.duDuLieu) - Number(a.duDuLieu) || b.tong - a.tong || a.id.localeCompare(b.id))
  let h = 0
  for (const r of rows) if (r.duDuLieu) r.hang = ++h
  return rows
}

/** hạn của từng lần bảo trì = lần trước cùng kế hoạch (vị trí + hạng mục) + chu kỳ */
export function hanBaoTri(logs: { id_khu_vuc: string; id_hang_muc: string; ngay_thuc_hien: string; id: string }[], chuKy: (kv: string, hm: string) => number | null) {
  const han = new Map<string, string | null>()
  const theoCap = new Map<string, typeof logs>()
  for (const l of logs) { const k = `${l.id_khu_vuc}|${l.id_hang_muc}`; theoCap.set(k, [...(theoCap.get(k) ?? []), l]) }
  for (const ds of theoCap.values()) {
    ds.sort((a, b) => a.ngay_thuc_hien.localeCompare(b.ngay_thuc_hien) || a.id.localeCompare(b.id))
    ds.forEach((l, i) => {
      const ck = chuKy(l.id_khu_vuc, l.id_hang_muc)
      if (!i || !ck) { han.set(l.id, null); return }
      const d = new Date(`${ds[i - 1].ngay_thuc_hien}T00:00:00Z`); d.setUTCDate(d.getUTCDate() + ck)
      han.set(l.id, d.toISOString().slice(0, 10))
    })
  }
  return han
}
