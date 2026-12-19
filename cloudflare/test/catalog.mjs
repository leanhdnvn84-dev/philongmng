// Danh mục dùng chung: thêm/sửa theo quyền DANH_MUC, chặn trùng mã/tên, kiểm tra tham chiếu, chặn công thức.
// Dùng: node test/catalog.mjs <url> <adminToken>
const [url, token] = process.argv.slice(2);
let pass = 0, fail = 0; const t = (ok, msg, ev) => { ok ? pass++ : fail++; console.log((ok ? '  ✓ ' : '  ✗ ') + msg + (ev !== undefined && ev !== '' ? ' → ' + String(ev).slice(0, 170) : '')); };
const admin = async (a, b) => (await fetch(url + '/admin/' + a, { method: 'POST', headers: { 'content-type': 'application/json', 'x-admin-token': token }, body: JSON.stringify(b || {}) })).json();
const api = async (fn, ...args) => (await fetch(url + '/api/' + fn, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ args }) })).json();
const rowsOf = async n => { const s = (await admin('export')).ok.sheets.find(x => x.name === n); return s ? s.rows.map(r => Object.fromEntries(s.headers.map((h, i) => [h, r[i]]))) : []; };
const temp = (await admin('run', { fn: 'resetLocalAdminPassword' })).ok.temporaryPassword;
const A = (await api('loginLocal', { username: 'admin', password: temp })).ok.token;
const save = (tok, sheet, isNew, data) => api('saveCatalogItem', { _sessionToken: tok, sheet, isNew, data });

let r = await save(A, 'DM_PHONG_BAN', true, { MA_PHONG_BAN: 'PBTEST', TEN_PHONG_BAN: 'Phòng thử nghiệm', NGUOI_PHU_TRACH: 'Ông A' });
let pb = (await rowsOf('DM_PHONG_BAN')).find(x => x.MA_PHONG_BAN === 'PBTEST');
t(r.ok && pb && pb.TEN_PHONG_BAN === 'Phòng thử nghiệm' && pb.TRANG_THAI === 'Hoạt động' && (!('ID_PHONG_BAN' in pb) || /^PB-/.test(pb.ID_PHONG_BAN)), 'thêm phòng ban: lưu đủ mã, tên, trạng thái, ID tự sinh', JSON.stringify(pb || r));
t(/đã tồn tại/.test((await save(A, 'DM_PHONG_BAN', true, { MA_PHONG_BAN: 'pbtest', TEN_PHONG_BAN: 'Khác' })).err || ''), 'chặn trùng mã (không phân biệt hoa thường)');
t(/đã có/.test((await save(A, 'DM_PHONG_BAN', true, { MA_PHONG_BAN: 'PBTEST2', TEN_PHONG_BAN: 'phòng thử nghiệm' })).err || ''), 'chặn trùng tên');
t(/Mã chỉ gồm/.test((await save(A, 'DM_PHONG_BAN', true, { MA_PHONG_BAN: 'mã có dấu', TEN_PHONG_BAN: 'X' })).err || ''), 'chặn mã có dấu / khoảng trắng');
r = await save(A, 'DM_PHONG_BAN', false, { MA_PHONG_BAN: 'PBTEST', TEN_PHONG_BAN: '=HYPERLINK("x")', TRANG_THAI: 'Ngừng hoạt động' });
pb = (await rowsOf('DM_PHONG_BAN')).find(x => x.MA_PHONG_BAN === 'PBTEST');
t(r.ok && pb.TEN_PHONG_BAN === '=HYPERLINK("x")' && pb.TRANG_THAI === 'Ngừng hoạt động', 'sửa: đổi tên, ngừng hoạt động; nội dung "=..." lưu dạng chữ, không thành công thức', JSON.stringify(pb));
t(/không tồn tại/.test((await save(A, 'DM_BO_PHAN', true, { MA_BO_PHAN: 'BPX', TEN_BO_PHAN: 'Bộ phận X', MA_PHONG_BAN: 'KHONGCO' })).err || ''), 'bộ phận: chặn phòng ban không có trong danh mục');
t((await save(A, 'DM_BO_PHAN', true, { MA_BO_PHAN: 'BPX', TEN_BO_PHAN: 'Bộ phận X', MA_PHONG_BAN: 'PBTEST' })).ok, 'bộ phận: thêm được khi phòng ban hợp lệ');
t(/Số không hợp lệ/.test((await save(A, 'DM_LOAI_HOP_DONG', true, { MA_LOAI_HOP_DONG: 'HD1', TEN_LOAI_HOP_DONG: 'HĐ 1', THOI_HAN_MAC_DINH_THANG: 'ba sáu' })).err || ''), 'loại HĐ: thời hạn phải là số');
r = await save(A, 'DM_LOAI_HOP_DONG', true, { MA_LOAI_HOP_DONG: 'HD1', TEN_LOAI_HOP_DONG: 'HĐ 1', THOI_HAN_MAC_DINH_THANG: '36' });
t(r.ok || /Chưa có bảng/.test(r.err || ''), 'loại HĐ: thêm được (hoặc báo rõ khi chưa có bảng)', r.err || '');
t(/không hợp lệ/.test((await save(A, 'NGUOI_DUNG', true, { TEN_DANG_NHAP: 'x' })).err || ''), 'chặn ghi vào bảng không phải danh mục');
// quyền: vai trò chỉ xem danh mục
const role = await api('saveSystemRole', { _sessionToken: A, isNew: true, TEN_VAI_TRO: 'Xem danh mục', CAP_BAO_MAT: 0 });
await api('saveSystemPermissions', { _sessionToken: A, items: [{ MA_VAI_TRO: role.ok.code, MA_CHUC_NANG: 'DANH_MUC', XEM: 'Có' }] });
const uname = 'dm' + Date.now() % 1e5, acc = await api('saveSystemAccount', { _sessionToken: A, TEN_DANG_NHAP: uname, MA_NHAN_VIEN: 'NV004', MA_VAI_TRO: role.ok.code });
const V = (await api('loginLocal', { username: uname, password: acc.ok && acc.ok.temporaryPassword })).ok?.token;
t(V && /không có quyền/.test((await save(V, 'DM_PHONG_BAN', true, { MA_PHONG_BAN: 'PBV', TEN_PHONG_BAN: 'V' })).err || ''), 'không có quyền THÊM: bị chặn ở máy chủ');
t(V && /không có quyền/.test((await save(V, 'DM_PHONG_BAN', false, { MA_PHONG_BAN: 'PBTEST', TEN_PHONG_BAN: 'Đổi' })).err || ''), 'không có quyền SỬA: bị chặn ở máy chủ');
const log = (await rowsOf('NHAT_KY_HE_THONG')).filter(x => x.CHUC_NANG === 'DANH_MUC');
t(log.length >= 3, 'mỗi lần thêm/sửa đều ghi nhật ký thao tác', log.length + ' dòng');
// Đợt B: nạp mẫu chuẩn (không trùng khi nạp lại) + số dư phép năm
t(/không có quyền/.test((await api('seedCatalogDefaults', { _sessionToken: V })).err || ''), 'nạp mẫu chuẩn: tài khoản không có quyền THÊM bị chặn');
let sd = await api('seedCatalogDefaults', { _sessionToken: A });
t(sd.ok && sd.ok.added.DM_LOAI_HOP_DONG === 6 && sd.ok.added.DM_CHINH_SACH_PHEP === 3 && sd.ok.added.DM_CHI_NHANH === 2 && sd.ok.added.DM_DIA_DIEM === 1, 'nạp mẫu chuẩn: 6 loại HĐ, 3 chính sách phép, 2 đơn vị, 1 địa điểm', JSON.stringify(sd.ok || sd.err));
sd = await api('seedCatalogDefaults', { _sessionToken: A });
t(sd.ok && !Object.keys(sd.ok.added).length, 'nạp lại không tạo trùng', JSON.stringify(sd.ok));
const lhd = (await rowsOf('DM_LOAI_HOP_DONG')).find(x => x.MA_LOAI_HOP_DONG === 'XDTH');
t(lhd && String(lhd.THOI_HAN_MAC_DINH_THANG) === '12' && lhd.TRANG_THAI === 'Hoạt động', 'loại HĐ xác định thời hạn: mặc định 12 tháng', JSON.stringify(lhd));
await api('updateEmployee', { _sessionToken: A, _originalCode: 'NV004', HO_VA_TEN: 'Phạm Thu Dung', NGAY_VAO_LAM: '2015-03-01' });
await api('updateEmployee', { _sessionToken: A, _originalCode: 'NV003', HO_VA_TEN: 'Lê Hoàng Cường', NGAY_VAO_LAM: '2026-05-10' });
const lv = await api('saveLeaveRequest', { _sessionToken: A, MA_NHAN_VIEN: 'NV004', LOAI_NGHI: 'Nghỉ phép năm', TU_NGAY: '2026-12-05', DEN_NGAY: '2026-12-07', LY_DO: 'Về quê' });
t(lv.ok && !lv.ok.warning, 'tạo đơn phép năm trong hạn mức: không cảnh báo', JSON.stringify(lv.ok || lv.err));
let bal = (await api('getLeaveBalances', { _sessionToken: A, year: 2026 })).ok;
let b4 = bal && bal.items.find(x => x.MA_NHAN_VIEN === 'NV004'), b3 = bal && bal.items.find(x => x.MA_NHAN_VIEN === 'NV003');
t(b4 && b4.DUOC_HUONG === 14 && b4.THAM_NIEN === 2 && b4.CHO_DUYET === 2 && b4.DA_NGHI === 0, 'vào làm 2015: 12 + 2 ngày thâm niên; đơn chờ duyệt 2 ngày (không tính Chủ nhật)', JSON.stringify(b4));
t(b3 && b3.SO_THANG === 8 && b3.DUOC_HUONG === 8, 'vào làm 10/05/2026: được 8/12 tháng = 8 ngày', JSON.stringify(b3));
await api('updateLeaveRequestStatus', { _sessionToken: A, ID_DON_NGHI: lv.ok.id, TRANG_THAI: 'Đã duyệt' });
b4 = (await api('getLeaveBalances', { _sessionToken: A, year: 2026, code: 'NV004' })).ok.items[0];
t(b4.DA_NGHI === 2 && b4.CON_LAI === 12 && b4.CHO_DUYET === 0, 'sau khi duyệt: đã nghỉ 2, còn lại 12', JSON.stringify(b4));
const big = await api('saveLeaveRequest', { _sessionToken: A, MA_NHAN_VIEN: 'NV003', LOAI_NGHI: 'Nghỉ phép năm', TU_NGAY: '2026-11-02', DEN_NGAY: '2026-11-14', LY_DO: 'Dài ngày' });
t(big.ok && /Vượt số ngày phép/.test(big.ok.warning || ''), 'đơn vượt phép: vẫn lưu nhưng trả cảnh báo', big.ok && big.ok.warning);
console.log(`Kết quả: ${pass} đạt, ${fail} lỗi`); process.exit(fail ? 1 : 0);
