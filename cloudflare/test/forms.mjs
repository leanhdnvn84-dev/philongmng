// Đợt 3 – kiểm thử phân hệ Biểu mẫu trên Worker. Dùng: node test/forms.mjs <url> <adminToken>
// Worker phải chạy với --test-scheduled (thử lịch nhắc hạn qua /__scheduled).
import { writeFileSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
const [url, token] = process.argv.slice(2);
let pass = 0, fail = 0; const t = (ok, msg, ev) => { ok ? pass++ : fail++; console.log((ok ? '  ✓ ' : '  ✗ ') + msg + (ev !== undefined && ev !== '' ? ' → ' + String(ev).slice(0, 170) : '')); };
const admin = async (a, b) => (await fetch(url + '/admin/' + a, { method: 'POST', headers: { 'content-type': 'application/json', 'x-admin-token': token }, body: JSON.stringify(b || {}) })).json();
async function api(fn, ...args) { const r = await fetch(url + '/api/' + fn, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ args }) }); const d = await r.json(); d.cookie = (r.headers.get('set-cookie') || '').split(';')[0]; return d; }
const sheetOf = async name => (await admin('export')).ok.sheets.find(x => x.name === name);
const rowsOf = async name => { const s = await sheetOf(name); return s ? s.rows.map(r => Object.fromEntries(s.headers.map((h, i) => [h, r[i] || '']))) : []; };
const iso = d => new Date(Date.now() + d * 86400000 + 7 * 3600000).toISOString().slice(0, 10);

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
const U = await mk('nv', 'ROLE-USER', 'NV001'), M = await mk('ql', 'ROLE-MANAGER', 'NV002');

// Danh mục
const cat = await api('getAppData', { _sessionToken: U.tok, sheets: ['DM_BIEU_MAU', 'DM_DIEU_KHOAN', 'DM_CONG_TY', 'PHIEU_BIEU_MAU'] });
const active = cat.ok.DM_BIEU_MAU.rows.filter(r => !/ngừng/i.test(r.TRANG_THAI || ''));
t(active.length >= 289 && cat.ok.DM_DIEU_KHOAN.rows.length > 100 && cat.ok.DM_CONG_TY.rows.length > 5, 'danh mục: mẫu đang dùng / điều khoản / thông tin công ty', active.length + ' / ' + cat.ok.DM_DIEU_KHOAN.rows.length + ' / ' + cat.ok.DM_CONG_TY.rows.length);
// Lập phiếu
const save = (tok, extra) => api('saveFormRequest', Object.assign({ _sessionToken: tok, ID_BIEU_MAU: 'FM_VAN_BAN_TU_DO', TIEU_DE: 'Phiếu', DU_LIEU_MAU_JSON: '{}' }, extra));
const u1 = await save(U.tok, { TIEU_DE: 'Đơn của tôi', MA_NHAN_VIEN: 'NV001' }), u2 = await save(U.tok, { TIEU_DE: '=HYPERLINK("https://example.com","x")' });
t(u1.ok && u2.ok, 'Người sử dụng lập phiếu cho mình và phiếu không gắn nhân viên', u1.err || u2.err);
t(/chính mình/.test((await save(U.tok, { MA_NHAN_VIEN: 'NV003' })).err || ''), 'SEC-11: không lập phiếu đứng tên người khác');
const m1 = await save(M.tok, { TIEU_DE: 'Phiếu của quản lý', MA_NHAN_VIEN: 'NV002' });
const mine = (await api('getAppData', { _sessionToken: U.tok, sheets: ['PHIEU_BIEU_MAU'] })).ok.PHIEU_BIEU_MAU.rows.map(r => r.ID_PHIEU);
t(mine.includes(u1.ok.id) && mine.includes(u2.ok.id) && !mine.includes(m1.ok.id), 'BIZ-05: Người sử dụng thấy đủ phiếu mình lập, không thấy phiếu người khác', mine.length + ' phiếu');
t((await rowsOf('PHIEU_BIEU_MAU')).find(r => r.ID_PHIEU === u2.ok.id).TIEU_DE.startsWith('=HYPERLINK'), 'tiêu đề "=…" lưu nguyên văn dạng chữ');
// Văn bản soạn tự do
const goodHtml = '<p style="text-align:center"><b>QUYẾT ĐỊNH</b></p><table class="free-table"><tbody><tr><td colspan="2" style="border:1px solid #000">Ô &lt;img&gt;</td></tr></tbody></table><span class="free-logo"></span><div class="pg-break" contenteditable="false"></div>';
const fr = (tok, html, emp) => save(tok, { TIEU_DE: 'Soạn tự do', MA_NHAN_VIEN: emp || '', DU_LIEU_MAU_JSON: JSON.stringify({ free: { mode: 'blank', html: '' } }), FREE_HTML: html });
const g1 = await fr(U.tok, goodHtml);
t(g1.ok, 'văn bản hợp lệ (bảng, căn lề, logo, ngắt trang) được lưu', g1.err);
for (const bad of ['<img src=x onerror=alert(1)>', '<p onclick="alert(1)">x</p>', '<a href="javascript:alert(1)">x</a>', '<svg><script>alert(1)</script></svg>', '<p style="background:url(https://evil.example/x)">x</p>', '<iframe srcdoc="x"></iframe>'])
  t(/không được phép/.test((await fr(U.tok, bad)).err || ''), 'SEC-22: máy chủ từ chối ' + bad.slice(0, 34));
const sheetJson = JSON.stringify({ rows: 2, cols: 2, cells: { '0_0': { v: '<img src=x> chỉ là chữ' } } });
t((await save(U.tok, { DU_LIEU_MAU_JSON: JSON.stringify({ free: { mode: 'sheet', sheet: {} } }), FREE_HTML: sheetJson })).ok, 'bảng tính tự do (JSON) không bị chặn nhầm');
t((await api('getFormFreeHtml', { _sessionToken: U.tok, ID_PHIEU: g1.ok.id })).ok.html === goodHtml, 'đọc lại văn bản của mình từ R2');
const gm = await fr(M.tok, '<p>Bí mật quản lý</p>', 'NV002');
t(/không có quyền/.test((await api('getFormFreeHtml', { _sessionToken: U.tok, ID_PHIEU: gm.ok.id })).err || ''), 'không đọc được văn bản của người khác');
// PDF
const pdf = Buffer.from('%PDF-1.4\n% PHI LONG\n').toString('base64');
t(/Chỉ người lập/.test((await api('saveFormPdf', { _sessionToken: U.tok, ID_PHIEU: m1.ok.id, PDF: pdf })).err || ''), 'SEC-09: không lưu PDF lên phiếu của người khác');
const p1 = await api('saveFormPdf', { _sessionToken: U.tok, ID_PHIEU: u1.ok.id, PDF: pdf });
const p2 = await api('saveFormPdf', { _sessionToken: M.tok, ID_PHIEU: u1.ok.id, PDF: pdf });
t(p1.ok && p2.ok, 'người lập và người có quyền duyệt lưu được PDF', p1.err || p2.err);
const open = await fetch(url + p1.ok.url, { headers: { cookie: U.cookie } });
t(open.status === 200 && open.headers.get('content-type') === 'application/pdf', 'mở PDF đã lưu', open.status);
t(/không phải PDF/.test((await api('saveFormPdf', { _sessionToken: U.tok, ID_PHIEU: u1.ok.id, PDF: Buffer.from('<html>').toString('base64') })).err || ''), 'từ chối tệp không phải PDF');
// Trạng thái phiếu (phiếu cũ ở trạng thái Nháp / Chờ duyệt)
const fs = await sheetOf('PHIEU_BIEU_MAU'), ci = fs.headers.indexOf('TRANG_THAI'), ii = fs.headers.indexOf('ID_PHIEU');
const m2 = await save(M.tok, { TIEU_DE: 'Phiếu chờ duyệt' });
const fs2 = await sheetOf('PHIEU_BIEU_MAU'); fs2.rows.forEach(r => { if (r[ii] === m1.ok.id) r[ci] = 'Nháp'; if (r[ii] === m2.ok.id) r[ci] = 'Chờ duyệt'; });
await admin('import', { sheets: [fs2] });
t(/Chỉ người lập/.test((await api('updateFormRequestStatus', { _sessionToken: U.tok, ID_PHIEU: m1.ok.id, TRANG_THAI: 'Đã hủy' })).err || ''), 'SEC-10: không hủy phiếu của người khác');
t((await api('updateFormRequestStatus', { _sessionToken: M.tok, ID_PHIEU: m1.ok.id, TRANG_THAI: 'Đã hủy', LY_DO: 'Lập nhầm' })).ok, 'người lập hủy phiếu của mình');
t(/tự duyệt/.test((await api('updateFormRequestStatus', { _sessionToken: M.tok, ID_PHIEU: m2.ok.id, TRANG_THAI: 'Đã duyệt' })).err || ''), 'không tự duyệt phiếu mình lập');
t((await api('updateFormRequestStatus', { _sessionToken: A, ID_PHIEU: m2.ok.id, TRANG_THAI: 'Đã duyệt' })).ok, 'Quản trị duyệt phiếu');
// Nhắc hạn (cron 08:00) → thư lưu vào hộp chờ gửi
const exp = await save(U.tok, { TIEU_DE: 'Hợp đồng sắp hết hạn', SO_VAN_BAN: '', DU_LIEU_MAU_JSON: JSON.stringify({ fields: { expiryDate: iso(3), docNumber: '12/HĐ' } }) });
const before = (await admin('outbox')).ok.length;
const cron = await fetch(url + '/__scheduled?cron=' + encodeURIComponent('0 1 * * *'));
await new Promise(r => setTimeout(r, 1500));
const box = (await admin('outbox')).ok;
const row = (await rowsOf('PHIEU_BIEU_MAU')).find(r => r.ID_PHIEU === exp.ok.id) || {};
t(cron.status === 200 && box.length > before && /Nhắc hạn: Hợp đồng sắp hết hạn/.test(box[0].subject) && row.DA_NHAC_HAN, 'lịch 08:00: nhắc hạn → thư vào hộp chờ gửi, đánh dấu đã nhắc', (box[0] && box[0].subject + ' → ' + box[0].recipients) + ' | ' + row.DA_NHAC_HAN);
await fetch(url + '/__scheduled?cron=' + encodeURIComponent('0 1 * * *')); await new Promise(r => setTimeout(r, 1500));
t((await admin('outbox')).ok.length === box.length, 'chạy lại trong ngày không nhắc trùng');
// Chuyển tệp Drive cũ (văn bản soạn tự do + PDF) sang R2
const legacy = await save(M.tok, { TIEU_DE: 'Phiếu cũ trên Drive' });
const fs3 = await sheetOf('PHIEU_BIEU_MAU'), ji = fs3.headers.indexOf('DU_LIEU_MAU_JSON'), li = fs3.headers.indexOf('LINK_PDF');
const FREE = 'AbCdEfGhIjKlMnOpQrStUvWx1', PDFID = 'ZyXwVuTsRqPoNmLkJiHgFeDc9';
fs3.rows.forEach(r => { if (r[ii] === legacy.ok.id) { while (r.length <= Math.max(ji, li)) r.push(''); r[ji] = JSON.stringify({ free: { mode: 'blank', file: FREE } }); r[li] = 'https://drive.google.com/file/d/' + PDFID + '/view?usp=drivesdk'; } });
await admin('import', { sheets: [fs3] });
const f = '/tmp/claude-0/-home-user-philongmng/45ea7c1a-3b85-59c2-8e77-0ac73b137c37/scratchpad/tep-bieu-mau.json';
writeFileSync(f, JSON.stringify({ files: [{ driveId: FREE, phieu: legacy.ok.id, kind: 'free', name: 'cu.html', mime: 'text/html', base64: Buffer.from('<p>Văn bản cũ</p>').toString('base64') }, { driveId: PDFID, phieu: legacy.ok.id, kind: 'pdf', name: 'cu.pdf', mime: 'application/pdf', base64: pdf }] }));
const out1 = execFileSync('node', ['scripts/import-files.mjs', url, token, f]).toString();
const lr = (await rowsOf('PHIEU_BIEU_MAU')).find(r => r.ID_PHIEU === legacy.ok.id);
const back = await api('getFormFreeHtml', { _sessionToken: M.tok, ID_PHIEU: legacy.ok.id });
t(/Đã lưu 2/.test(out1) && back.ok && back.ok.html === '<p>Văn bản cũ</p>' && /^\/files\/f_/.test(lr.LINK_PDF), 'chuyển văn bản + PDF cũ từ Drive sang R2, sửa liên kết trong phiếu', out1.trim().split('\n').slice(-2).join(' | '));
const out2 = execFileSync('node', ['scripts/import-files.mjs', url, token, f]).toString();
t(/bỏ qua \(đã có\) 2/.test(out2), 'nhập lại không tạo bản trùng');
console.log('Kết quả: ' + pass + ' đạt, ' + fail + ' lỗi');
process.exit(fail ? 1 : 0);
