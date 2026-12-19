// Bước 3 – Hợp đồng lao động: lưu HĐ/phụ lục, kiểm tra hợp lệ, đồng bộ hồ sơ, ẩn lương theo mức bảo mật, phạm vi dữ liệu, thư nhắc hạn.
// Dùng: node test/contracts.mjs <url> <adminToken>  (Worker chạy với --test-scheduled)
const [url, token] = process.argv.slice(2);
let pass = 0, fail = 0; const t = (ok, msg, ev) => { ok ? pass++ : fail++; console.log((ok ? '  ✓ ' : '  ✗ ') + msg + (ev !== undefined && ev !== '' ? ' → ' + String(ev).slice(0, 170) : '')); };
const admin = async (a, b) => (await fetch(url + '/admin/' + a, { method: 'POST', headers: { 'content-type': 'application/json', 'x-admin-token': token }, body: JSON.stringify(b || {}) })).json();
const api = async (fn, ...args) => (await fetch(url + '/api/' + fn, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ args }) })).json();
const rowsOf = async n => { const s = (await admin('export')).ok.sheets.find(x => x.name === n); return s ? s.rows.map(r => Object.fromEntries(s.headers.map((h, i) => [h, r[i]]))) : []; };
const dmy = d => { const x = new Date(Date.now() + 7 * 3600000 + d * 86400000); return [x.getUTCDate(), x.getUTCMonth() + 1, x.getUTCFullYear()].map((v, i) => i < 2 ? String(v).padStart(2, '0') : v).join('/'); };
const temp = (await admin('run', { fn: 'resetLocalAdminPassword' })).ok.temporaryPassword;
const A = (await api('loginLocal', { username: 'admin', password: temp })).ok.token;
const save = (tok, data) => api('saveEmployeeContract', Object.assign({ _sessionToken: tok }, data));

let r = await save(A, { MA_NHAN_VIEN: 'NV001', SO_HOP_DONG: '01/2025/HĐLĐ', LOAI_HD: 'Xác định thời hạn', NGAY_KY: '01/01/2025', NGAY_HIEU_LUC: '01/01/2025', NGAY_HET_HAN: dmy(30), LUONG_CO_BAN: '8.500.000', LUONG_DONG_BHXH: '6000000', PHU_CAP: '500000' });
t(r.ok && r.ok.synced.join() === 'LOAI_HD,LUONG_CO_BAN,LUONG_DONG_BHXH', 'thêm HĐ: lưu được, đồng bộ loại HĐ + lương + lương đóng BHXH sang hồ sơ', JSON.stringify(r));
const nv1 = (await rowsOf('DM_NHAN_VIEN')).find(x => x.MA_NHAN_VIEN === 'NV001');
t((!('LOAI_HD' in nv1) || nv1.LOAI_HD === 'Xác định thời hạn') && String(nv1.LUONG_CO_BAN).replace(/\D/g, '') === '8500000' && String(nv1.LUONG_DONG_BHXH).replace(/\D/g, '') === '6000000', 'hồ sơ NV001 có loại HĐ, lương và lương đóng BHXH mới', nv1.LOAI_HD + ' ' + nv1.LUONG_CO_BAN + ' ' + nv1.LUONG_DONG_BHXH);
t((await rowsOf('LICH_SU_CONG_VIEC')).some(x => x.MA_NHAN_VIEN === 'NV001' && /hợp đồng số 01\/2025/.test(x.GHI_CHU)), 'lương đổi → ghi lịch sử công việc kèm số HĐ');
t(/đã được dùng/.test((await save(A, { MA_NHAN_VIEN: 'NV002', SO_HOP_DONG: '01/2025/hđlđ', LOAI_HD: 'Thử việc', NGAY_KY: '01/01/2026', NGAY_HIEU_LUC: '01/01/2026', NGAY_HET_HAN: '01/03/2026' })).err || ''), 'chặn trùng số hợp đồng');
t(/phải sau/.test((await save(A, { MA_NHAN_VIEN: 'NV002', SO_HOP_DONG: 'X1', LOAI_HD: 'Thử việc', NGAY_KY: '01/01/2026', NGAY_HIEU_LUC: '01/03/2026', NGAY_HET_HAN: '01/01/2026' })).err || ''), 'chặn ngày hết hạn trước ngày hiệu lực');
t(/ngày hết hạn/i.test((await save(A, { MA_NHAN_VIEN: 'NV002', SO_HOP_DONG: 'X2', LOAI_HD: 'Thử việc', NGAY_KY: '01/01/2026', NGAY_HIEU_LUC: '01/01/2026' })).err || ''), 'HĐ có thời hạn bắt buộc ngày hết hạn');
t(/không tồn tại|không hợp lệ/.test((await save(A, { MA_NHAN_VIEN: 'NV002', SO_HOP_DONG: 'X3', LOAI_HD: 'Thử việc', NGAY_KY: '31/02/2026', NGAY_HIEU_LUC: '01/01/2026', NGAY_HET_HAN: '01/03/2026' })).err || ''), 'chặn ngày không tồn tại (31/02)');
r = await save(A, { MA_NHAN_VIEN: 'NV002', SO_HOP_DONG: 'KXĐ-02', LOAI_HD: 'Không xác định thời hạn', NGAY_KY: '01/06/2020', NGAY_HIEU_LUC: '01/06/2020', NGAY_HET_HAN: '01/01/2030' });
t(r.ok && !(await rowsOf('HOP_DONG_LAO_DONG')).find(x => x.SO_HOP_DONG === 'KXĐ-02').NGAY_HET_HAN, 'HĐ không xác định thời hạn: bỏ ngày hết hạn');
t(/hợp đồng gốc/.test((await save(A, { MA_NHAN_VIEN: 'NV001', SO_HOP_DONG: 'PL-01', LA_PHU_LUC: 'Có', SO_HD_GOC: 'KXĐ-02', NGAY_KY: '01/02/2025', NGAY_HIEU_LUC: '01/02/2025' })).err || ''), 'phụ lục: chặn gắn vào HĐ của người khác');
r = await save(A, { MA_NHAN_VIEN: 'NV001', SO_HOP_DONG: 'PL-01', LA_PHU_LUC: 'Có', SO_HD_GOC: '01/2025/HĐLĐ', NGAY_KY: '01/02/2025', NGAY_HIEU_LUC: '01/02/2025', NOI_DUNG_PHU_LUC: 'Tăng phụ cấp' });
t(r.ok && r.ok.synced.length === 0, 'phụ lục: lưu được, không đổi hồ sơ', JSON.stringify(r));
const id1 = (await rowsOf('HOP_DONG_LAO_DONG')).find(x => x.SO_HOP_DONG === '01/2025/HĐLĐ').ID_HOP_DONG;
r = await save(A, { ID_HOP_DONG: id1, MA_NHAN_VIEN: 'NV001', SO_HOP_DONG: '01/2025/HĐLĐ', LOAI_HD: 'Xác định thời hạn', NGAY_KY: '01/01/2025', NGAY_HIEU_LUC: '01/01/2025', NGAY_HET_HAN: dmy(30), GHI_CHU: '=1+1', LUONG_CO_BAN: '8500000' });
const c1 = (await rowsOf('HOP_DONG_LAO_DONG')).find(x => x.ID_HOP_DONG === id1);
t(r.ok && c1.GHI_CHU === '=1+1' && (await rowsOf('HOP_DONG_LAO_DONG')).length === 3, 'sửa HĐ: cập nhật tại chỗ, ghi chú "=…" lưu dạng chữ', c1.GHI_CHU);
// mức bảo mật
const mk = async (name, level, scope, emp) => { const role = await api('saveSystemRole', { _sessionToken: A, isNew: true, TEN_VAI_TRO: name, CAP_BAO_MAT: level, PHAM_VI_DU_LIEU: scope }); await api('saveSystemPermissions', { _sessionToken: A, items: [{ MA_VAI_TRO: role.ok.code, MA_CHUC_NANG: 'NHAN_SU', XEM: 'Có', THEM: 'Có', SUA: 'Có' }, { MA_VAI_TRO: role.ok.code, MA_CHUC_NANG: 'TONG_QUAN', XEM: 'Có' }] }); const u = 'ct' + level + Date.now() % 1e5, acc = await api('saveSystemAccount', { _sessionToken: A, TEN_DANG_NHAP: u, MA_NHAN_VIEN: emp, MA_VAI_TRO: role.ok.code }); return (await api('loginLocal', { username: u, password: acc.ok.temporaryPassword })).ok.token; };
const L1 = await mk('HC mức 1', 1, 'Toàn công ty', 'NV003'), L0 = await mk('NV mức 0', 0, 'Toàn công ty', 'NV004'), D1 = await mk('TP mức 1', 1, 'Phòng ban', 'NV003');
const see = async tok => ((await api('getAppData', { _sessionToken: tok, sheets: ['HOP_DONG_LAO_DONG'] })).ok.HOP_DONG_LAO_DONG || { rows: [] }).rows;
const s1 = await see(L1), s0 = await see(L0), sd = await see(D1), sa = await see(A);
t(sa.length === 3 && sa.some(x => x.LUONG_CO_BAN), 'mức 2 (Quản trị): thấy đủ, có lương');
t(s1.length === 3 && s1.every(x => !('LUONG_CO_BAN' in x) && !('PHU_CAP' in x) && !('LUONG_DONG_BHXH' in x)), 'mức 1: thấy hợp đồng nhưng không có lương/phụ cấp', JSON.stringify(s1[0] || {}).slice(0, 120));
t(s0.length === 0, 'mức 0: không thấy hợp đồng');
t(sd.length === 0, 'phạm vi Phòng ban (PB02): không thấy HĐ của NV001/NV002 (PB01)', sd.map(x => x.MA_NHAN_VIEN).join());
t(/ngoài phạm vi/.test((await save(D1, { MA_NHAN_VIEN: 'NV001', SO_HOP_DONG: 'Y1', LOAI_HD: 'Thử việc', NGAY_KY: '01/01/2026', NGAY_HIEU_LUC: '01/01/2026', NGAY_HET_HAN: '01/03/2026' })).err || ''), 'phạm vi Phòng ban: không thêm HĐ cho phòng khác');
t(/không có quyền/.test((await save(L0, { MA_NHAN_VIEN: 'NV004', SO_HOP_DONG: 'Y2', LOAI_HD: 'Thử việc', NGAY_KY: '01/01/2026', NGAY_HIEU_LUC: '01/01/2026', NGAY_HET_HAN: '01/03/2026' })).err || ''), 'mức 0: không ghi được hợp đồng');
r = await save(L1, { MA_NHAN_VIEN: 'NV003', SO_HOP_DONG: 'TV-03', LOAI_HD: 'Thử việc', NGAY_KY: '01/12/2026', NGAY_HIEU_LUC: '01/12/2026', NGAY_HET_HAN: '31/01/2027', LUONG_CO_BAN: '99000000' });
const tv = (await rowsOf('HOP_DONG_LAO_DONG')).find(x => x.SO_HOP_DONG === 'TV-03'), nv3 = (await rowsOf('DM_NHAN_VIEN')).find(x => x.MA_NHAN_VIEN === 'NV003');
t(r.ok && !tv.LUONG_CO_BAN && String(nv3.LUONG_CO_BAN || '').replace(/\D/g, '') !== '99000000', 'mức 1 gửi kèm lương: lương bị bỏ qua, không ghi vào HĐ lẫn hồ sơ', tv.LUONG_CO_BAN + ' / ' + nv3.LUONG_CO_BAN);
// nhắc hạn: NV001 còn đúng 30 ngày
const before = (await admin('outbox')).ok.length;
await fetch(url + '/__scheduled?cron=' + encodeURIComponent('0 1 * * *')); await new Promise(r => setTimeout(r, 2000));
const box = (await admin('outbox')).ok, mail = box.find(m => /hợp đồng lao động sắp hết hạn/.test(m.subject || ''));
t(mail && /^\[PHI LONG HR\] 1 hợp đồng/.test(mail.subject) && /cuong\.le@/.test(mail.recipients) && !/dung\.pham@/.test(mail.recipients), 'lịch 08:00: 1 thư tổng hợp (HĐ NV001 còn 30 ngày) gửi người có quyền sửa nhân sự mức ≥1, không gửi mức 0', mail ? mail.subject + ' → ' + mail.recipients : box.slice(0, 4).map(m => m.subject).join(' | '));
await fetch(url + '/__scheduled?cron=' + encodeURIComponent('0 1 * * *')); await new Promise(r => setTimeout(r, 1500));
t((await admin('outbox')).ok.filter(m => /hợp đồng lao động sắp hết hạn/.test(m.subject || '')).length === 1, 'chạy lại trong ngày: không gửi trùng');
console.log(`Kết quả: ${pass} đạt, ${fail} lỗi`); process.exit(fail ? 1 : 0);
