import { TEN_LOAI, TIEU_CHI_TAY, DU_LIEU_TOI_THIEU, type DongDanhGia } from '@/lib/danhGia'

/** Bản in "Bảng phân tích đánh giá kỹ thuật": A4 ngang, xếp hạng + phân tích từng người. Hàm thuần, trả về HTML đầy đủ. */
export type ViecIn = { id: string; noi_dung: string | null; muc_do: string | null; deadline: string | null; ngay_hoan_thanh: string | null; canh_bao: string | null }
export type ChiTietIn = { viec: ViecIn[]; lamCung: ViecIn[]; baoTri: { ngay: string; hang_muc: string; vi_tri: string; han: string | null }[]; hangNgay: { trang_thai: string | null }[] }
export type DuLieuIn = { ten: string; from: string; to: string; chot: string; rows: DongDanhGia[]; nhanVien: { id: string; ho_ten: string; chuc_vu: string | null }[]; chiTiet?: Record<string, ChiTietIn> }

const esc = (v: unknown) => String(v ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]!)
const dmy = (iso: string | null | undefined) => (iso ? `${iso.slice(8, 10)}/${iso.slice(5, 7)}/${iso.slice(0, 4)}` : '—')
const so = (v: number | null) => (v === null ? '—' : new Intl.NumberFormat('vi-VN', { maximumFractionDigits: 1 }).format(v))
const ti = (a: number, b: number) => (b ? `${a}/${b}` : '—')

/** nhận xét tự động: điểm mạnh và điểm cần cải thiện theo 4 tiêu chí */
export function nhanXetTuDong(r: DongDanhGia): { manh: string[]; yeu: string[] } {
  const manh: string[] = [], yeu: string[] = []
  const s = r.so
  if (r.khoiLuong >= 15) manh.push('Khối lượng công việc lớn trong nhóm')
  else if (r.khoiLuong < 5) yeu.push('Khối lượng công việc thấp so với nhóm')
  if (r.dungHan !== null) {
    if (r.dungHan >= 16) manh.push('Làm đúng hạn tốt')
    else if (r.dungHan < 12) yeu.push(`Hay trễ hạn (đúng hạn ${so(s.dungHan)}/${so(s.coHan)} điểm công${s.baoTri ? `, bảo trì không trễ ${s.baoTriDungHan}/${s.baoTri} lần` : ''})`)
  }
  if (r.hoanThanh !== null && r.hoanThanh < 8) yeu.push(`Còn việc đến hạn chưa xong (${s.daXong}/${s.denHan} công việc)`)
  if (s.quaHan) yeu.push(`${s.quaHan} công việc đang quá hạn`)
  if (s.keHoachTre) yeu.push(`${s.keHoachTre} kế hoạch bảo trì đang trễ`)
  if (!s.quaHan && !s.keHoachTre && r.duDuLieu) manh.push('Không tồn đọng việc quá hạn')
  return { manh, yeu }
}

const CSS = `@page{size:A4 landscape;margin:10mm}
*{box-sizing:border-box}body{font-family:Arial,Helvetica,sans-serif;font-size:11px;color:#111;margin:0}
h1{font-size:17px;margin:0;text-align:center;letter-spacing:.5px}h2{font-size:13px;margin:14px 0 6px;border-bottom:2px solid #1e3a6e;padding-bottom:3px;color:#1e3a6e}
h3{font-size:12px;margin:0 0 4px}.sub{text-align:center;margin:3px 0 10px;color:#333}
table{border-collapse:collapse;width:100%}th,td{border:1px solid #888;padding:3px 5px;vertical-align:top}th{background:#e8edf6;font-size:10.5px}
.r{text-align:right}.c{text-align:center}.b{font-weight:bold}.mute{color:#666}.red{color:#b91c1c}
.lA{background:#d1fae5}.lB{background:#e0f2fe}.lC{background:#fef3c7}.lD{background:#fee2e2}
.note{font-size:10px;color:#444;margin:4px 0}.nv{page-break-inside:avoid;border:1px solid #aaa;border-radius:4px;padding:8px;margin-bottom:8px}
.g{display:grid;grid-template-columns:1fr 1fr;gap:8px}.pb{page-break-before:always}
ul{margin:2px 0 0 16px;padding:0}.ky{display:flex;justify-content:space-around;margin-top:24px;text-align:center}.ky div{width:30%}.ky i{display:block;height:60px}`

export function htmlInDanhGia(d: DuLieuIn, inLuc: string): string {
  const nv = (id: string) => d.nhanVien.find((n) => n.id === id)
  const xep = d.rows.filter((r) => r.duDuLieu)
  const thieu = d.rows.filter((r) => !r.duDuLieu)
  const demLoai = (l: string) => xep.filter((r) => r.xepLoai === l).length
  const dongBang = (r: DongDanhGia) => {
    const s = r.so
    return `<tr>
<td class="c b">${r.hang ?? '—'}</td><td><b>${esc(nv(r.id)?.ho_ten ?? r.id)}</b><br><span class="mute">${esc(r.id)}</span></td>
<td class="r">${ti(s.daXong, s.viecChinh)}</td><td class="r">${s.lamCung || '—'}</td><td class="r">${ti(s.hangNgayXong, s.hangNgay)}</td><td class="r">${ti(s.baoTriDungHan, s.baoTri)}</td>
<td class="r${s.quaHan ? ' red b' : ''}">${s.quaHan || '—'}</td>
<td class="r">${so(r.khoiLuong)}</td><td class="r">${so(r.dungHan)}</td><td class="r">${so(r.hoanThanh)}</td><td class="r">${so(r.tonDong)}</td>
<td class="r">${so(r.tuDong)}</td><td class="r">${so(r.tay)}</td><td class="r b">${r.duDuLieu ? so(r.tong) + (r.tamTinh ? '*' : '') : '—'}</td>
<td class="c b ${r.duDuLieu ? 'l' + r.xepLoai : ''}">${r.duDuLieu ? `${r.xepLoai} – ${TEN_LOAI[r.xepLoai]}` : 'Chưa đủ dữ liệu'}</td></tr>`
  }
  const phanTich = (r: DongDanhGia) => {
    const s = r.so, ct = d.chiTiet?.[r.id], n = nv(r.id)
    const { manh, yeu } = nhanXetTuDong(r)
    const quaHan = (ct?.viec ?? []).filter((v) => v.canh_bao === 'QUÁ HẠN')
    const btTre = (ct?.baoTri ?? []).filter((b) => b.han && b.ngay > b.han)
    const cham = r.cham
    return `<div class="nv">
<h3>${r.hang ? `#${r.hang} · ` : ''}${esc(n?.ho_ten ?? r.id)} <span class="mute">(${esc(r.id)}${n?.chuc_vu ? ' · ' + esc(n.chuc_vu) : ''})</span> — ${r.duDuLieu ? `<span class="l${r.xepLoai}"> ${so(r.tong)}${r.tamTinh ? '* tạm tính' : ''} điểm · ${r.xepLoai} – ${TEN_LOAI[r.xepLoai]} </span>` : `chưa đủ dữ liệu (dưới ${DU_LIEU_TOI_THIEU} đầu việc)`}</h3>
<div class="g"><div>
<table><tr><th>Tiêu chí</th><th class="r">Điểm</th><th>Căn cứ</th></tr>
<tr><td>Khối lượng</td><td class="r">${so(r.khoiLuong)}/20</td><td>${so(s.diemCong)} điểm công: ${s.viecChinh} việc chính, ${s.lamCung} làm cùng, ${s.baoTri} lần bảo trì, ${s.hangNgay} việc hằng ngày</td></tr>
<tr><td>Đúng hạn</td><td class="r">${so(r.dungHan)}/20</td><td>${s.coHan ? `${so(s.dungHan)}/${so(s.coHan)} điểm công đúng hạn` : 'Không có việc có hạn'}</td></tr>
<tr><td>Hoàn thành</td><td class="r">${so(r.hoanThanh)}/10</td><td>${s.canLam ? `${so(s.daLam)}/${so(s.canLam)} điểm công đã làm` : 'Không có việc đến hạn'}</td></tr>
<tr><td>Tồn đọng</td><td class="r">${so(r.tonDong)}/10</td><td>${s.quaHan} việc quá hạn, ${s.keHoachTre} kế hoạch bảo trì trễ</td></tr>
${TIEU_CHI_TAY.map((t) => `<tr><td>${esc(t.label)}</td><td class="r">${cham?.[t.key] ? `${cham[t.key]}/5` : '—'}</td><td class="mute">Quản lý chấm</td></tr>`).join('')}
</table>
${cham?.nhan_xet ? `<p class="note"><b>Nhận xét của quản lý:</b> ${esc(cham.nhan_xet)}${cham.nguoi_cham ? ` <span class="mute">(${esc(cham.nguoi_cham)}${cham.luc ? ', ' + dmy(cham.luc.slice(0, 10)) : ''})</span>` : ''}</p>` : ''}
</div><div>
<b>Điểm mạnh</b>${manh.length ? `<ul>${manh.map((x) => `<li>${esc(x)}</li>`).join('')}</ul>` : '<p class="mute">—</p>'}
<b>Cần cải thiện</b>${yeu.length ? `<ul>${yeu.map((x) => `<li>${esc(x)}</li>`).join('')}</ul>` : '<p class="mute">—</p>'}
${quaHan.length ? `<b class="red">Công việc đang quá hạn (${quaHan.length})</b><ul>${quaHan.map((v) => `<li>${esc(v.id)} · ${esc(v.noi_dung ?? '')} <span class="mute">(hạn ${dmy(v.deadline)})</span></li>`).join('')}</ul>` : ''}
${btTre.length ? `<b class="red">Bảo trì trễ chu kỳ (${btTre.length})</b><ul>${btTre.map((b) => `<li>${dmy(b.ngay)} · ${esc(b.hang_muc)} · ${esc(b.vi_tri)} <span class="mute">(hạn ${dmy(b.han)})</span></li>`).join('')}</ul>` : ''}
</div></div></div>`
  }
  return `<!doctype html><html lang="vi"><head><meta charset="utf-8"><title>Bảng phân tích đánh giá kỹ thuật – ${esc(d.ten)}</title><style>${CSS}</style></head><body>
<h1>BẢNG PHÂN TÍCH ĐÁNH GIÁ KỸ THUẬT</h1>
<p class="sub">${esc(d.ten)} · từ ${dmy(d.from)} đến ${dmy(d.to)} · số liệu chốt ngày ${dmy(d.chot)} · in lúc ${esc(inLuc)}</p>
<h2>1. Tổng hợp</h2>
<p>${d.rows.length} nhân viên được đánh giá, ${xep.length} người đủ dữ liệu để xếp hạng. Xếp loại: A – Xuất sắc ${demLoai('A')} · B – Tốt ${demLoai('B')} · C – Đạt ${demLoai('C')} · D – Cần cải thiện ${demLoai('D')}${thieu.length ? ` · chưa đủ dữ liệu ${thieu.length}` : ''}.</p>
<p class="note">Thang điểm 100 = 60 điểm tự động từ công việc, việc hằng ngày và bảo trì (Khối lượng 20 · Đúng hạn 20 · Hoàn thành 10 · Tồn đọng 10) + 40 điểm quản lý chấm (4 tiêu chí × 5 mức × 2). Xếp loại: A từ 85 · B 70–84 · C 55–69 · D dưới 55. Dấu * là điểm tạm tính khi chưa chấm tay (quy đổi phần tự động ra thang 100). Người có dưới ${DU_LIEU_TOI_THIEU} đầu việc trong kỳ không xếp hạng.</p>
<h2>2. Bảng xếp hạng</h2>
<table><thead><tr><th>Hạng</th><th>Nhân viên</th><th>Công việc<br>xong/tổng</th><th>Làm cùng</th><th>Hằng ngày<br>xong/tổng</th><th>Bảo trì<br>đúng hạn/tổng</th><th>Quá hạn</th>
<th>Khối lượng<br>/20</th><th>Đúng hạn<br>/20</th><th>Hoàn thành<br>/10</th><th>Tồn đọng<br>/10</th><th>Tự động<br>/60</th><th>Chấm tay<br>/40</th><th>Tổng<br>/100</th><th>Xếp loại</th></tr></thead>
<tbody>${[...xep, ...thieu].map(dongBang).join('')}</tbody></table>
<h2 class="pb">3. Phân tích từng nhân viên</h2>
${[...xep, ...thieu].map(phanTich).join('')}
<div class="ky"><div><b>Người lập</b><i></i>(Ký, ghi rõ họ tên)</div><div><b>Trưởng bộ phận kỹ thuật</b><i></i>(Ký, ghi rõ họ tên)</div><div><b>Ban quản lý</b><i></i>(Ký, ghi rõ họ tên)</div></div>
<script>window.onload=function(){setTimeout(function(){window.print()},300)}<\/script>
</body></html>`
}
