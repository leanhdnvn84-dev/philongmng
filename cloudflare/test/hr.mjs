// Đợt 2 – kiểm thử phân hệ Nhân sự trên Worker. Dùng: node test/hr.mjs <url> <adminToken>
// Cần Worker chạy với DRIVE_PHOTO_URL trỏ tới máy chủ ảnh giả http://127.0.0.1:8799/img?id={id} (test tự bật).
import http from 'node:http';
const [url, token] = process.argv.slice(2);
let pass = 0, fail = 0; const t = (ok, msg, ev) => { ok ? pass++ : fail++; console.log((ok ? '  ✓ ' : '  ✗ ') + msg + (ev !== undefined && ev !== '' ? ' → ' + String(ev).slice(0, 170) : '')); };
const admin = async (a, b) => (await fetch(url + '/admin/' + a, { method: 'POST', headers: { 'content-type': 'application/json', 'x-admin-token': token }, body: JSON.stringify(b || {}) })).json();
async function api(fn, ...args) { const r = await fetch(url + '/api/' + fn, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ args }) }); const d = await r.json(); d.cookie = (r.headers.get('set-cookie') || '').split(';')[0]; return d; }
const sheet = async name => { const s = (await admin('export')).ok.sheets.find(x => x.name === name); return s ? s.rows.map(r => Object.fromEntries(s.headers.map((h, i) => [h, r[i] || '']))) : []; };
// JPEG 1×1 hợp lệ
const JPG = Buffer.from('/9j/4AAQSkZJRgABAQEASABIAAD/2wBDAP//////////////////////////////////////////////////////////////////////////////////////wgALCAABAAEBAREA/8QAFBABAAAAAAAAAAAAAAAAAAAAAP/aAAgBAQABPxA=', 'base64');
const srv = http.createServer((q, s) => { if (q.url.includes('id=GONE')) { s.writeHead(404, { 'content-type': 'text/html' }); return s.end('no'); } s.writeHead(200, { 'content-type': 'image/jpeg' }); s.end(JPG); }).listen(8799);

const temp = (await admin('run', { fn: 'resetLocalAdminPassword' })).ok.temporaryPassword;
const A = (await api('loginLocal', { username: 'admin', password: temp })).ok.token;
const mk = async (u, role, emp) => {
  // Dùng lại tài khoản đã có (một nhân viên không có 2 tài khoản cùng vai trò): đặt lại mật khẩu tạm.
  let r = await api('saveSystemAccount', { _sessionToken: A, TEN_DANG_NHAP: u + (Date.now() % 100000), MA_NHAN_VIEN: emp, MA_VAI_TRO: role }), name, pw;
  const dup = /tài khoản "([^"]+)"/.exec(r.err || '');
  if (dup) { const x = await api('resetSystemAccountPassword', { _sessionToken: A, ID_NGUOI_DUNG: dup[1] }); if (x.err) throw new Error(x.err); name = dup[1]; pw = x.ok.temporaryPassword; }
  else if (r.err) throw new Error(r.err); else { name = r.ok.username; pw = r.ok.temporaryPassword; }
  const l = await api('loginLocal', { username: name, password: pw }); if (l.err) throw new Error(l.err);
  return { tok: l.ok.token, cookie: l.cookie, name };
};
const M = await mk('ql', 'ROLE-MANAGER', 'NV002'), U = await mk('nv', 'ROLE-USER', 'NV001'), IT = await mk('kt', 'ROLE-IT', 'NV003');
t(M.tok && U.tok && IT.tok, 'tạo tài khoản Quản lý / Người sử dụng / Kỹ thuật');

// Thêm / sửa nhân viên
const add = await api('saveEmployee', { _sessionToken: A, HO_VA_TEN: 'Đặng Thị Giang', MA_PHONG_BAN: 'PB01', MA_CHUC_VU: 'CV01', SO_DIEN_THOAI: '+84 905 000 111', DIA_CHI: '=HYPERLINK("https://example.com","x")', NGAY_SINH: '1996-04-30', EMAIL: 'giang@philong.example', TRANG_THAI: 'Thử việc' });
t(add.ok && /^NV\d+$/.test(add.ok.code), 'thêm nhân viên, tự cấp mã', add.err || add.ok.code);
const code = add.ok && add.ok.code; let emp = (await sheet('DM_NHAN_VIEN')).find(r => r.MA_NHAN_VIEN === code) || {};
t(emp.SO_DIEN_THOAI === '+84 905 000 111' && emp.DIA_CHI.startsWith('=HYPERLINK'), 'số điện thoại "+84…" và chuỗi "=…" lưu nguyên văn dạng chữ', emp.SO_DIEN_THOAI + ' | ' + emp.DIA_CHI);
t(emp.NGAY_SINH === '30/04/1996', 'ngày sinh lưu dd/MM/yyyy', emp.NGAY_SINH);
const upd = await api('updateEmployee', { _sessionToken: M.tok, _originalCode: code, HO_VA_TEN: 'Đặng Thị Giang', MA_PHONG_BAN: 'PB02', TRANG_THAI: 'Đang hoạt động' });
t(upd.ok, 'Quản lý sửa hồ sơ (chuyển phòng ban)', upd.err);
const hist = (await sheet('LICH_SU_CONG_VIEC')).filter(r => r.MA_NHAN_VIEN === code);
t(hist.some(r => /Điều chuyển phòng ban/.test(r.LOAI_BIEN_DONG) && r.MA_PHONG_BAN_CU === 'PB01' && r.MA_PHONG_BAN_MOI === 'PB02'), 'tự ghi lịch sử công việc khi đổi phòng ban', hist.map(r => r.LOAI_BIEN_DONG).join(', '));
t((await api('updateEmployee', { _sessionToken: U.tok, _originalCode: code, HO_VA_TEN: 'X' })).err, 'Người sử dụng không sửa được hồ sơ');
for (const [bad, msg] of [[{ SO_DIEN_THOAI: 'abc123' }, 'số điện thoại có chữ'], [{ SO_DIEN_THOAI: '0905' }, 'số điện thoại quá ngắn'], [{ NGAY_SINH: '2099-01-01' }, 'ngày sinh ở tương lai'], [{ EMAIL: 'khong-phai-email' }, 'email sai định dạng']]) {
  const r = await api('saveEmployee', Object.assign({ _sessionToken: A, HO_VA_TEN: 'Kiểm Tra Sai', MA_PHONG_BAN: 'PB01' }, bad));
  t(r.err && !r.ok, 'máy chủ chặn ' + msg, r.err);
}
const keepPhone = await api('updateEmployee', { _sessionToken: A, _originalCode: 'NV003', HO_VA_TEN: 'Lê Hoàng Cường', SO_DIEN_THOAI: (await sheet('DM_NHAN_VIEN')).find(r => r.MA_NHAN_VIEN === 'NV003').SO_DIEN_THOAI });
t(keepPhone.ok, 'không chặn khi giữ nguyên số điện thoại cũ', keepPhone.err);
// Nhập Excel
const imp = await api('importEmployees', { _sessionToken: A, items: [{ line: 2, data: { HO_VA_TEN: 'Nhập Một', MA_PHONG_BAN: 'PB03' } }, { line: 3, data: { HO_VA_TEN: 'Nhập Hai', MA_PHONG_BAN: 'PB_SAI' } }] });
t(imp.ok && imp.ok.results[0].ok && !imp.ok.results[1].ok, 'nhập Excel: dòng đúng được thêm, dòng sai mã phòng ban báo lỗi riêng', imp.ok && imp.ok.results[1].error);
// Ảnh: tải lên R2
const up = await api('uploadEmployeePhoto', { _sessionToken: M.tok, MA_NHAN_VIEN: code, TYPE: 'image/jpeg', DATA: JPG.toString('base64') });
t(up.ok && /^f_[0-9a-f]{32}$/.test(up.ok.id), 'tải ảnh đại diện lên (lưu R2)', up.err || up.ok.id);
emp = (await sheet('DM_NHAN_VIEN')).find(r => r.MA_NHAN_VIEN === code) || {};
t(emp.ANH_DAI_DIEN === up.ok.id, 'hồ sơ gắn mã ảnh mới');
const img = await fetch(url + '/files/' + up.ok.id, { headers: { cookie: M.cookie } });
t(img.status === 200 && img.headers.get('content-type') === 'image/jpeg', 'mở ảnh qua /files khi đã đăng nhập', img.status);
t((await fetch(url + '/files/' + up.ok.id)).status === 401, 'mở ảnh khi chưa đăng nhập bị chặn');
t((await api('uploadEmployeePhoto', { _sessionToken: M.tok, MA_NHAN_VIEN: code, TYPE: 'image/jpeg', DATA: Buffer.from('<html>').toString('base64') })).err, 'từ chối tệp không phải ảnh');
t((await api('uploadEmployeePhoto', { _sessionToken: U.tok, MA_NHAN_VIEN: 'NV001', TYPE: 'image/jpeg', DATA: JPG.toString('base64') })).err, 'Người sử dụng không đổi được ảnh (cần quyền SỬA)');
// SEC-03: chỉ trả ảnh đang là ảnh đại diện của nhân viên được xem
const pd = await api('getEmployeePhotoData', { _sessionToken: M.tok, id: up.ok.id });
t(String(pd.ok).startsWith('data:image/jpeg;base64,'), 'Quản lý lấy ảnh đại diện (thiệp sinh nhật)');
const f = await api('saveFormRequest', { _sessionToken: A, ID_BIEU_MAU: 'FM_VAN_BAN_TU_DO', TIEU_DE: 'Văn bản riêng', DU_LIEU_MAU_JSON: JSON.stringify({ free: { mode: 'blank', html: '' } }), FREE_HTML: '<p>bí mật</p>' });
const freeId = JSON.parse((await sheet('PHIEU_BIEU_MAU')).find(r => r.ID_PHIEU === f.ok.id).DU_LIEU_MAU_JSON).free.file;
t((await api('getEmployeePhotoData', { _sessionToken: M.tok, id: freeId })).ok === '', 'SEC-03: không đọc được tệp không phải ảnh đại diện');
t((await api('getEmployeePhotoData', { _sessionToken: U.tok, id: up.ok.id })).ok === '', 'SEC-03: Người sử dụng không lấy ảnh của người khác');
// SEC-12
t((await api('getEmployeeByKey', 'NV003', U.tok)).err, 'SEC-12: Người sử dụng không đọc hồ sơ người khác qua getEmployeeByKey');
t((await api('getEmployeeByKey', 'NV001', U.tok)).ok, 'Người sử dụng đọc được hồ sơ của mình');
// Điều chuyển
t(/phòng ban/i.test((await api('saveTransferProposal', { _sessionToken: M.tok, MA_NHAN_VIEN: 'NV004', MA_PHONG_BAN: 'PB_SAI' })).err || ''), 'đề xuất điều chuyển: kiểm tra mã phòng ban');
const tp = await api('saveTransferProposal', { _sessionToken: M.tok, MA_NHAN_VIEN: 'NV004', MA_PHONG_BAN: 'PB02', MA_CHUC_VU: 'CV03', NGAY_HIEU_LUC: '2027-01-01', SO_QUYET_DINH: '=1+1', GHI_CHU_LICH_SU: 'Điều chuyển hỗ trợ dự án' });
const tr = (await sheet('LICH_SU_CONG_VIEC')).find(r => r.MA_NHAN_VIEN === 'NV004' && r.LOAI_BIEN_DONG === 'Đề xuất điều chuyển');
t(tp.ok && tr && tr.TRANG_THAI === 'Chờ duyệt' && tr.SO_QUYET_DINH === '=1+1' && tr.NGAY_HIEU_LUC.startsWith('01/01/2027'), 'đề xuất điều chuyển lưu đúng (số QĐ dạng chữ, ngày hiệu lực)', tp.err || (tr && tr.SO_QUYET_DINH + ' / ' + tr.NGAY_HIEU_LUC));
// Sổ lao động
const sl = await api('saveLaborRegister', { _sessionToken: M.tok, code: 'NV004', TRINH_DO_CHUYEN_MON: 'Đại học', BAC_KY_NANG_NGHE: 'Bậc 3' });
const gl = await api('getLaborRegister', { _sessionToken: M.tok, code: 'NV004' });
t(sl.ok && JSON.stringify(gl.ok).includes('Bậc 3'), 'sổ quản lý lao động: lưu và đọc lại', sl.err || gl.err);
// Văn bản nhân sự
t(/ban hành/.test((await api('issueHrDocuments', { _sessionToken: IT.tok, kind: 'terminate', signDate: '2026-12-18', docs: [{ codes: ['NV005'], names: 'X', payload: {} }] })).err || ''), 'BIZ-06: tài khoản Kỹ thuật không cấp số quyết định');
const raise = await api('issueHrDocuments', { _sessionToken: A, kind: 'raise', signDate: '2026-12-18', effectiveDate: '2027-01-01', writeBack: true, docs: [{ codes: ['NV004'], names: 'Phạm Thu Dung', payload: {} }], salaries: [{ code: 'NV004', salary: '15.000.000' }] });
emp = (await sheet('DM_NHAN_VIEN')).find(r => r.MA_NHAN_VIEN === 'NV004') || {};
t(raise.ok && /^\d+\/2026\/QĐ-PL$/.test(raise.ok.numbers[0]) && emp.LUONG_CO_BAN === '15000000' && raise.ok.applied.salaries === 1, 'QĐ nâng lương: cấp số + ghi lương mới', raise.err || raise.ok.numbers[0] + ' · lương ' + emp.LUONG_CO_BAN);
// Lương đóng BHXH: lưu dạng số, ẩn cùng mức với lương cơ bản, không tạo lịch sử "Cập nhật lương"
const histBefore = (await sheet('LICH_SU_CONG_VIEC')).filter(r => r.MA_NHAN_VIEN === 'NV004').length;
const ins = await api('updateEmployee', { _sessionToken: A, _originalCode: 'NV004', HO_VA_TEN: 'Phạm Thu Dung', LUONG_DONG_BHXH: '5.310.000' });
emp = (await sheet('DM_NHAN_VIEN')).find(r => r.MA_NHAN_VIEN === 'NV004') || {};
t(ins.ok && String(emp.LUONG_DONG_BHXH) === '5310000' && emp.LUONG_CO_BAN === '15000000', 'lưu lương đóng BHXH (bỏ dấu chấm), không đổi lương cơ bản', ins.err || emp.LUONG_DONG_BHXH);
t((await sheet('LICH_SU_CONG_VIEC')).filter(r => r.MA_NHAN_VIEN === 'NV004').length === histBefore, 'đổi lương đóng BHXH không ghi lịch sử "Cập nhật lương"');
const seen = tok => api('getAppData', { _sessionToken: tok, sheets: ['DM_NHAN_VIEN'] }).then(r => ((r.ok && r.ok.DM_NHAN_VIEN && r.ok.DM_NHAN_VIEN.rows) || []).find(x => x.MA_NHAN_VIEN === 'NV004') || {});
const [sa, sm] = [await seen(A), await seen(M.tok)];
t(String(sa.LUONG_DONG_BHXH).replace(/\D/g, '') === '5310000' && !!sm.LUONG_CO_BAN === !!sm.LUONG_DONG_BHXH, 'Quản trị thấy lương đóng BHXH; tài khoản khác thấy/ẩn cùng mức với lương cơ bản', JSON.stringify([sm.LUONG_CO_BAN || '(ẩn)', sm.LUONG_DONG_BHXH || '(ẩn)']));
const two = await Promise.all([1, 2].map(() => api('issueHrDocuments', { _sessionToken: A, kind: 'unpaid', signDate: '2026-12-18', docs: [{ codes: ['NV003'], names: 'Lê Hoàng Cường', payload: {} }] })));
const nums = two.map(r => r.ok && r.ok.numbers[0]);
t(nums[0] && nums[1] && nums[0] !== nums[1], 'cấp số đồng thời không trùng số', nums.join(' / '));
const term = await api('issueHrDocuments', { _sessionToken: A, kind: 'terminate', signDate: '2026-12-18', writeBack: true, termination: { code: 'NV001', endDate: '2026-12-31', reason: 'Hết hợp đồng' }, docs: [{ codes: ['NV001'], names: 'Nguyễn Văn An', payload: {} }] });
emp = (await sheet('DM_NHAN_VIEN')).find(r => r.MA_NHAN_VIEN === 'NV001') || {};
t(term.ok && emp.TRANG_THAI === 'Nghỉ việc' && term.ok.applied.lockedAccounts >= 1, 'QĐ chấm dứt HĐLĐ: chuyển Nghỉ việc + khóa tài khoản', term.err || emp.TRANG_THAI + ' · khóa ' + (term.ok && term.ok.applied.lockedAccounts));
t((await api('getSessionContext', U.tok)).err, 'phiên của nhân viên nghỉ việc bị hủy ngay');
// Chuyển ảnh cũ từ Drive
const exp = (await admin('export')).ok.sheets.find(s => s.name === 'DM_NHAN_VIEN'), ci = exp.headers.indexOf('ANH_DAI_DIEN'), ki = exp.headers.indexOf('MA_NHAN_VIEN');
exp.rows.forEach(r => { while (r.length <= ci) r.push(''); if (r[ki] === 'NV002') r[ci] = 'https://drive.google.com/file/d/1AbCdEfGhIjKlMnOpQrStUvWxYz012345/view'; if (r[ki] === 'NV003') r[ci] = 'GONE_1234567890abcdefghij'; });
await admin('import', { sheets: [exp] });
const mig = await admin('migrate-photos', {});
emp = (await sheet('DM_NHAN_VIEN'));
const nv2 = emp.find(r => r.MA_NHAN_VIEN === 'NV002').ANH_DAI_DIEN;
t(mig.ok && mig.ok.moved === 1 && /^f_/.test(nv2) && mig.ok.failed.length === 1, 'chuyển ảnh cũ Drive → R2 (ảnh lỗi được báo riêng, không dừng)', JSON.stringify(mig.ok || mig.err));
t((await admin('migrate-photos', {})).ok.moved === 0, 'chạy lại không chuyển trùng');
srv.close();
console.log('Kết quả: ' + pass + ' đạt, ' + fail + ' lỗi');
process.exit(fail ? 1 : 0);
