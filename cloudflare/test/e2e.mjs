// Kiểm thử đầu-cuối trên một bản Worker (cục bộ hoặc thử nghiệm). Dùng: node test/e2e.mjs <url> <adminToken> [thư mục ảnh]
import { createRequire } from 'node:module';
const require = createRequire(import.meta.url);
const { chromium } = require('playwright');
const [url, token, shots] = process.argv.slice(2);
let pass = 0, fail = 0; const t = (ok, msg, ev) => { ok ? pass++ : fail++; console.log((ok ? '  ✓ ' : '  ✗ ') + msg + (ev !== undefined ? ' → ' + String(ev).slice(0, 160) : '')); };
async function admin(action, body) { const r = await fetch(url + '/admin/' + action, { method: 'POST', headers: { 'content-type': 'application/json', 'x-admin-token': token }, body: JSON.stringify(body || {}) }); return r.json(); }
async function api(fn, ...args) { const r = await fetch(url + '/api/' + fn, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ args }) }); return r.json(); }

const temp = (await admin('run', { fn: 'resetLocalAdminPassword' })).ok.temporaryPassword;
t(!!temp, 'cài lại mật khẩu tạm admin qua /admin (không lộ ra giao diện)');
t((await fetch(url + '/admin/stats', { method: 'POST', headers: { 'x-admin-token': 'sai' } })).status === 403, '/admin từ chối khóa sai');
t((await api('setupLocalAuth')).err !== undefined, 'hàm cài đặt bị chặn khi gọi từ trình duyệt', (await api('setupLocalAuth')).err);
t((await api('khongTonTai')).err !== undefined && (await api('formTemplateById_')).err !== undefined, 'không gọi được hàm nội bộ (_) / hàm lạ');

const b = await chromium.launch(), ctx = await b.newContext({ viewport: { width: 1440, height: 860 } }), p = await ctx.newPage();
const errors = []; p.on('pageerror', e => errors.push(e.message)); p.on('console', m => { if (m.type() === 'error') errors.push(m.text()); });
const t0 = Date.now(); await p.goto(url + '/'); await p.waitForSelector('#loginForm input[type=password]');
t(true, 'tải trang đăng nhập', (Date.now() - t0) + ' ms');
await p.fill('#loginForm input[name=username], #loginForm input[autocomplete=username]', 'admin').catch(async () => { await p.locator('#loginForm input').first().fill('admin'); });
await p.fill('#loginForm input[type=password]', temp); const t1 = Date.now(); await p.click('#loginForm [type=submit]');
await p.waitForSelector('#passwordForm', { timeout: 20000 }); t(true, 'đăng nhập + yêu cầu đổi mật khẩu', (Date.now() - t1) + ' ms');
if (await p.$('#birthdayPopup.open')) { await p.keyboard.press('Escape'); }
const NEW = 'Thu-nghiem-' + Math.random().toString(36).slice(2, 10) + '!A1';
await p.fill('#passwordForm [name=currentPassword]', temp); await p.fill('#passwordForm [name=newPassword]', NEW); await p.fill('#passwordForm [name=confirmPassword]', NEW);
await p.evaluate(() => document.querySelector('#passwordForm [type=submit]').click()); await p.waitForTimeout(2500);
const relog = await api('loginLocal', { username: 'admin', password: NEW });
t(!(await p.isVisible('#passwordForm')) && relog.ok && relog.ok.token, 'đổi mật khẩu thành công (đăng nhập lại bằng mật khẩu mới)', relog.err);
if (relog.ok) await api('logoutLocal', relog.ok.token);
if (await p.$('#birthdayPopup.open')) await p.keyboard.press('Escape');
const cookies = await ctx.cookies(); const ck = cookies.find(c => c.name === 'plhr_session');
t(ck && ck.httpOnly && ck.secure, 'cookie phiên HttpOnly + Secure (dùng mở tệp)');
const items = await p.evaluate(() => Array.from(document.querySelectorAll('.nav [data-view]')).map(b => ({ v: b.dataset.view, l: b.dataset.pageLabel || '' })));
const seen = new Set(); let n = 0;
for (const it of items) { const k = it.v + '|' + it.l; if (seen.has(k)) continue; seen.add(k);
  await p.evaluate(({ v, l }) => { const b = Array.from(document.querySelectorAll('.nav [data-view]')).find(x => x.dataset.view === v && (x.dataset.pageLabel || '') === l); b.click(); document.body.click(); }, it);
  await p.waitForTimeout(700); n++;
  if (shots) await p.screenshot({ path: shots + '/' + String(n).padStart(2, '0') + '-' + it.v + '.png' });
}
t(n >= 34 && errors.length === 0, 'mở ' + n + ' màn hình, lỗi console', errors.slice(0, 3).join(' | ') || 0);
t(!(await p.evaluate(() => window.__xss)), 'dữ liệu chứa mã HTML không bị thực thi');
// Ghi dữ liệu qua đúng đường giao diện dùng
const tok = await p.evaluate(() => sessionStorage.getItem('phi-long-hr-session') || localStorage.getItem('phi-long-hr-session'));
const dd = new Date(Date.UTC(2027, 0, 1) + Math.floor(Math.random() * 3000) * 3 * 86400000), iso = dd.toISOString().slice(0, 10), vn = iso.slice(8, 10) + '/' + iso.slice(5, 7) + '/' + iso.slice(0, 4);
const leave = await api('saveLeaveRequest', { _sessionToken: tok, MA_NHAN_VIEN: 'NV002', LOAI_NGHI: 'Nghỉ phép năm', TU_NGAY: iso, DEN_NGAY: iso, LY_DO: '=IMPORTXML("https://example.com","//a")' });
t(leave.ok && leave.ok.id, 'tạo đơn nghỉ', leave.err);
const exp = await admin('export'); const cc = exp.ok.sheets.find(s => s.name === 'CC_NGHI_PHEP'), h = cc.headers;
const lr = cc.rows.find(r => r[h.indexOf('ID_DON_NGHI')] === leave.ok.id);
t(lr && lr[h.indexOf('TU_NGAY')] === vn && /^\d{2}\/\d{2}\/\d{4} \d{2}:\d{2}$/.test(lr[h.indexOf('NGAY_TAO')]), 'ngày lưu đúng định dạng dd/MM/yyyy (giờ Việt Nam)', lr && lr[h.indexOf('TU_NGAY')] + ' / ' + lr[h.indexOf('NGAY_TAO')]);
const nowVN = new Date(Date.now() + 7 * 3600000).toISOString().slice(11, 13);
t(lr && lr[h.indexOf('NGAY_TAO')].slice(11, 13) === nowVN, 'giờ tạo theo múi giờ Việt Nam', lr && lr[h.indexOf('NGAY_TAO')]);
t(lr && lr[h.indexOf('LY_DO')].startsWith('=IMPORTXML'), 'chuỗi "=..." lưu nguyên văn dạng chữ (không còn là công thức)');
// Ghi đồng thời: 12 phiếu cùng lúc
const before = (await admin('stats')).ok.find(s => s.name === 'PHIEU_BIEU_MAU').n;
const results = await Promise.all(Array.from({ length: 12 }, (_, i) => api('saveFormRequest', { _sessionToken: tok, ID_BIEU_MAU: 'FM_VAN_BAN_TU_DO', TIEU_DE: 'Song song ' + i, DU_LIEU_MAU_JSON: '{}' })));
const after = (await admin('stats')).ok.find(s => s.name === 'PHIEU_BIEU_MAU').n;
t(results.every(r => r.ok && r.ok.id) && after - before === 12, '12 lần lưu phiếu đồng thời → đủ 12 dòng, không ghi đè', (after - before) + ' dòng; lỗi: ' + results.filter(r => r.err).map(r => r.err).slice(0, 2).join(' | '));
// Lưu PDF → R2 → mở bằng cookie phiên
const pdf = Buffer.from('%PDF-1.4\n% thử nghiệm\n').toString('base64');
const saved = await api('saveFormPdf', { _sessionToken: tok, ID_PHIEU: results[0].ok.id, PDF: pdf });
t(saved.ok && /^\/files\/f_/.test(saved.ok.url), 'lưu PDF vào R2', saved.err || saved.ok.url);
const r1 = await p.evaluate(async u => { const r = await fetch(u); return [r.status, r.headers.get('content-type'), (await r.text()).slice(0, 8)]; }, saved.ok.url);
t(r1[0] === 200 && r1[1] === 'application/pdf' && r1[2] === '%PDF-1.4', 'mở PDF khi đã đăng nhập', r1.join(' '));
const r2 = await fetch(url + saved.ok.url); t(r2.status === 401, 'mở PDF khi chưa đăng nhập bị chặn', r2.status);
// Văn bản soạn tự do lưu R2 rồi đọc lại
const html = '<p>Xin chào <b>Cloudflare</b></p>';
const free = await api('saveFormRequest', { _sessionToken: tok, ID_BIEU_MAU: 'FM_VAN_BAN_TU_DO', TIEU_DE: 'Soạn tự do', DU_LIEU_MAU_JSON: JSON.stringify({ free: { mode: 'blank', html: '' } }), FREE_HTML: html });
const back = free.ok && await api('getFormFreeHtml', { _sessionToken: tok, ID_PHIEU: free.ok.id });
t(back && back.ok && back.ok.html === html, 'văn bản soạn tự do: lưu R2 và đọc lại', back && (back.err || back.ok.html));
// Đăng xuất
await api('logoutLocal', tok); t((await api('getSessionContext', tok)).err !== undefined, 'đăng xuất hủy phiên');
// Khóa sau 5 lần sai vẫn hoạt động (ghi nhận khi ném lỗi)
for (let i = 0; i < 5; i++) await api('loginLocal', { username: 'admin', password: 'sai' + i });
const locked = await api('loginLocal', { username: 'admin', password: NEW });
t(/khóa/i.test(locked.err || ''), 'nhập sai 5 lần → tài khoản bị khóa tạm (ghi đúng khi có lỗi)', locked.err);
await admin('run', { fn: 'resetLocalAdminPassword' });
await b.close();
console.log('Kết quả: ' + pass + ' đạt, ' + fail + ' lỗi');
process.exit(fail ? 1 : 0);
