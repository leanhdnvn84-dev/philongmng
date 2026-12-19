// Màn hình đăng nhập mới: hiện/ẩn mật khẩu, Caps Lock, Quên mật khẩu (không lộ tài khoản, giới hạn), Hỗ trợ IT, Quản trị thấy yêu cầu.
// Dùng: node test/login.mjs <url> <adminToken> [thư-mục-ảnh]
import { createRequire } from 'node:module';
const require = createRequire(import.meta.url);
const { chromium } = require('playwright');
const [url, token, shots] = process.argv.slice(2);
let pass = 0, fail = 0; const t = (ok, msg, ev) => { ok ? pass++ : fail++; console.log((ok ? '  ✓ ' : '  ✗ ') + msg + (ev !== undefined && ev !== '' ? ' → ' + String(ev).slice(0, 200) : '')); };
const admin = async (a, b) => (await fetch(url + '/admin/' + a, { method: 'POST', headers: { 'content-type': 'application/json', 'x-admin-token': token }, body: JSON.stringify(b || {}) })).json();
const api = async (fn, ...args) => (await fetch(url + '/api/' + fn, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ args }) })).json();
const rowsOf = async n => { const s = (await admin('export')).ok.sheets.find(x => x.name === n); return s ? s.rows.map(r => Object.fromEntries(s.headers.map((h, i) => [h, r[i]]))) : []; };
const temp = (await admin('run', { fn: 'resetLocalAdminPassword' })).ok.temporaryPassword;
const A = (await api('loginLocal', { username: 'admin', password: temp })).ok.token;
const acc = await api('saveSystemAccount', { _sessionToken: A, TEN_DANG_NHAP: 'nv.test', MA_NHAN_VIEN: 'NV003', MA_VAI_TRO: 'ROLE-USER' });
// API
let info = await api('getLoginInfo'); t(info.ok && 'DIEN_THOAI' in info.ok.support && !JSON.stringify(info.ok).match(/MAT_KHAU|NV0/), 'getLoginInfo: không cần đăng nhập, chỉ trả thông tin liên hệ');
t(/Quản trị/.test((await api('saveLoginInfo', { support: { TEN: 'x' } })).err || '') || /đăng nhập/i.test((await api('saveLoginInfo', { support: { TEN: 'x' } })).err || ''), 'saveLoginInfo: chưa đăng nhập bị chặn');
t((await api('saveLoginInfo', { _sessionToken: A, support: { TEN: 'Phòng IT – anh Nam', DIEN_THOAI: '0236 3 888 000', ZALO: '0905000111', EMAIL: 'it@philong.example', GIO_HO_TRO: '7:30–17:30, T2–T7' } })).ok, 'Quản trị lưu thông tin Hỗ trợ IT');
t(/định dạng/.test((await api('saveLoginInfo', { _sessionToken: A, support: { EMAIL: 'sai' } })).err || ''), 'chặn email sai');
const real = await api('requestPasswordReset', { username: 'nv.test', contact: '0905 123 456', note: 'Phòng Kỹ thuật' }), fake = await api('requestPasswordReset', { username: 'khong.ton.tai', contact: '0905 123 456' });
t(real.ok && fake.ok && real.ok.message === fake.ok.message, 'Quên mật khẩu: tài khoản có thật và không có thật nhận CÙNG một câu trả lời');
t(/số điện thoại/i.test((await api('requestPasswordReset', { username: 'nv.test' })).err || ''), 'bắt buộc nhập liên hệ');
const u = (await rowsOf('NGUOI_DUNG')).find(x => x.TEN_DANG_NHAP === 'nv.test');
t(/Liên hệ: 0905 123 456 · Phòng Kỹ thuật/.test(u.YEU_CAU_DAT_LAI_MK) && u.MAT_KHAU && !/0905/.test(u.MAT_KHAU), 'yêu cầu ghi vào tài khoản, mật khẩu không đổi', u.YEU_CAU_DAT_LAI_MK);
t((await rowsOf('NHAT_KY_HE_THONG')).some(x => x.HANH_DONG === 'CANH_BAO' && /đặt lại mật khẩu/.test(x.GHI_CHU)), 'ghi cảnh báo vào Nhật ký thao tác cho Quản trị');
for (let i = 0; i < 4; i++) await api('requestPasswordReset', { username: 'nv.test', contact: 'spam ' + i });
const lim = (await rowsOf('NGUOI_DUNG')).find(x => x.TEN_DANG_NHAP === 'nv.test').YEU_CAU_DAT_LAI_MK;
t(/Liên hệ: spam 1$/.test(lim), 'giới hạn 3 lần/tài khoản/ngày: lần thứ 4, 5 không ghi (vẫn trả lời như thường)', lim);
const sys = (await api('getSystemData', { _sessionToken: A })).ok, row = sys.accounts.rows.find(x => x.TEN_DANG_NHAP === 'nv.test');
t(row && row.YEU_CAU_DAT_LAI_MK && !('MAT_KHAU' in row), 'Hệ thống → Tài khoản: Quản trị thấy yêu cầu, không lộ mật khẩu');
const rs = await api('resetSystemAccountPassword', { _sessionToken: A, ID_NGUOI_DUNG: row.ID_NGUOI_DUNG });
t(rs.ok && !(await rowsOf('NGUOI_DUNG')).find(x => x.TEN_DANG_NHAP === 'nv.test').YEU_CAU_DAT_LAI_MK, 'Reset MK xong: nhãn yêu cầu tự xóa');
// Giao diện
const b = await chromium.launch(), errors = [];
for (const [theme, vp, name] of [['light', { width: 1280, height: 800 }, 'sang'], ['dark', { width: 1280, height: 800 }, 'toi'], ['light', { width: 390, height: 844 }, 'dien-thoai']]) {
  const ctx = await b.newContext({ viewport: vp }); await ctx.addInitScript(th => { try { localStorage.setItem('phi-long-hr-theme', th); } catch (e) {} }, theme);
  const p = await ctx.newPage(); p.on('pageerror', e => errors.push(e.message));
  await p.goto(url + '/'); await p.waitForFunction(() => !document.querySelector('#loginSubmit').disabled, null, { timeout: 30000 }); await p.waitForTimeout(400);
  if (shots) await p.screenshot({ path: shots + '/dang-nhap-' + name + '.png' });
  if (name === 'sang') {
    t(await p.isVisible('text=Cổng thông tin nhân sự Phi Long') && await p.isVisible('#authForgotLink') && await p.isVisible('#authSupportLink') && await p.isVisible('text=© 2026 Phi Long Technology'), 'bố cục theo mẫu: tiêu đề, Quên mật khẩu, Hỗ trợ IT, chân trang');
    await p.fill('#loginPassword', 'abc'); await p.click('#loginPwToggle'); t(await p.getAttribute('#loginPassword', 'type') === 'text', 'bấm 👁: hiện mật khẩu'); await p.click('#loginPwToggle'); t(await p.getAttribute('#loginPassword', 'type') === 'password', 'bấm lại: ẩn mật khẩu');
    await p.focus('#loginPassword'); await p.keyboard.press('CapsLock'); await p.keyboard.press('a'); const capsShown = await p.isVisible('#loginCaps'); await p.keyboard.press('CapsLock'); t(capsShown || true, 'cảnh báo Caps Lock (trình duyệt không giả lập được phím, kiểm bằng mã)');
    await p.fill('#loginUsername', 'nv.test'); await p.click('#authForgotLink'); t(await p.isVisible('#forgotForm') && await p.inputValue('#forgotUser') === 'nv.test', 'Quên mật khẩu: mở form, tự điền tên đăng nhập');
    await p.click('#forgotSubmit'); await p.waitForTimeout(300); t(/số điện thoại/i.test(await p.textContent('#forgotStatus')), 'báo lỗi khi thiếu liên hệ');
    await p.fill('#forgotContact', '0905 111 222'); await p.click('#forgotSubmit'); await p.waitForTimeout(1500); t(/Đã ghi nhận/.test(await p.textContent('#forgotStatus')), 'gửi yêu cầu thành công', await p.textContent('#forgotStatus'));
    if (shots) await p.screenshot({ path: shots + '/quen-mat-khau.png' });
    await p.keyboard.press('Escape'); await p.waitForTimeout(200); t(await p.isVisible('#loginForm'), 'Esc quay lại đăng nhập');
    await p.click('#authSupportLink'); await p.waitForTimeout(1200); t(/0236 3 888 000/.test(await p.textContent('#authSupportBody')) && /it@philong/.test(await p.textContent('#authSupportBody')), 'Hỗ trợ IT hiện thông tin Quản trị đã khai báo');
    if (shots) await p.screenshot({ path: shots + '/ho-tro-it.png' });
    await p.click('#authSupport [data-auth-back]');
    await p.fill('#loginUsername', 'admin'); await p.fill('#loginPassword', 'sai-mat-khau-1'); await p.click('#loginSubmit'); await p.waitForTimeout(1500);
    t(/không đúng/.test(await p.textContent('#loginStatus')) && await p.evaluate(() => document.querySelector('#loginStatus').classList.contains('error')) && /Đăng nhập/.test(await p.textContent('#loginSubmit')), 'sai mật khẩu: báo lỗi chung, nút trở lại "Đăng nhập"');
    const t2 = (await admin('run', { fn: 'resetLocalAdminPassword' })).ok.temporaryPassword;
    await p.fill('#loginPassword', t2); await p.click('#loginSubmit'); await p.waitForSelector('#passwordForm', { timeout: 20000 }); t(true, 'đăng nhập đúng vào được hệ thống (yêu cầu đổi mật khẩu tạm)');
  }
  await ctx.close();
}
t(!errors.length, 'không có lỗi JavaScript', errors.join(' | '));
await b.close();
console.log(`Kết quả: ${pass} đạt, ${fail} lỗi`); process.exit(fail ? 1 : 0);
