// Văn bản mẫu: 7 mẫu lấy từ Biểu mẫu của PHI LONG HR (hcns.philong.cloud), soạn và in ngay trong PHILONG.
// Thể thức đầu trang theo Nghị định 30/2020/NĐ-CP: tên đơn vị + số bên trái, Quốc hiệu + địa danh, ngày bên phải.

export type TruongVB = { key: string; label: string; type?: 'text' | 'textarea' | 'date' | 'number' | 'select'; options?: string[]; full?: boolean; batBuoc?: boolean; goiY?: string }
export type MucVB = { title: string; fields: TruongVB[] }
export type MauVB = {
  id: string; ten: string; nhom: string; moTa: string; canCu: string
  tieuDe: string; so: string; kinhGui?: string; moDau?: string
  muc: MucVB[]; ky: [string, string][]; ghiChu?: string
}

export const CONG_TY = {
  ten: 'Công ty TNHH Công nghệ Tin học Phi Long',
  dauTrang: ['CÔNG TY TNHH CÔNG NGHỆ', 'TIN HỌC PHI LONG'],
  diaChi: '152-158 Hàm Nghi, Phường Thanh Khê, TP. Đà Nẵng, Việt Nam',
  mst: '0400127402', dienThoai: '(0236) 3 888 000', email: 'philong@philong.com.vn',
  daiDien: 'Nguyễn Khoa Long', chucVu: 'Giám đốc', noiBanHanh: 'Đà Nẵng',
}

const KY = '(Ký, ghi rõ họ tên)'
const TIEN: TruongVB[] = [{ key: 'amount', label: 'Số tiền (đồng)', type: 'number', batBuoc: true }, { key: 'amountText', label: 'Số tiền bằng chữ', full: true, goiY: 'Để trống: tự đọc từ số tiền' }]
const HINH_THUC: TruongVB = { key: 'paymentMethod', label: 'Hình thức', type: 'select', options: ['Chuyển khoản', 'Tiền mặt'] }

export const MAU_VB: MauVB[] = [
  {
    id: 'FM_BAN_GIAO', ten: 'Biên bản bàn giao', nhom: 'Hành chính', tieuDe: 'Biên bản bàn giao', so: 'Số: ……/BB-PL',
    moTa: 'Bàn giao công việc, hồ sơ và tài sản khi thay đổi vị trí hoặc nghỉ việc.',
    canCu: 'Quy chế quản lý tài sản, hồ sơ và bàn giao của doanh nghiệp.',
    moDau: 'Hôm nay, tại ……………………, chúng tôi gồm:',
    muc: [
      { title: '1. Thông tin bàn giao', fields: [{ key: 'handoverFrom', label: 'Bên giao', batBuoc: true }, { key: 'handoverTo', label: 'Bên nhận', batBuoc: true }, { key: 'department', label: 'Phòng ban', batBuoc: true }, { key: 'handoverDate', label: 'Ngày bàn giao', type: 'date', batBuoc: true }] },
      { title: '2. Nội dung bàn giao', fields: [{ key: 'workContent', label: 'Công việc', type: 'textarea', full: true, batBuoc: true }, { key: 'documents', label: 'Hồ sơ / tài liệu', type: 'textarea', full: true }, { key: 'assets', label: 'Tài sản / công cụ', type: 'textarea', full: true }] },
      { title: '3. Ghi chú', fields: [{ key: 'remarks', label: 'Ghi chú khác', type: 'textarea', full: true }] },
    ],
    ky: [['BÊN GIAO', KY], ['BÊN NHẬN', KY]], ghiChu: 'Biên bản được lập thành 02 bản có giá trị như nhau, mỗi bên giữ 01 bản.',
  },
  {
    id: 'FM_DE_XUAT', ten: 'Đề xuất', nhom: 'Đề xuất', tieuDe: 'Phiếu đề xuất', so: 'Số: ……/ĐX-PL', kinhGui: 'Ban Giám đốc Công ty',
    moTa: 'Xin chủ trương, phê duyệt phương án hoặc xử lý công việc nội bộ.',
    canCu: 'Quy chế quản trị và phân quyền của doanh nghiệp.',
    muc: [
      { title: '1. Người đề xuất', fields: [{ key: 'proposer', label: 'Họ và tên', batBuoc: true }, { key: 'department', label: 'Phòng ban' }, { key: 'positionTitle', label: 'Chức vụ' }, { key: 'neededDate', label: 'Ngày cần có', type: 'date' }, { key: 'priority', label: 'Mức độ ưu tiên', type: 'select', options: ['Bình thường', 'Gấp'] }] },
      { title: '2. Nội dung đề xuất', fields: [{ key: 'proposalContent', label: 'Nội dung đề xuất', type: 'textarea', full: true, batBuoc: true }, { key: 'reason', label: 'Lý do / cơ sở', type: 'textarea', full: true, batBuoc: true }] },
    ],
    ky: [['NGƯỜI ĐỀ XUẤT', KY], ['TRƯỞNG BỘ PHẬN', KY], ['GIÁM ĐỐC', KY]], ghiChu: 'Biểu mẫu có giá trị khi có đầy đủ chữ ký xác nhận.',
  },
  {
    id: 'FM_DE_NGHI_TAM_UNG', ten: 'Đề nghị tạm ứng', nhom: 'Thanh toán', tieuDe: 'Giấy đề nghị tạm ứng', so: '', kinhGui: 'Người/đơn vị có trách nhiệm phê duyệt',
    moTa: 'Đề nghị tạm ứng và theo dõi hoàn ứng; không thay thế phiếu thu/chi khi phát sinh.',
    canCu: 'Luật Kế toán số 88/2015/QH13 (sửa đổi bởi Luật số 56/2024/QH15), Điều 16-20.',
    muc: [
      { title: '1. Thông tin chứng từ', fields: [{ key: 'documentNo', label: 'Số chứng từ' }, { key: 'requester', label: 'Người đề nghị', batBuoc: true }, { key: 'department', label: 'Phòng ban' }, { key: 'payee', label: 'Người nhận tạm ứng', full: true }] },
      { title: '2. Khoản tạm ứng', fields: [...TIEN, { ...HINH_THUC, label: 'Hình thức nhận' }, { key: 'account', label: 'Thông tin tài khoản nhận', full: true }, { key: 'purpose', label: 'Mục đích tạm ứng', type: 'textarea', full: true, batBuoc: true }] },
      { title: '3. Hoàn ứng và hồ sơ', fields: [{ key: 'fromDate', label: 'Ngày tạm ứng', type: 'date' }, { key: 'repaymentDate', label: 'Ngày hoàn ứng dự kiến', type: 'date', batBuoc: true }, { key: 'attachedDocs', label: 'Chứng từ / kế hoạch kèm theo', type: 'textarea', full: true }] },
    ],
    ky: [['NGƯỜI ĐỀ NGHỊ', KY], ['KẾ TOÁN', KY], ['GIÁM ĐỐC', KY]],
  },
  {
    id: 'FM_DE_NGHI_THANH_TOAN', ten: 'Đề nghị thanh toán', nhom: 'Thanh toán', tieuDe: 'Giấy đề nghị thanh toán', so: '', kinhGui: 'Người/đơn vị có trách nhiệm thanh toán',
    moTa: 'Đề nghị thanh toán nội bộ; kèm chứng từ gốc và phê duyệt.',
    canCu: 'Luật Kế toán số 88/2015/QH13 (sửa đổi bởi Luật số 56/2024/QH15), Điều 16-20.',
    muc: [
      { title: '1. Thông tin chứng từ', fields: [{ key: 'documentNo', label: 'Số chứng từ' }, { key: 'requester', label: 'Người đề nghị', batBuoc: true }, { key: 'department', label: 'Phòng ban' }, { key: 'payee', label: 'Người/đơn vị nhận tiền', full: true }] },
      { title: '2. Nội dung và số tiền', fields: [{ key: 'expenseContent', label: 'Nội dung chi', type: 'textarea', full: true, batBuoc: true }, { key: 'expensePeriod', label: 'Thời gian phát sinh' }, ...TIEN, { ...HINH_THUC, batBuoc: true }, { key: 'account', label: 'Thông tin tài khoản nhận', full: true }] },
      { title: '3. Chứng từ kèm theo', fields: [{ key: 'evidence', label: 'Hóa đơn / chứng từ kèm theo', type: 'textarea', full: true, batBuoc: true }, { key: 'accountingNote', label: 'Ý kiến kiểm tra kế toán', type: 'textarea', full: true }] },
    ],
    ky: [['NGƯỜI ĐỀ NGHỊ', KY], ['KẾ TOÁN', KY], ['GIÁM ĐỐC', KY]],
  },
  {
    id: 'FM_CAP_PHAT_TAI_SAN', ten: 'Cấp phát tài sản', nhom: 'Tài sản', tieuDe: 'Biên bản cấp phát tài sản', so: 'Số: ……/CPTS-PL',
    moTa: 'Cấp phát, bàn giao và thu hồi tài sản, công cụ làm việc.',
    canCu: 'Quy chế quản lý tài sản của doanh nghiệp.',
    moDau: 'Hôm nay, tại ……………………, chúng tôi gồm:',
    muc: [
      { title: '1. Người nhận', fields: [{ key: 'employee', label: 'Họ và tên', batBuoc: true }, { key: 'department', label: 'Phòng ban', batBuoc: true }] },
      { title: '2. Tài sản cấp phát', fields: [{ key: 'assetName', label: 'Tên tài sản', full: true, batBuoc: true }, { key: 'assetCode', label: 'Mã tài sản' }, { key: 'quantity', label: 'Số lượng', type: 'number', batBuoc: true }, { key: 'condition', label: 'Tình trạng', type: 'select', options: ['Mới', 'Đang sử dụng', 'Đã qua sửa chữa'], batBuoc: true }] },
      { title: '3. Bàn giao', fields: [{ key: 'handoverDate', label: 'Ngày bàn giao', type: 'date', batBuoc: true }, { key: 'returnDate', label: 'Ngày hoàn trả dự kiến', type: 'date' }, { key: 'purpose', label: 'Mục đích sử dụng', type: 'textarea', full: true, batBuoc: true }, { key: 'note', label: 'Ghi chú', type: 'textarea', full: true }] },
    ],
    ky: [['NGƯỜI NHẬN', KY], ['NGƯỜI GIAO', KY], ['GIÁM ĐỐC', KY]], ghiChu: 'Người nhận có trách nhiệm bảo quản tài sản và hoàn trả khi được yêu cầu.',
  },
  {
    id: 'FM_UY_QUYEN', ten: 'Giấy ủy quyền', nhom: 'Ủy quyền', tieuDe: 'Giấy ủy quyền', so: 'Số: ……/GUQ-PL',
    moTa: 'Ủy quyền cá nhân thực hiện công việc thay mặt người ủy quyền.',
    canCu: 'Bộ luật Dân sự 2015, Điều 135-143 (đại diện theo ủy quyền).',
    muc: [
      { title: '1. Bên ủy quyền', fields: [{ key: 'authorizer', label: 'Họ và tên', batBuoc: true }, { key: 'authorizerDob', label: 'Ngày sinh', type: 'date' }, { key: 'authorizerId', label: 'Số giấy tờ tùy thân' }, { key: 'authorizerAddress', label: 'Địa chỉ', full: true }] },
      { title: '2. Bên được ủy quyền', fields: [{ key: 'representative', label: 'Họ và tên', batBuoc: true }, { key: 'representativeId', label: 'Số giấy tờ tùy thân' }, { key: 'representativeAddress', label: 'Địa chỉ', full: true }] },
      { title: '3. Nội dung, phạm vi và thời hạn', fields: [{ key: 'scope', label: 'Nội dung và phạm vi ủy quyền', type: 'textarea', full: true, batBuoc: true }, { key: 'fromDate', label: 'Từ ngày', type: 'date', batBuoc: true }, { key: 'toDate', label: 'Đến ngày', type: 'date', batBuoc: true }, { key: 'receiveMethod', label: 'Hình thức nhận hồ sơ / kết quả' }] },
      { title: '4. Cam kết', fields: [{ key: 'commitment', label: 'Cam kết và trách nhiệm của các bên', type: 'textarea', full: true }] },
    ],
    ky: [['BÊN ỦY QUYỀN', KY], ['BÊN ĐƯỢC ỦY QUYỀN', KY]], ghiChu: 'Giấy ủy quyền có hiệu lực kể từ ngày ký đến khi hoàn thành công việc được ủy quyền.',
  },
]

// Văn bản soạn tự do: 6 khung theo Nghị định 30/2020
export const KHUNG_TU_DO: { id: string; ten: string; tieuDe: string; kyHieu: string; trichYeu: boolean; noiDung: string }[] = [
  { id: 'congvan', ten: 'Công văn', tieuDe: '', kyHieu: 'CV', trichYeu: true, noiDung: 'Công ty TNHH Công nghệ Tin học Phi Long xin trân trọng thông báo/đề nghị ……\n\nNội dung cụ thể như sau:\n1. ……\n2. ……\n\nTrân trọng./.' },
  { id: 'thongbao', ten: 'Thông báo', tieuDe: 'Thông báo', kyHieu: 'TB', trichYeu: true, noiDung: 'Căn cứ ……;\n\nCông ty TNHH Công nghệ Tin học Phi Long thông báo:\n1. ……\n2. ……\n\nĐề nghị các đơn vị, cá nhân liên quan thực hiện./.' },
  { id: 'totrinh', ten: 'Tờ trình', tieuDe: 'Tờ trình', kyHieu: 'TTr', trichYeu: true, noiDung: 'Kính gửi: Giám đốc Công ty.\n\n1. Lý do: ……\n2. Nội dung đề xuất: ……\n3. Kinh phí dự kiến: ……\n\nKính trình Giám đốc xem xét, phê duyệt./.' },
  { id: 'giaymoi', ten: 'Giấy mời', tieuDe: 'Giấy mời', kyHieu: 'GM', trichYeu: true, noiDung: 'Trân trọng kính mời: ……\n\nTới dự: ……\n- Thời gian: …… giờ, ngày ……\n- Địa điểm: ……\n- Thành phần: ……\n- Nội dung: ……\n\nRất mong Quý vị sắp xếp thời gian tham dự./.' },
  { id: 'bienban', ten: 'Biên bản', tieuDe: 'Biên bản', kyHieu: 'BB', trichYeu: true, noiDung: 'Hôm nay, vào lúc …… giờ, ngày ……, tại ……\n\nI. Thành phần tham dự:\n1. ……\n2. ……\n\nII. Nội dung:\n……\n\nBiên bản kết thúc lúc …… giờ cùng ngày, đã đọc lại cho các bên cùng nghe và thống nhất ký tên./.' },
  { id: 'trong', ten: 'Văn bản trống', tieuDe: '', kyHieu: '', trichYeu: false, noiDung: '' },
]

export const MAU_TU_DO = { id: 'FM_VAN_BAN_TU_DO', ten: 'Văn bản soạn tự do', nhom: 'Hành chính', moTa: 'Công văn, thông báo, tờ trình, giấy mời, biên bản… soạn trực tiếp trên khổ A4.', canCu: 'Thể thức theo Phụ lục I Nghị định 30/2020/NĐ-CP.' }

// ---------- đọc số tiền bằng chữ ----------
const CS = ['không', 'một', 'hai', 'ba', 'bốn', 'năm', 'sáu', 'bảy', 'tám', 'chín']
function baChuSo(n: number, day: boolean): string {
  const t = Math.floor(n / 100), c = Math.floor((n % 100) / 10), d = n % 10, r: string[] = []
  if (day || t) r.push(CS[t] + ' trăm')
  if (c > 1) { r.push(CS[c] + ' mươi'); if (d === 1) r.push('mốt'); else if (d === 5) r.push('lăm'); else if (d) r.push(CS[d]) }
  else if (c === 1) { r.push('mười'); if (d === 5) r.push('lăm'); else if (d) r.push(CS[d]) }
  else if (d) { if (day || t) r.push('lẻ'); r.push(CS[d]) }
  return r.join(' ')
}
function duoiTy(n: number, day: boolean): string {
  const g = [Math.floor(n / 1e6), Math.floor(n / 1e3) % 1000, n % 1000], u = [' triệu', ' nghìn', ''], r: string[] = []
  let co = day
  g.forEach((x, i) => { if (x) { r.push(baChuSo(x, co) + u[i]); co = true } })
  return r.join(' ')
}
function docSo(n: number, day = false): string {
  if (n >= 1e9) { const lo = n % 1e9; return docSo(Math.floor(n / 1e9), day) + ' tỷ' + (lo ? ' ' + duoiTy(lo, true) : '') }
  return duoiTy(n, day)
}
/** 1500000 → "Một triệu năm trăm nghìn đồng" */
export function docSoTien(v: number | string): string {
  const n = Math.floor(Math.abs(Number(String(v).replace(/[^\d]/g, '')) || 0))
  const s = n ? docSo(n) : 'không'
  return s.charAt(0).toUpperCase() + s.slice(1) + ' đồng'
}

// ---------- dựng văn bản A4 (HTML) ----------
const esc = (s: unknown) => String(s ?? '').replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]!))
const nl = (s: string) => esc(s).replace(/\n/g, '<br>')
const CHAM = '……………………………………'
export const soTien = (v: string) => (v && Number(v) ? Number(v).toLocaleString('vi-VN') + ' đồng' : '')
export function ngayVN(iso: string) { const m = /^(\d{4})-(\d{2})-(\d{2})/.exec(iso || ''); return m ? `${m[3]}/${m[2]}/${m[1]}` : '' }
function dongNgay(iso: string) {
  const m = /^(\d{4})-(\d{2})-(\d{2})/.exec(iso || '')
  return m ? `${CONG_TY.noiBanHanh}, ngày ${m[3]} tháng ${m[2]} năm ${m[1]}` : `${CONG_TY.noiBanHanh}, ngày …… tháng …… năm ……`
}

const CSS = `@page{size:A4;margin:20mm 15mm 20mm 30mm}*{box-sizing:border-box}html,body{margin:0;background:#fff}
body{color:#000;font:13pt/1.4 "Times New Roman",Times,serif}.sheet{max-width:165mm;margin:0 auto}
.top{width:100%;border-collapse:collapse}.top td{padding:0;text-align:center;vertical-align:top}.top b,.top strong,.top span,.top em{display:block}
.l b{font-size:12pt}.l span{margin-top:7px}.r b{font-size:12pt;white-space:nowrap}.r strong{white-space:nowrap}.r em{margin-top:10px;font-style:italic}
.rule{display:block;width:110px;margin:3px auto 0;border-top:1px solid #000}.r .rule{width:180px}
h1{margin:24px 0 4px;font-size:15pt;text-align:center;text-transform:uppercase}.vv{margin:0 0 14px;text-align:center;font-weight:bold}
.kg{margin:14px 0 8px;text-align:center}p{margin:6px 0;text-align:justify}h3{margin:12px 0 4px;font-size:13pt}
.f{margin:3px 0;text-align:left}.f b{font-weight:normal}.sign{width:100%;margin-top:22px;border-collapse:collapse;page-break-inside:avoid}.sign td{text-align:center;vertical-align:top;padding:0 4px}
.sign b{display:block}.sign i{display:block;font-size:12pt}.sign .ten{display:block;margin-top:76px;font-weight:bold}.note{margin-top:16px;font-size:12pt;font-style:italic}
.nn{text-align:left!important;font-size:11pt}.nn b{font-size:12pt;font-style:italic}@media screen{body{padding:20mm 15mm 20mm 30mm}}`

function dauTrang(so: string, ngay: string) {
  return `<table class="top"><tr><td class="l" width="40%"><b>${CONG_TY.dauTrang.map(esc).join('<br>')}</b><i class="rule"></i>${so ? `<span>${esc(so)}</span>` : ''}</td>`
    + `<td class="r" width="60%"><b>CỘNG HÒA XÃ HỘI CHỦ NGHĨA VIỆT NAM</b><strong>Độc lập - Tự do - Hạnh phúc</strong><i class="rule"></i><em>${esc(dongNgay(ngay))}</em></td></tr></table>`
}
const trang = (tieu: string, body: string) => `<!doctype html><html lang="vi"><head><meta charset="utf-8"><title>${esc(tieu)}</title><style>${CSS}</style></head><body><div class="sheet">${body}</div></body></html>`

export type GiaTri = Record<string, string>

function giaTriIn(f: TruongVB, v: GiaTri) {
  const x = (v[f.key] ?? '').trim()
  if (f.key === 'amountText') return x || (v.amount ? docSoTien(v.amount) : '')
  if (f.type === 'number' && f.key === 'amount') return soTien(x)
  if (f.type === 'date') return ngayVN(x)
  return x
}

export function htmlMau(m: MauVB, v: GiaTri): string {
  let b = dauTrang(m.so, v.ngayLap ?? '') + `<h1>${esc(m.tieuDe)}</h1>`
  const kg = (v.kinhGui ?? m.kinhGui ?? '').trim()
  if (m.kinhGui !== undefined) b += `<p class="kg">Kính gửi: <b>${esc(kg || CHAM)}</b></p>`
  if (m.moDau) b += `<p>${esc(m.moDau)}</p>`
  for (const s of m.muc) {
    b += `<h3>${esc(s.title)}</h3>`
    for (const f of s.fields) {
      const x = giaTriIn(f, v)
      b += f.type === 'textarea' ? `<p class="f">- ${esc(f.label)}:${x ? '<br>' + nl(x) : ' ' + CHAM}</p>` : `<p class="f">- ${esc(f.label)}: ${x ? esc(x) : CHAM}</p>`
    }
  }
  b += `<table class="sign"><tr>${m.ky.map(([t, g]) => `<td width="${Math.floor(100 / m.ky.length)}%"><b>${esc(t)}</b><i>${esc(g)}</i><span class="ten">&nbsp;</span></td>`).join('')}</tr></table>`
  if (m.ghiChu) b += `<p class="note">${esc(m.ghiChu)}</p>`
  return trang(m.tieuDe, b)
}

export function htmlTuDo(k: (typeof KHUNG_TU_DO)[number], v: GiaTri): string {
  const so = v.so?.trim() || (k.kyHieu ? `Số: ……/${k.kyHieu}-PL` : 'Số: ……/……-PL')
  const tieu = (v.tieuDe ?? k.tieuDe).trim()
  let b = dauTrang(so, v.ngayLap ?? '')
  if (tieu) b += `<h1>${esc(tieu)}</h1>`
  if (v.trichYeu?.trim()) b += tieu ? `<p class="vv">V/v ${esc(v.trichYeu.trim())}</p>` : `<p class="vv" style="text-align:left;font-weight:normal;font-size:12pt">V/v ${esc(v.trichYeu.trim())}</p>`
  if (v.kinhGui?.trim()) b += `<p class="kg">Kính gửi: <b>${esc(v.kinhGui.trim())}</b></p>`
  b += (v.noiDung ?? '').split(/\n{2,}/).map((p) => `<p>${nl(p)}</p>`).join('')
  b += `<table class="sign"><tr><td class="nn" width="45%"><b>Nơi nhận:</b>${nl(v.noiNhan ?? '')}</td><td width="55%"><b>${esc((v.chucVuKy || CONG_TY.chucVu).toUpperCase())}</b><i>(Ký, ghi rõ họ tên, đóng dấu)</i><span class="ten">${esc(v.nguoiKy || CONG_TY.daiDien)}</span></td></tr></table>`
  return trang(tieu || k.ten, b)
}
