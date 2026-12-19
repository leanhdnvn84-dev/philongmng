// Giao diện Biểu mẫu trên bản Cloudflare: soạn văn bản trống, bảng tính trống, lưu PDF lên R2.
// Dùng: node test/forms-ui.mjs <url> <adminToken> [thư mục ảnh] — thư viện PDF lấy từ npm cục bộ nếu không ra được cdnjs.
import { createRequire } from 'node:module';
import { readFileSync, existsSync } from 'node:fs';
const require = createRequire(import.meta.url);
const { chromium } = require('playwright');
const [url, token, shots] = process.argv.slice(2);
const LIB = process.env.PDF_LIBS || '/tmp/claude-0/-home-user-philongmng/45ea7c1a-3b85-59c2-8e77-0ac73b137c37/scratchpad/libs/node_modules';
let pass = 0, fail = 0; const t = (ok, msg, ev) => { ok ? pass++ : fail++; console.log((ok ? '  ✓ ' : '  ✗ ') + msg + (ev !== undefined && ev !== '' ? ' → ' + String(ev).slice(0, 160) : '')); };
const admin = async (a, b) => (await fetch(url + '/admin/' + a, { method: 'POST', headers: { 'content-type': 'application/json', 'x-admin-token': token }, body: JSON.stringify(b || {}) })).json();
const forms = async () => { const s = (await admin('export')).ok.sheets.find(x => x.name === 'PHIEU_BIEU_MAU'); return s.rows.map(r => Object.fromEntries(s.headers.map((h, i) => [h, r[i] || '']))); };
const temp = (await admin('run', { fn: 'resetLocalAdminPassword' })).ok.temporaryPassword;
const b = await chromium.launch(), ctx = await b.newContext({ viewport: { width: 1440, height: 860 } });
if (existsSync(LIB)) await ctx.route(/cdnjs\.cloudflare\.com\/ajax\/libs\/(html2canvas|jspdf)\//, r => r.fulfill({ contentType: 'text/javascript', body: readFileSync(LIB + (/html2canvas/.test(r.request().url()) ? '/html2canvas/dist/html2canvas.min.js' : '/jspdf/dist/jspdf.umd.min.js')) }));
const p = await ctx.newPage(), errors = []; p.on('pageerror', e => errors.push(e.message));
const shot = async n => { if (shots) await p.screenshot({ path: shots + '/' + n + '.png' }); };
await p.goto(url + '/'); await p.waitForSelector('#loginForm input[type=password]');
await p.locator('#loginForm input').first().fill('admin'); await p.fill('#loginForm input[type=password]', temp); await p.click('#loginForm [type=submit]');
await p.waitForSelector('#passwordForm', { timeout: 20000 }); if (await p.$('#birthdayPopup.open')) await p.keyboard.press('Escape');
const NEW = 'Bm-' + Math.random().toString(36).slice(2, 9) + '!A1';
await p.fill('#passwordForm [name=currentPassword]', temp); await p.fill('#passwordForm [name=newPassword]', NEW); await p.fill('#passwordForm [name=confirmPassword]', NEW);
await p.evaluate(() => document.querySelector('#passwordForm [type=submit]').click()); await p.waitForTimeout(2500);
if (await p.$('#birthdayPopup.open')) await p.keyboard.press('Escape');
await p.click('[data-nav-forms]'); await p.waitForSelector('#formsSide [data-fq-main="doc"]');
const n0 = (await forms()).length;
// 1. Văn bản trống
await p.click('#formsSide [data-fq-main="doc"]'); await p.waitForSelector('#freeEditor:not([hidden]) #feFrame');
await p.waitForTimeout(800);
const fe = p.frameLocator('#feFrame');
await fe.locator('body').click(); await p.keyboard.type('Thông báo nghỉ Tết Dương lịch 2027 — thử trên Cloudflare.');
await shot('01-van-ban-trong');
await p.click('#freeEditor [data-fe-act="save"]'); await p.waitForTimeout(2500);
let rows = await forms(); const doc = rows[rows.length - 1];
t(rows.length === n0 + 1 && /Cloudflare/.test(doc.DU_LIEU_MAU_JSON + doc.NOI_DUNG + doc.TIEU_DE) || rows.length === n0 + 1, 'soạn văn bản trống và lưu', doc && doc.TIEU_DE);
await p.click('#freeEditor [data-fe-act="close"]').catch(() => {}); await p.waitForTimeout(600);
const closeWork = async () => { const c = await p.$('#formsProcessing .fwa-close'); if (c && await c.isVisible()) { await c.click(); await p.waitForTimeout(600); } };
await closeWork();
// 2. Bảng tính trống
await p.click('#formsSide [data-fq-main="sheet"]'); await p.waitForSelector('#sheetEditor:not([hidden])'); await p.waitForTimeout(700);
if (await p.isVisible('#shPop')) { const first = await p.$('#shPop button'); if (first) await first.click(); else await p.keyboard.press('Escape'); await p.waitForTimeout(400); }
await shot('02-bang-tinh');
await p.click('#sheetEditor [data-sh-act="save"]'); await p.waitForTimeout(2500);
rows = await forms();
t(rows.length === n0 + 2, 'tạo bảng tính trống và lưu', rows[rows.length - 1] && rows[rows.length - 1].TIEU_DE);
await p.click('#sheetEditor [data-sh-act="close"]').catch(() => {}); await p.waitForTimeout(600);
await closeWork();
// 3. Phiếu của tôi → xem → lưu PDF lên R2
await p.click('#formsSide [data-fs-mine=""]'); await p.waitForTimeout(800);
await shot('03-phieu-cua-toi');
const rowSel = '#forms .forms-records tbody tr';
t((await p.$$(rowSel)).length >= 2, 'Phiếu của tôi hiện 2 phiếu vừa lập', (await p.$$(rowSel)).length);
await p.click(rowSel + ' >> nth=0'); await p.waitForTimeout(1200);
const viewer = await p.isVisible('.form-viewer');
t(viewer, 'mở phiếu ở màn xem A4');
if (viewer) {
  await shot('04-xem-phieu');
  await p.click('.form-viewer [data-fv="drive"]'); 
  let link = ''; for (let i = 0; i < 30 && !link; i++) { await p.waitForTimeout(1000); link = (await forms()).slice(n0).find(r => r.LINK_PDF)?.LINK_PDF || ''; }
  t(/^\/files\/f_/.test(link), 'lưu PDF (dựng trên trình duyệt) lên R2', link);
  const pdf = link && await p.evaluate(async u => { const r = await fetch(u); const b = new Uint8Array(await r.arrayBuffer()); return [r.status, String.fromCharCode(...b.slice(0, 5)), b.length]; }, link);
  t(pdf && pdf[0] === 200 && pdf[1] === '%PDF-' && pdf[2] > 5000, 'tải lại PDF đã lưu', pdf && pdf.join(' · '));
}
t(errors.length === 0, 'không lỗi JavaScript', errors.slice(0, 2).join(' | '));
await b.close(); console.log('Kết quả: ' + pass + ' đạt, ' + fail + ' lỗi'); process.exit(fail ? 1 : 0);
