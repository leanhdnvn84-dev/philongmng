// Bước 4 – Chấm công: ca làm việc, chấm công ngày, lập công nhanh, nhập Excel, tăng ca (giới hạn luật), bảng công tháng, chốt/mở chốt, nhập HĐ hàng loạt.
// Dùng: node test/attendance.mjs <url> <adminToken>
const [url, token] = process.argv.slice(2);
let pass = 0, fail = 0; const t = (ok, msg, ev) => { ok ? pass++ : fail++; console.log((ok ? '  ✓ ' : '  ✗ ') + msg + (ev !== undefined && ev !== '' ? ' → ' + String(ev).slice(0, 200) : '')); };
const admin = async (a, b) => (await fetch(url + '/admin/' + a, { method: 'POST', headers: { 'content-type': 'application/json', 'x-admin-token': token }, body: JSON.stringify(b || {}) })).json();
const api = async (fn, ...args) => (await fetch(url + '/api/' + fn, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ args }) })).json();
const rowsOf = async n => { const s = (await admin('export')).ok.sheets.find(x => x.name === n); return s ? s.rows.map(r => Object.fromEntries(s.headers.map((h, i) => [h, r[i]]))) : []; };
const temp = (await admin('run', { fn: 'resetLocalAdminPassword' })).ok.temporaryPassword;
const A = (await api('loginLocal', { username: 'admin', password: temp })).ok.token;
const call = (fn, data, tok) => api(fn, Object.assign({ _sessionToken: tok || A }, data));

// Ca làm việc
let r = await call('saveShift', { TEN_CA: 'Hành chính', GIO_VAO: '8:00', GIO_RA: '17:00', NGHI_GIUA_CA: '1' });
const shift = (await rowsOf('CC_CA_LAM_VIEC'))[0] || {};
t(r.ok && shift.GIO_VAO === '08:00' && Number(shift.SO_GIO_CONG) === 8, 'thêm ca: 08:00–17:00 nghỉ 1 giờ → 8 giờ công', JSON.stringify(shift));
t((await call('saveShift', { TEN_CA: 'Ca đêm', GIO_VAO: '22:00', GIO_RA: '06:00' })).ok && Number((await rowsOf('CC_CA_LAM_VIEC')).find(x => x.TEN_CA === 'Ca đêm').SO_GIO_CONG) === 8, 'ca qua đêm 22:00–06:00 → 8 giờ');
t(/đã có/.test((await call('saveShift', { TEN_CA: 'hành chính', GIO_VAO: '08:00', GIO_RA: '17:00' })).err || ''), 'chặn trùng tên ca');
t(/HH:mm/.test((await call('saveShift', { TEN_CA: 'Sai', GIO_VAO: '25:00', GIO_RA: '17:00' })).err || ''), 'chặn giờ sai');
// Nghỉ phép đã duyệt cho NV002: 10/11 cả ngày (phép năm), 11/11 buổi sáng (không lương)
for (const [from, half, type] of [['10/11/2026', 'Cả ngày', 'Nghỉ phép năm'], ['11/11/2026', 'Buổi sáng', 'Nghỉ không lương']]) {
  const lv = await call('saveLeaveRequest', { MA_NHAN_VIEN: 'NV002', LOAI_NGHI: type, TU_NGAY: from, DEN_NGAY: from, BUOI_NGHI: half, LY_DO: 'Việc riêng' });
  await call('updateLeaveRequestStatus', { ID_DON_NGHI: lv.ok.id, TRANG_THAI: 'Đã duyệt' });
}
// Chấm công tay NV001 03/11 vắng
r = await call('saveAttendanceDay', { NGAY_CONG: '03/11/2026', items: [{ MA_NHAN_VIEN: 'NV001', TRANG_THAI: 'Vắng', GHI_CHU: 'Không phép' }, { MA_NHAN_VIEN: 'NV999' }] });
t(r.ok && r.ok.inserted === 1 && r.ok.errorCount === 1 && /NV999/.test(r.ok.errors[0].message), 'chấm công ngày: dòng đúng lưu, mã không tồn tại báo lỗi theo dòng', JSON.stringify(r.ok || r));
r = await call('fillAttendanceMonth', { THANG: 11, NAM: 2026, NGAY_LAM_VIEC: '1,2,3,4,5,6' });
const cc = await rowsOf('CC_CHAM_CONG'), nv1 = cc.filter(x => x.MA_NHAN_VIEN === 'NV001'), nv2 = cc.filter(x => x.MA_NHAN_VIEN === 'NV002');
t(r.ok && nv1.length === 25 && nv1.find(x => x.NGAY_CONG === '03/11/2026').TRANG_THAI === 'Vắng', 'lập công nhanh T11/2026 (T2–T7 = 25 ngày): không ghi đè ngày đã chấm', nv1.length + ' dòng NV001');
t(nv2.length === 24 && !nv2.find(x => x.NGAY_CONG === '10/11/2026') && Number(nv2.find(x => x.NGAY_CONG === '11/11/2026').SO_CONG) === 0.5 && !cc.some(x => x.NGAY_CONG === '01/11/2026'), 'bỏ ngày nghỉ cả ngày, ngày nghỉ nửa buổi = 0,5 công, bỏ Chủ nhật', nv2.length + ' dòng NV002');
t((await call('fillAttendanceMonth', { THANG: 11, NAM: 2026 })).ok.inserted === 0, 'chạy lại lập công nhanh: không tạo trùng');
r = await call('importAttendance', { rows: [{ __row: 2, MA_NHAN_VIEN: 'NV003', NGAY_CONG: '2026-11-04', TRANG_THAI: 'Công tác', GIO_VAO: '07:30', GIO_RA: '17:30' }, { __row: 3, MA_NHAN_VIEN: 'NV003', NGAY_CONG: '05/11/2026', TRANG_THAI: 'Đi chơi' }, { __row: 4, MA_NHAN_VIEN: 'NV003', NGAY_CONG: '06/11/2026', CA_LAM_VIEC: 'Ca không có' }] });
const n3 = (await rowsOf('CC_CHAM_CONG')).find(x => x.MA_NHAN_VIEN === 'NV003' && x.NGAY_CONG === '04/11/2026');
t(r.ok && r.ok.updated === 1 && r.ok.errorCount === 2 && n3.TRANG_THAI === 'Công tác' && n3.GIO_VAO === '07:30', 'nhập Excel: cập nhật dòng đã có, báo lỗi trạng thái/ca sai theo số dòng', JSON.stringify(r.ok.errors));
// Tăng ca
r = await call('saveOvertime', { MA_NHAN_VIEN: 'NV001', NGAY_TANG_CA: '05/11/2026', TU_GIO: '18:00', DEN_GIO: '21:00', LY_DO: 'Lắp đặt gấp' });
t(r.ok && r.ok.hours === 3, 'đăng ký tăng ca 18:00–21:00 = 3 giờ');
for (const d of ['06', '07', '09', '12', '13', '14', '16', '17', '18', '19', '20', '21']) await call('saveOvertime', { MA_NHAN_VIEN: 'NV001', NGAY_TANG_CA: d + '/11/2026', TU_GIO: '18:00', DEN_GIO: '21:00', LY_DO: 'Dự án' });
r = await call('saveOvertime', { MA_NHAN_VIEN: 'NV001', NGAY_TANG_CA: '23/11/2026', TU_GIO: '18:00', DEN_GIO: '21:00', LY_DO: 'Dự án' });
t(/40 giờ/.test(r.err || ''), 'chặn vượt 40 giờ làm thêm/tháng (39 + 3)', r.err);
t((await call('saveOvertime', { MA_NHAN_VIEN: 'NV001', NGAY_TANG_CA: '23/11/2026', TU_GIO: '20:00', DEN_GIO: '21:00', LY_DO: 'Dự án' })).ok, 'vẫn đăng ký được 1 giờ cho đủ 40');
const ots = (await rowsOf('CC_TANG_CA')).filter(x => x.MA_NHAN_VIEN === 'NV001');
for (const o of ots.slice(0, 2)) await call('updateOvertimeStatus', { ID_TANG_CA: o.ID_TANG_CA, TRANG_THAI: 'Đã duyệt' });
t(/Chờ duyệt/.test((await call('updateOvertimeStatus', { ID_TANG_CA: ots[0].ID_TANG_CA, TRANG_THAI: 'Từ chối' })).err || ''), 'không đổi phiếu đã duyệt');
const role = await api('saveSystemRole', { _sessionToken: A, isNew: true, TEN_VAI_TRO: 'NV chấm công', CAP_BAO_MAT: 0, PHAM_VI_DU_LIEU: 'Bản thân' });
await api('saveSystemPermissions', { _sessionToken: A, items: [{ MA_VAI_TRO: role.ok.code, MA_CHUC_NANG: 'NGHI_PHEP', XEM: 'Có', THEM: 'Có', DUYET: 'Có' }] });
const un = 'cc' + Date.now() % 1e5, acc = await api('saveSystemAccount', { _sessionToken: A, TEN_DANG_NHAP: un, MA_NHAN_VIEN: 'NV004', MA_VAI_TRO: role.ok.code });
const U = (await api('loginLocal', { username: un, password: acc.ok.temporaryPassword })).ok.token;
const own = await call('saveOvertime', { MA_NHAN_VIEN: 'NV004', NGAY_TANG_CA: '05/11/2026', TU_GIO: '18:00', DEN_GIO: '20:00', LY_DO: 'Kiểm kê' }, U);
t(own.ok && /tự duyệt/.test((await call('updateOvertimeStatus', { ID_TANG_CA: own.ok.id, TRANG_THAI: 'Đã duyệt' }, U)).err || ''), 'Bản thân: đăng ký cho mình được, không tự duyệt');
t(/chính mình/.test((await call('saveOvertime', { MA_NHAN_VIEN: 'NV001', NGAY_TANG_CA: '05/11/2026', TU_GIO: '18:00', DEN_GIO: '20:00', LY_DO: 'x' }, U)).err || ''), 'Bản thân: không đăng ký cho người khác');
t((await call('saveAttendanceDay', { NGAY_CONG: '24/11/2026', items: [{ MA_NHAN_VIEN: 'NV001' }] }, U)).ok.errorCount === 1, 'Bản thân: không chấm công cho người khác');
// Bảng công
r = await call('buildTimesheet', { THANG: 11, NAM: 2026, NGAY_LAM_VIEC: '1,2,3,4,5,6', NGAY_LE: '' });
let bc = await rowsOf('CC_BANG_CONG_THANG');
const b1 = bc.find(x => x.MA_NHAN_VIEN === 'NV001'), b2 = bc.find(x => x.MA_NHAN_VIEN === 'NV002'), b3 = bc.find(x => x.MA_NHAN_VIEN === 'NV003');
t(r.ok && Number(b1.CONG_CHUAN) === 25 && Number(b1.CONG_THUONG) === 24 && Number(b1.GIO_TANG_CA) === 6 && Number(b1.TONG_CONG) === 24, 'NV001: chuẩn 25, công 24 (1 ngày vắng), tăng ca đã duyệt 6 giờ', JSON.stringify(b1));
t(Number(b2.CONG_THUONG) === 23.5 && Number(b2.NGAY_PHEP_CO_LUONG) === 1 && Number(b2.NGAY_NGHI_KHONG_LUONG) === 0.5 && Number(b2.NGAY_NGHI) === 1.5 && Number(b2.TONG_CONG) === 24.5, 'NV002: 23,5 công + 1 phép năm (có lương) + 0,5 không lương → tổng 24,5', JSON.stringify(b2));
t(Number(b3.CONG_THUONG) === 25, 'NV003: ngày công tác tính 1 công', b3.CONG_THUONG);
r = await call('buildTimesheet', { THANG: 11, NAM: 2026, NGAY_LE: '20/11' });
bc = await rowsOf('CC_BANG_CONG_THANG');
t(r.ok && bc.filter(x => Number(x.THANG) === 11).length === new Set(bc.map(x => x.MA_NHAN_VIEN)).size, 'lập lại: cập nhật tại chỗ, không nhân đôi dòng');
t(Number(bc.find(x => x.MA_NHAN_VIEN === 'NV001').NGAY_LE) === 1, 'ngày lễ nhập tay được tính 1 công lễ');
t(/không thuộc tháng/.test((await call('buildTimesheet', { THANG: 11, NAM: 2026, NGAY_LE: '2/9' })).err || ''), 'chặn ngày lễ ngoài tháng');
// Chốt
t(/Toàn công ty|quyền/.test((await call('setTimesheetLock', { THANG: 11, NAM: 2026 }, U)).err || ''), 'tài khoản phạm vi Bản thân không chốt được bảng công');
t((await call('setTimesheetLock', { THANG: 11, NAM: 2026 })).ok && (await rowsOf('CC_BANG_CONG_THANG')).filter(x => Number(x.THANG) === 11).every(x => x.TRANG_THAI === 'Đã chốt'), 'Quản trị chốt bảng công T11');
t(/đã chốt/.test(JSON.stringify(await call('saveAttendanceDay', { NGAY_CONG: '24/11/2026', items: [{ MA_NHAN_VIEN: 'NV001', TRANG_THAI: 'Vắng' }] }))), 'đã chốt: không sửa chấm công tháng 11');
t(/chốt/.test((await call('saveOvertime', { MA_NHAN_VIEN: 'NV002', NGAY_TANG_CA: '24/11/2026', TU_GIO: '18:00', DEN_GIO: '19:00', LY_DO: 'x' })).err || ''), 'đã chốt: không đăng ký tăng ca tháng 11');
t(/đã chốt/.test((await call('buildTimesheet', { THANG: 11, NAM: 2026 })).err || '') && /đã chốt/.test((await call('fillAttendanceMonth', { THANG: 11, NAM: 2026 })).err || ''), 'đã chốt: không lập lại bảng công / lập công nhanh');
t((await call('setTimesheetLock', { THANG: 11, NAM: 2026, lock: false })).ok, 'Quản trị mở chốt được');
// Nhập hợp đồng hàng loạt
r = await call('importEmployeeContracts', { rows: [{ __row: 2, MA_NHAN_VIEN: 'NV003', SO_HOP_DONG: 'HĐ-NV003', LOAI_HD: 'Xác định thời hạn', NGAY_KY: '01/01/2026', NGAY_HIEU_LUC: '01/01/2026', NGAY_HET_HAN: '31/12/2027' }, { __row: 3, MA_NHAN_VIEN: 'NV005', SO_HOP_DONG: 'HĐ-NV005', LOAI_HD: 'Xác định thời hạn', NGAY_KY: '01/01/2026', NGAY_HIEU_LUC: '01/01/2026' }, { __row: 4, MA_NHAN_VIEN: 'NV004', SO_HOP_DONG: 'HĐ-NV003', LOAI_HD: 'Thử việc', NGAY_KY: '01/01/2026', NGAY_HIEU_LUC: '01/01/2026', NGAY_HET_HAN: '01/03/2026' }] });
t(r.ok && r.ok.saved === 1 && !r.ok.results[1].ok && /hết hạn/i.test(r.ok.results[1].message) && /đã được dùng/.test(r.ok.results[2].message), 'nhập HĐ hàng loạt: 1 lưu, dòng thiếu ngày hết hạn và dòng trùng số báo lỗi đúng dòng', JSON.stringify(r.ok && r.ok.results));
console.log(`Kết quả: ${pass} đạt, ${fail} lỗi`); process.exit(fail ? 1 : 0);
