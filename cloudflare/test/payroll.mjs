// Lương: tính lương theo công, tăng ca, bảo hiểm (trần), thuế TNCN lũy tiến / khấu trừ 10%, khoản cộng-trừ, chốt; chỉ mức bảo mật 2.
// Dùng: node test/payroll.mjs <url> <adminToken>
const [url, token] = process.argv.slice(2);
let pass = 0, fail = 0; const t = (ok, msg, ev) => { ok ? pass++ : fail++; console.log((ok ? '  ✓ ' : '  ✗ ') + msg + (ev !== undefined && ev !== '' ? ' → ' + String(ev).slice(0, 260) : '')); };
const admin = async (a, b) => (await fetch(url + '/admin/' + a, { method: 'POST', headers: { 'content-type': 'application/json', 'x-admin-token': token }, body: JSON.stringify(b || {}) })).json();
const api = async (fn, ...args) => (await fetch(url + '/api/' + fn, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ args }) })).json();
const rowsOf = async n => { const s = (await admin('export')).ok.sheets.find(x => x.name === n); return s ? s.rows.map(r => Object.fromEntries(s.headers.map((h, i) => [h, r[i]]))) : []; };
const temp = (await admin('run', { fn: 'resetLocalAdminPassword' })).ok.temporaryPassword;
const A = (await api('loginLocal', { username: 'admin', password: temp })).ok.token;
const call = (fn, data, tok) => api(fn, Object.assign({ _sessionToken: tok || A }, data));
const ct = (code, no, type, base, extra) => call('saveEmployeeContract', Object.assign({ MA_NHAN_VIEN: code, SO_HOP_DONG: no, LOAI_HD: type, NGAY_KY: '01/01/2026', NGAY_HIEU_LUC: '01/01/2026', NGAY_HET_HAN: '31/12/2027', LUONG_CO_BAN: base }, extra || {}));
await ct('NV001', 'HĐ1', 'Xác định thời hạn', '10000000', { PHU_CAP: '1000000', LUONG_DONG_BHXH: '8000000' });
await ct('NV002', 'HĐ2', 'Thử việc', '6000000', { NGAY_HET_HAN: '28/02/2026' });
await ct('NV003', 'HĐ3', 'Hợp đồng thời vụ', '3000000');
await ct('NV004', 'HĐ4', 'Xác định thời hạn', '60000000', { LUONG_DONG_BHXH: '60000000' });
await call('updateEmployee', { _originalCode: 'NV005', HO_VA_TEN: 'Võ Minh Em', LOAI_HD: 'Xác định thời hạn', LUONG_CO_BAN: '7000000', LUONG_DONG_BHXH: '5000000' });
await call('saveAttendanceDay', { NGAY_CONG: '03/11/2026', items: [{ MA_NHAN_VIEN: 'NV001', TRANG_THAI: 'Vắng' }] });
await call('fillAttendanceMonth', { THANG: 11, NAM: 2026, NGAY_LAM_VIEC: '1,2,3,4,5,6' });
for (const [d, f, to] of [['05/11/2026', '18:00', '21:00'], ['08/11/2026', '08:00', '10:00']]) { const o = await call('saveOvertime', { MA_NHAN_VIEN: 'NV001', NGAY_TANG_CA: d, TU_GIO: f, DEN_GIO: to, LY_DO: 'x' }); await call('updateOvertimeStatus', { ID_TANG_CA: o.ok.id, TRANG_THAI: 'Đã duyệt' }); }
await call('buildTimesheet', { THANG: 11, NAM: 2026, NGAY_LAM_VIEC: '1,2,3,4,5,6', NGAY_LE: '20/11' });
const ts1 = (await rowsOf('CC_BANG_CONG_THANG')).find(x => x.MA_NHAN_VIEN === 'NV001');
t(Number(ts1.CONG_THUONG) === 23 && Number(ts1.NGAY_LE) === 1 && Number(ts1.TONG_CONG) === 24, 'bảng công: ngày lễ đã chấm "Đi làm" không bị đếm hai lần (23 thường + 1 lễ = 24)', JSON.stringify([ts1.CONG_THUONG, ts1.NGAY_LE, ts1.TONG_CONG]));
t(/chưa chốt/.test((await call('buildPayroll', { THANG: 11, NAM: 2026 })).err || ''), 'không lập lương khi bảng công chưa chốt');
await call('setTimesheetLock', { THANG: 11, NAM: 2026 });
t((await call('savePayrollAdjustments', { THANG: 11, NAM: 2026, items: [{ MA_NHAN_VIEN: 'NV001', THUONG: '500.000', TAM_UNG: '1000000', NGUOI_PHU_THUOC: '1', GHI_CHU: 'Thưởng doanh số' }] })).ok, 'nhập khoản cộng/trừ, người phụ thuộc');
let r = await call('buildPayroll', { THANG: 11, NAM: 2026 });
const pr = await rowsOf('BANG_LUONG'), p1 = pr.find(x => x.MA_NHAN_VIEN === 'NV001'), p2 = pr.find(x => x.MA_NHAN_VIEN === 'NV002'), p3 = pr.find(x => x.MA_NHAN_VIEN === 'NV003'), p4 = pr.find(x => x.MA_NHAN_VIEN === 'NV004');
const n = (row, k) => Number(row[k]);
t(r.ok && n(p1, 'LUONG_THEO_CONG') === 9600000 && n(p1, 'PHU_CAP_THEO_CONG') === 960000, 'NV001: 10tr × 24/25 = 9.600.000; phụ cấp 1tr × 24/25 = 960.000', JSON.stringify(p1 || r));
t(n(p1, 'GIO_TC_THUONG') === 3 && n(p1, 'GIO_TC_NGHI') === 2 && n(p1, 'TIEN_TANG_CA') === 425000 && n(p1, 'TANG_CA_MIEN_THUE') === 175000, 'tăng ca: 3 giờ ngày thường × 150% + 2 giờ Chủ nhật × 200% (đơn giá 50.000) = 425.000; phần miễn thuế 175.000');
t(n(p1, 'TONG_THU_NHAP') === 11485000 && n(p1, 'BHXH') === 640000 && n(p1, 'BHYT') === 120000 && n(p1, 'BHTN') === 80000, 'tổng thu nhập 11.485.000 (có thưởng 500.000); BH trên lương đóng 8tr: 640.000 + 120.000 + 80.000');
t(n(p1, 'GIAM_TRU_GIA_CANH') === 21700000 && n(p1, 'THUE_TNCN') === 0 && n(p1, 'THUC_LINH') === 9645000, 'giảm trừ 15,5tr + 6,2tr × 1; thuế 0; thực lĩnh = 11.485.000 − 840.000 − tạm ứng 1tr = 9.645.000', JSON.stringify([p1.GIAM_TRU_GIA_CANH, p1.THUE_TNCN, p1.THUC_LINH]));
t(n(p4, 'BHXH') === 3744000 && n(p4, 'BHYT') === 702000 && n(p4, 'BHTN') === 600000, 'NV004 lương đóng 60tr: BHXH/BHYT theo trần 46,8tr, BHTN theo trần riêng (99,2tr) → 3.744.000 / 702.000 / 600.000');
t(n(p4, 'THU_NHAP_TINH_THUE') === 39454000 && n(p4, 'THUE_TNCN') === 4390800, 'NV004: thu nhập tính thuế 39.454.000 → thuế 5 bậc = 500.000 + 2.000.000 + 1.890.800 = 4.390.800', JSON.stringify([p4.THU_NHAP_TINH_THUE, p4.THUE_TNCN]));
t(n(p2, 'TONG_BH') === 0 && n(p2, 'THUE_TNCN') === 0, 'NV002 thử việc: không trừ bảo hiểm, chưa tới ngưỡng thuế');
t(n(p3, 'TONG_BH') === 0 && n(p3, 'THUE_TNCN') === 300000 && /10%/.test(p3.GHI_CHU), 'NV003 thời vụ 3tr: khấu trừ 10% = 300.000, không bảo hiểm', p3.GHI_CHU);
const p5 = pr.find(x => x.MA_NHAN_VIEN === 'NV005');
t(p5 && n(p5, 'LUONG_DONG_BHXH') === 5000000 && n(p5, 'BHXH') === 400000 && n(p5, 'BHYT') === 75000 && n(p5, 'BHTN') === 50000, 'NV005 chưa có hợp đồng: bảo hiểm tính trên lương đóng BHXH ghi trong hồ sơ (5tr → 400.000 / 75.000 / 50.000)', p5 && JSON.stringify([p5.LUONG_DONG_BHXH, p5.BHXH, p5.BHYT, p5.BHTN]));
t(pr.filter(x => Number(x.THANG) === 11).length === 5, 'có dòng lương cho cả 5 người trong bảng công');
// quyền
const role = await api('saveSystemRole', { _sessionToken: A, isNew: true, TEN_VAI_TRO: 'Kế toán mức 1', CAP_BAO_MAT: 1 });
await api('saveSystemPermissions', { _sessionToken: A, items: [{ MA_VAI_TRO: role.ok.code, MA_CHUC_NANG: 'LUONG', XEM: 'Có', SUA: 'Có' }] });
const un = 'kt' + Date.now() % 1e5, acc = await api('saveSystemAccount', { _sessionToken: A, TEN_DANG_NHAP: un, MA_NHAN_VIEN: 'NV005', MA_VAI_TRO: role.ok.code }), K = (await api('loginLocal', { username: un, password: acc.ok.temporaryPassword })).ok.token;
const seen = (await api('getAppData', { _sessionToken: K, sheets: ['BANG_LUONG'] })).ok.BANG_LUONG;
t(seen.rows.length === 0 && /mức bảo mật 2/.test((await call('buildPayroll', { THANG: 11, NAM: 2026 }, K)).err || ''), 'mức bảo mật 1 (dù có quyền Lương): không thấy, không lập được bảng lương');
// chốt
t((await call('setPayrollLock', { THANG: 11, NAM: 2026 })).ok, 'chốt bảng lương');
t(/đã chốt/.test((await call('savePayrollAdjustments', { THANG: 11, NAM: 2026, items: [{ MA_NHAN_VIEN: 'NV001', THUONG: '1' }] })).err || '') && /đã chốt/.test((await call('buildPayroll', { THANG: 11, NAM: 2026 })).err || ''), 'đã chốt: không sửa khoản cộng/trừ, không lập lại');
t((await call('setPayrollLock', { THANG: 11, NAM: 2026, lock: false })).ok, 'Quản trị mở chốt');
// tham số
t(/không hợp lệ/.test((await call('savePayrollConfig', { config: { CONG_CO_DINH: 99 } })).err || ''), 'tham số sai bị chặn');
const cfg = (await call('getPayrollConfig', {})).ok.config; cfg.CHIA_CONG = 'codinh'; cfg.CONG_CO_DINH = 26;
t((await call('savePayrollConfig', { config: cfg })).ok, 'đổi tham số: chia công cố định 26');
await call('buildPayroll', { THANG: 11, NAM: 2026 });
t(Number((await rowsOf('BANG_LUONG')).find(x => x.MA_NHAN_VIEN === 'NV001').LUONG_THEO_CONG) === Math.round(10000000 * 24 / 26), 'lập lại theo 26 công: 10tr × 24/26');
console.log(`Kết quả: ${pass} đạt, ${fail} lỗi`); process.exit(fail ? 1 : 0);
