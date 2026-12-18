// Đợt 5 – Hệ thống: phạm vi dữ liệu, chống leo quyền, đăng nhập, mật khẩu, sao lưu/khôi phục, lưu trữ nhật ký.
// Dùng: node test/system.mjs <url> <adminToken>  (Worker chạy với --test-scheduled)
const [url, token] = process.argv.slice(2);
let pass = 0, fail = 0; const t = (ok, msg, ev) => { ok ? pass++ : fail++; console.log((ok ? '  ✓ ' : '  ✗ ') + msg + (ev !== undefined && ev !== '' ? ' → ' + String(ev).slice(0, 170) : '')); };
const admin = async (a, b) => (await fetch(url + '/admin/' + a, { method: 'POST', headers: { 'content-type': 'application/json', 'x-admin-token': token }, body: JSON.stringify(b || {}) })).json();
const api = async (fn, ...args) => (await fetch(url + '/api/' + fn, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ args }) })).json();
const sheetOf = async n => (await admin('export')).ok.sheets.find(x => x.name === n);
const day = d => new Date(Date.now() + d * 86400000 + 7 * 3600000).toISOString().slice(0, 10);
const temp = (await admin('run', { fn: 'resetLocalAdminPassword' })).ok.temporaryPassword;
const A = (await api('loginLocal', { username: 'admin', password: temp })).ok.token;
const acct = async (u, role, emp) => { const r = await api('saveSystemAccount', { _sessionToken: A, TEN_DANG_NHAP: u, MA_NHAN_VIEN: emp, MA_VAI_TRO: role }); if (r.err) throw new Error(u + ': ' + r.err); return { id: r.ok.id, name: u, pw: r.ok.temporaryPassword }; };
const login = async a => (await api('loginLocal', { username: a.name, password: a.pw })).ok.token;
const sees = async (tok, sheet) => ((await api('getAppData', { _sessionToken: tok, sheets: [sheet] })).ok[sheet] || { rows: [] }).rows;

// Dữ liệu: đơn nghỉ của 4 người ở 3 phòng ban
for (const [emp, d] of [['NV001', 10], ['NV002', 12], ['NV003', 14], ['NV004', 16]]) await api('saveLeaveRequest', { _sessionToken: A, MA_NHAN_VIEN: emp, LOAI_NGHI: 'Nghỉ ốm đau', TU_NGAY: day(d), DEN_NGAY: day(d), LY_DO: 'Riêng tư ' + emp });

// --- Phạm vi dữ liệu
const roles = (await api('getSystemData', { _sessionToken: A })).ok;
const vt = await sheetOf('VAI_TRO'), si = vt.headers.indexOf('PHAM_VI_DU_LIEU'), ci = vt.headers.indexOf('MA_VAI_TRO');
t(si >= 0 && vt.rows.find(r => r[ci] === 'ROLE-USER')[si] === 'Bản thân' && vt.rows.find(r => r[ci] === 'ROLE-MANAGER')[si] === 'Toàn công ty', 'cột PHAM_VI_DU_LIEU được thêm, vai trò gốc giữ cách xem cũ', vt.rows.map(r => r[ci] + ':' + r[si]).join(' '));
const nv = await api('saveSystemRole', { _sessionToken: A, isNew: true, TEN_VAI_TRO: 'Nhân viên văn phòng', CAP_BAO_MAT: 0 });
await api('saveSystemPermissions', { _sessionToken: A, items: [{ MA_VAI_TRO: nv.ok.code, MA_CHUC_NANG: 'NGHI_PHEP', XEM: 'Có', THEM: 'Có' }, { MA_VAI_TRO: nv.ok.code, MA_CHUC_NANG: 'NHAN_SU', XEM: 'Có' }] });
const s1 = await login(await acct('vp' + Date.now() % 1e5, nv.ok.code, 'NV003'));
const l1 = await sees(s1, 'CC_NGHI_PHEP'), e1 = await sees(s1, 'DM_NHAN_VIEN');
t(l1.length === 1 && l1[0].MA_NHAN_VIEN === 'NV003' && e1.length === 1, 'SEC-06: vai trò tự tạo mặc định "Bản thân" – chỉ thấy dữ liệu của mình', l1.map(r => r.MA_NHAN_VIEN) + ' | ' + e1.length + ' NV');
const tp = await api('saveSystemRole', { _sessionToken: A, isNew: true, TEN_VAI_TRO: 'Trưởng phòng', CAP_BAO_MAT: 1, PHAM_VI_DU_LIEU: 'Phòng ban' });
await api('saveSystemPermissions', { _sessionToken: A, items: [{ MA_VAI_TRO: tp.ok.code, MA_CHUC_NANG: 'NGHI_PHEP', XEM: 'Có', THEM: 'Có', DUYET: 'Có' }, { MA_VAI_TRO: tp.ok.code, MA_CHUC_NANG: 'NHAN_SU', XEM: 'Có', SUA: 'Có', THEM: 'Có' }, { MA_VAI_TRO: tp.ok.code, MA_CHUC_NANG: 'BIEU_MAU', XEM: 'Có', THEM: 'Có' }] });
const s2 = await login(await acct('tp' + Date.now() % 1e5, tp.ok.code, 'NV002'));
const l2 = await sees(s2, 'CC_NGHI_PHEP'), e2 = await sees(s2, 'DM_NHAN_VIEN');
t(l2.map(r => r.MA_NHAN_VIEN).sort().join() === 'NV001,NV002' && e2.map(r => r.MA_NHAN_VIEN).sort().join() === 'NV001,NV002', 'phạm vi "Phòng ban" (PB01): thấy NV001, NV002 – không thấy phòng khác', l2.map(r => r.MA_NHAN_VIEN).join() + ' | ' + e2.map(r => r.MA_NHAN_VIEN).join());
t(/ngoài phạm vi/.test((await api('saveLeaveRequest', { _sessionToken: s2, MA_NHAN_VIEN: 'NV003', LOAI_NGHI: 'Nghỉ phép năm', TU_NGAY: day(30), DEN_NGAY: day(30) })).err || ''), 'Phòng ban: không gửi đơn cho nhân viên phòng khác');
const own1 = l2.find(r => r.MA_NHAN_VIEN === 'NV001'), other = (await sees(A, 'CC_NGHI_PHEP')).find(r => r.MA_NHAN_VIEN === 'NV003');
t((await api('updateLeaveRequestStatus', { _sessionToken: s2, ID_DON_NGHI: own1.ID_DON_NGHI, TRANG_THAI: 'Đã duyệt' })).ok, 'Phòng ban: duyệt đơn nhân viên cùng phòng');
t(/ngoài phạm vi/.test((await api('updateLeaveRequestStatus', { _sessionToken: s2, ID_DON_NGHI: other.ID_DON_NGHI, TRANG_THAI: 'Đã duyệt' })).err || ''), 'Phòng ban: không duyệt đơn phòng khác');
t(/ngoài phạm vi/.test((await api('updateEmployee', { _sessionToken: s2, _originalCode: 'NV003', HO_VA_TEN: 'X' })).err || ''), 'Phòng ban: không sửa hồ sơ phòng khác');
t(/ngoài phạm vi/.test((await api('updateEmployee', { _sessionToken: s2, _originalCode: 'NV001', HO_VA_TEN: 'Nguyễn Văn An', MA_PHONG_BAN: 'PB02' })).err || ''), 'Phòng ban: không chuyển nhân viên sang phòng khác');
t(/phòng ban của mình/.test((await api('saveEmployee', { _sessionToken: s2, HO_VA_TEN: 'Người mới', MA_PHONG_BAN: 'PB03' })).err || '') && (await api('saveEmployee', { _sessionToken: s2, HO_VA_TEN: 'Người mới', MA_PHONG_BAN: 'PB01' })).ok, 'Phòng ban: chỉ thêm nhân viên vào phòng mình');
t(/ngoài phạm vi/.test((await api('saveFormRequest', { _sessionToken: s2, ID_BIEU_MAU: 'FM_VAN_BAN_TU_DO', MA_NHAN_VIEN: 'NV004', DU_LIEU_MAU_JSON: '{}' })).err || ''), 'Phòng ban: không lập phiếu đứng tên nhân viên phòng khác');
// đổi phạm vi có hiệu lực ngay
await api('saveSystemRole', { _sessionToken: A, MA_VAI_TRO: tp.ok.code, TEN_VAI_TRO: 'Trưởng phòng', CAP_BAO_MAT: 1, PHAM_VI_DU_LIEU: 'Toàn công ty', TRANG_THAI: 'Đang hoạt động' });
t((await sees(s2, 'CC_NGHI_PHEP')).length === 4, 'đổi phạm vi sang Toàn công ty: có hiệu lực ngay, không cần đăng nhập lại', (await sees(s2, 'CC_NGHI_PHEP')).length + ' đơn');
// SEC-07: ROLE-USER không gắn nhân viên
const nu = await acct('nolink' + Date.now() % 1e5, 'ROLE-USER', 'NV005');
const ex = await sheetOf('NGUOI_DUNG'), ui = ex.headers.indexOf('TEN_DANG_NHAP'), mi = ex.headers.indexOf('MA_NHAN_VIEN');
ex.rows.forEach(r => { if (r[ui] === nu.name) r[mi] = ''; }); await admin('import', { sheets: [ex] });
const s3 = await login(nu);
t((await sees(s3, 'DM_NHAN_VIEN')).length === 0 && (await sees(s3, 'CC_NGHI_PHEP')).length === 0, 'SEC-07: tài khoản không gắn nhân viên không thấy dữ liệu nhân viên nào');

// --- SEC-13: chống leo quyền
await api('saveSystemPermissions', { _sessionToken: A, items: [{ MA_VAI_TRO: 'ROLE-IT', MA_CHUC_NANG: 'HE_THONG', XEM: 'Có', THEM: 'Có', SUA: 'Có' }] });
const it = await login(await acct('kt' + Date.now() % 1e5, 'ROLE-IT', 'NV004'));
const mgr = await acct('ql' + Date.now() % 1e5, 'ROLE-MANAGER', 'NV002'), usr = await acct('nv' + Date.now() % 1e5, 'ROLE-USER', 'NV001');
t(/mức xem dữ liệu nhạy cảm cao hơn/.test((await api('resetSystemAccountPassword', { _sessionToken: it, ID_NGUOI_DUNG: mgr.id })).err || ''), 'SEC-13: Kỹ thuật không reset mật khẩu tài khoản Quản lý');
t((await api('resetSystemAccountPassword', { _sessionToken: it, ID_NGUOI_DUNG: usr.id })).ok, 'Kỹ thuật vẫn reset được tài khoản Người sử dụng');
t(/cao hơn/.test((await api('updateSystemAccount', { _sessionToken: it, ID_NGUOI_DUNG: usr.id, MA_VAI_TRO: 'ROLE-MANAGER' })).err || ''), 'SEC-13: Kỹ thuật không nâng tài khoản lên vai trò Quản lý');
t(/cao hơn|rộng hơn/.test((await api('saveSystemAccount', { _sessionToken: it, TEN_DANG_NHAP: 'moi' + Date.now() % 1e5, MA_NHAN_VIEN: 'NV005', MA_VAI_TRO: 'ROLE-MANAGER' })).err || ''), 'SEC-13: Kỹ thuật không tạo tài khoản vai trò Quản lý');

// --- Đăng nhập & mật khẩu
const m1 = (await api('loginLocal', { username: 'khong-co-ai', password: 'x' })).err;
const m2 = (await api('loginLocal', { username: usr.name, password: 'sai-mat-khau' })).err;
for (let i = 0; i < 5; i++) await api('loginLocal', { username: mgr.name, password: 'sai' + i });
const m3 = (await api('loginLocal', { username: mgr.name, password: mgr.pw })).err;
t(m1 === m2 && m2 === m3 && m3, 'SEC-15: cùng một thông báo cho tài khoản không tồn tại / sai mật khẩu / đang bị khóa', m3);
const log = await sheetOf('NHAT_KY_HE_THONG'), hi = log.headers.indexOf('HANH_DONG');
t(log.rows.some(r => r[hi] === 'CANH_BAO'), 'SEC-14: ghi cảnh báo vào Nhật ký thao tác khi tài khoản bị khóa');
const us = await login({ name: usr.name, pw: (await api('resetSystemAccountPassword', { _sessionToken: A, ID_NGUOI_DUNG: usr.id })).ok.temporaryPassword });
const weak = async np => (await api('changeLocalPassword', { _sessionToken: us, currentPassword: 'x', newPassword: np })).err || '';
t(/10 ký tự/.test(await weak('aaaaaaaa')), 'SEC-16: từ chối mật khẩu dưới 10 ký tự');
t(/chữ và số/.test(await weak('abcdefghijk')), 'SEC-16: từ chối mật khẩu không có số');
t(/tên đăng nhập/.test(await weak(usr.name + '2026x')), 'SEC-16: từ chối mật khẩu chứa tên đăng nhập');
t(/dễ đoán/.test(await weak('Password1')) || /10 ký tự/.test(await weak('Password1')), 'SEC-16: từ chối mật khẩu phổ biến');
// --- Sao lưu / khôi phục
const bk = await fetch(url + '/__scheduled?cron=' + encodeURIComponent('0 19 * * *')); await new Promise(r => setTimeout(r, 1500));
const list = (await admin('backups')).ok;
t(bk.status === 200 && list.length >= 1 && /hang-ngay\.json\.gz$/.test(list[0].key), 'sao lưu hằng ngày (02:00) lên R2', list[0] && list[0].key + ' · ' + list[0].size + ' byte');
const added = await api('saveEmployee', { _sessionToken: A, HO_VA_TEN: 'Sẽ bị khôi phục mất', MA_PHONG_BAN: 'PB01' });
t(/confirm/.test((await admin('restore', { key: list[0].key })).err || ''), 'khôi phục bắt buộc xác nhận');
const rs = await admin('restore', { key: list[0].key, confirm: 'KHOI PHUC' });
const after = (await sheetOf('DM_NHAN_VIEN')).rows.map(r => r[1]);
t(rs.ok && !after.includes(added.ok.code) && /truoc-khoi-phuc/.test(rs.ok.safetyBackup), 'khôi phục: dữ liệu về đúng bản sao lưu, tự sao lưu trạng thái trước đó', rs.err || rs.ok.safetyBackup);
t((await api('getSessionContext', A)).err, 'khôi phục: mọi phiên đăng nhập bị hủy (đăng nhập lại)');
// --- Lưu trữ nhật ký (ngày 1 hằng tháng)
const lg = await sheetOf('NHAT_KY_HE_THONG'), ti = lg.headers.indexOf('THOI_GIAN');
const old = lg.headers.map((h, i) => i === ti ? '01/01/2026 08:00:00' : h === 'ID_NHAT_KY' ? 'SYS_CU' : h === 'HANH_DONG' ? 'SUA' : '');
lg.rows.unshift(old); await admin('import', { sheets: [lg] });
await fetch(url + '/__scheduled?cron=' + encodeURIComponent('30 1 1 * *')); await new Promise(r => setTimeout(r, 1500));
const arch = await sheetOf('NHAT_KY_LUU_TRU'), now = await sheetOf('NHAT_KY_HE_THONG');
t(arch && arch.rows.some(r => r.includes('SYS_CU')) && !now.rows.some(r => r.includes('SYS_CU')), 'lưu trữ nhật ký cũ hơn 90 ngày (lịch ngày 1 hằng tháng)');
console.log('Kết quả: ' + pass + ' đạt, ' + fail + ' lỗi');
process.exit(fail ? 1 : 0);
