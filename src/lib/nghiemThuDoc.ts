// "Biên bản nghiệm thu": cùng khuôn, logo và khối chữ ký với phiếu đề xuất; ảnh trước/sau ở phụ lục.
import { COMPANY, CSS, PDF_CSS, PRINT_CSS, dmy, esc } from '@/lib/proposalDoc'

export interface DongKL { ten: string; dvt: string; so_luong: string; ghi_chu: string }
export interface AnhBB { src: string; nhom: 'truoc' | 'sau' }
export interface BienBan {
  ma: string; ma_ho_so: string; tieu_de: string; ngay: string; dia_diem: string; ben_thuc_hien: string; ben_kiem_tra: string
  noi_dung: string; khoi_luong: DongKL[]; danh_gia: string; ket_luan: string; anh: AnhBB[]
}

const nl = (v: unknown) => esc(v).replace(/\n/g, '<br>')
const EXTRA = `.bb p{margin:3px 0;font-size:10pt}.anh{page-break-before:always}.anh td{border:0;padding:4px;width:50%;text-align:center;font-size:9pt;vertical-align:top}.anh img{max-width:100%;max-height:300px;border:.75pt solid #999}`

export function tenFile(b: BienBan) {
  const s = ['BBNT', b.ma_ho_so, b.tieu_de].map((x) => String(x || '').replace(/[\\/:*?"<>|\r\n\t]+/g, ' ').replace(/\s+/g, ' ').trim()).filter(Boolean).join(' - ')
  return s.length > 150 ? s.slice(0, 150).trim() : s
}

/** HTML đầy đủ của biên bản. Bản Word không nhúng được ảnh: phụ lục ảnh chỉ có ở bản in và PDF (bản PDF đẩy phụ lục sang trang 2). */
export function bienBanHtml(b: BienBan, origin = '', mode: 'print' | 'word' | 'pdf' = 'print') {
  const logo = origin ? `<img src="${origin}/brand/philong-logo.png" alt="Phi Long Technology" width="200" height="62" style="width:200px;height:62px;margin-bottom:2px">` : '<b style="color:#d71920;font-size:15pt">PHI LONG TECHNOLOGY</b>'
  const kl = b.khoi_luong.filter((k) => k.ten.trim())
  const bang = kl.length
    ? `<table class="grid" width="100%"><tr class="head"><th style="width:6%">TT</th><th>Hạng mục / Vật tư</th><th style="width:10%">ĐVT</th><th style="width:12%">Khối lượng</th><th style="width:28%">Ghi chú</th></tr>${kl.map((k, i) => `<tr><td class="ctr">${i + 1}</td><td>${esc(k.ten)}</td><td class="ctr">${esc(k.dvt)}</td><td class="ctr">${esc(k.so_luong)}</td><td>${esc(k.ghi_chu)}</td></tr>`).join('')}</table>`
    : '<p>(Không có)</p>'
  const nhom = (n: 'truoc' | 'sau', ten: string) => {
    const a = b.anh.filter((x) => x.nhom === n); if (!a.length) return ''
    const rows: string[] = []
    for (let i = 0; i < a.length; i += 2) rows.push(`<tr>${[a[i], a[i + 1]].map((x, k) => (x ? `<td><img src="${x.src}" alt=""><br>${ten} ${i + k + 1}</td>` : '<td></td>')).join('')}</tr>`)
    return `<div class="sec">${ten.toUpperCase()}</div><table width="100%">${rows.join('')}</table>`
  }
  const phuLuc = b.anh.length
    ? (mode === 'word' ? `<p class="note"><i>Phụ lục ảnh (${b.anh.length} ảnh) có trong bản in và bản PDF.</i></p>` : `<div class="anh"><div class="sec">PHỤ LỤC: HÌNH ẢNH NGHIỆM THU</div>${nhom('truoc', 'Ảnh trước khi thực hiện')}${nhom('sau', 'Ảnh sau khi thực hiện')}</div>`)
    : ''
  return `<!doctype html><html lang="vi" xmlns:o="urn:schemas-microsoft-com:office:office" xmlns:w="urn:schemas-microsoft-com:office:word"><head><meta charset="utf-8"><title>${esc(tenFile(b))}</title><!--[if gte mso 9]><xml><w:WordDocument><w:View>Print</w:View><w:Zoom>100</w:Zoom></w:WordDocument></xml><![endif]--><style>${CSS}${EXTRA}${mode === 'pdf' ? PDF_CSS : mode === 'print' ? PRINT_CSS : ''}</style></head><body><div class="WordSection1 bb"><div${mode === 'pdf' && b.anh.length ? ' style="min-height:1095px"' : ''}>
  <table class="hd" width="100%"><tr><td style="vertical-align:bottom"><h1>BIÊN BẢN NGHIỆM THU</h1><div class="code">Số: ${esc(b.ma)}${b.ma_ho_so ? ` · Hồ sơ: ${esc(b.ma_ho_so)}` : ''}</div></td>
    <td width="200" style="width:200px"><table width="100%"><tr><td align="left" style="text-align:left;border:0;padding:0">${logo}</td></tr></table><table class="contact" width="100%"><tr><td width="26%" style="width:26%"><b>Địa chỉ</b></td><td>: ${esc(COMPANY.address)}</td></tr><tr><td><b>Điện thoại</b></td><td>: ${esc(COMPANY.phone)}</td></tr><tr><td><b>Email</b></td><td>: ${esc(COMPANY.email)}</td></tr><tr><td><b>Website</b></td><td>: ${esc(COMPANY.web)}</td></tr></table></td></tr></table>
  <hr>
  <table class="grid" width="100%"><tr><td class="lab">Hạng mục</td><td colspan="3"><b>${esc(b.tieu_de)}</b></td></tr>
    <tr><td class="lab">Ngày nghiệm thu</td><td>${esc(dmy(b.ngay))}</td><td class="lab">Địa điểm</td><td>${esc(b.dia_diem)}</td></tr>
    <tr><td class="lab">Bên thực hiện</td><td>${esc(b.ben_thuc_hien)}</td><td class="lab">Bên kiểm tra</td><td>${esc(b.ben_kiem_tra)}</td></tr></table>
  <div class="sec">1. NỘI DUNG CÔNG VIỆC ĐÃ THỰC HIỆN</div><p>${nl(b.noi_dung)}</p>
  <div class="sec">2. KHỐI LƯỢNG, VẬT TƯ SỬ DỤNG</div>${bang}
  <div class="sec">3. ĐÁNH GIÁ CHẤT LƯỢNG</div><p>${nl(b.danh_gia)}</p>
  <div class="sec">4. KẾT LUẬN</div><p><b>${nl(b.ket_luan)}</b></p>
  <p class="note">Biên bản được lập thành 02 bản, mỗi bên giữ 01 bản có giá trị như nhau.</p>
  <table class="sign" width="100%"><tr><td width="33%">BÊN THỰC HIỆN<br><br><br><br><br>${esc(b.ben_thuc_hien)}</td><td width="34%">BÊN KIỂM TRA<br><br><br><br><br>${esc(b.ben_kiem_tra)}</td><td width="33%">PHÊ DUYỆT</td></tr></table></div>
  ${phuLuc}
  </div></body></html>`
}
