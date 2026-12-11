/** Mã đã đổi (bảng doi_ma, xem migration 2026-12-tach-ma): bản sao lưu cũ còn mã cũ thì đổi sang mã mới trước khi ghi,
 *  để không sinh lại dòng mang mã cũ. Cột nào trỏ tới bảng nào thì đổi theo bảng đó. */
const COT_TRO: Record<string, Record<string, string>> = {
  khach_thue: { id_tang: 'tang' }, khu_vuc: { id_tang: 'tang' }, tien_dien: { id_tang: 'tang' }, thue_mat_bang: { id_tang: 'tang' },
  khach_hang_tiem_nang: { id_khu_vuc_quan_tam: 'tang' },
}
export type DoiMa = Map<string, Map<string, string>>
export function doiMaCu(t: string, rows: any[], m: DoiMa): any[] {
  const cot = Object.entries(COT_TRO[t] ?? {}).concat(m.has(t) ? [['id', t]] : [])
  if (!cot.length) return rows
  return rows.map((r) => {
    let o = r
    for (const [c, bang] of cot) { const moi = m.get(bang)?.get(r[c]); if (moi) o = { ...o, [c]: moi } }
    return o
  })
}
