// Giao diện: tải ảnh đại diện từ máy trên bản Cloudflare. Dùng: node test/photo-ui.mjs <url> <adminToken> [ảnh.png]
import { createRequire } from 'node:module';
import { writeFileSync } from 'node:fs';
const require = createRequire(import.meta.url);
const { chromium } = require('playwright');
const [url, token, shot] = process.argv.slice(2);
let pass = 0, fail = 0; const t = (ok, msg, ev) => { ok ? pass++ : fail++; console.log((ok ? '  ✓ ' : '  ✗ ') + msg + (ev !== undefined ? ' → ' + String(ev).slice(0, 160) : '')); };
const admin = async (a, b) => (await fetch(url + '/admin/' + a, { method: 'POST', headers: { 'content-type': 'application/json', 'x-admin-token': token }, body: JSON.stringify(b || {}) })).json();
const temp = (await admin('run', { fn: 'resetLocalAdminPassword' })).ok.temporaryPassword;
const b = await chromium.launch(), p = await (await b.newContext({ viewport: { width: 1440, height: 860 } })).newPage();
const errors = []; p.on('pageerror', e => errors.push(e.message));
await p.goto(url + '/'); await p.waitForSelector('#loginForm input[type=password]');
await p.locator('#loginForm input').first().fill('admin'); await p.fill('#loginForm input[type=password]', temp); await p.click('#loginForm [type=submit]');
await p.waitForSelector('#passwordForm', { timeout: 20000 });
const NEW = 'Anh-' + Math.random().toString(36).slice(2, 9) + '!A1';
if (await p.$('#birthdayPopup.open')) await p.keyboard.press('Escape');
await p.fill('#passwordForm [name=currentPassword]', temp); await p.fill('#passwordForm [name=newPassword]', NEW); await p.fill('#passwordForm [name=confirmPassword]', NEW);
await p.evaluate(() => document.querySelector('#passwordForm [type=submit]').click()); await p.waitForTimeout(2500);
if (await p.$('#birthdayPopup.open')) await p.keyboard.press('Escape');
await p.evaluate(() => { const x = Array.from(document.querySelectorAll('.nav [data-view]')).find(b => b.dataset.view === 'employees'); x.click(); });
await p.waitForTimeout(800);
await p.evaluate(() => { const v = document.querySelector('[data-action="view"]'); v && v.click(); });
await p.waitForTimeout(800);
const key = await p.evaluate(() => { const e = document.querySelector('[data-photo-edit]'); return e && e.dataset.photoEdit; });
t(!!key, 'có nút đổi ảnh trong hồ sơ nhân viên', key);
await p.evaluate(k => document.querySelector('[data-photo-edit="' + k + '"]').click(), key); await p.waitForSelector('#photoForm');
t(!(await p.$('#photoDriveValue')), 'bản Cloudflare: không còn ô dán liên kết Google Drive');
// Ảnh PNG 900×600 sinh trên trình duyệt → thu nhỏ còn 640px JPEG
const png = await p.evaluate(() => { const c = document.createElement('canvas'); c.width = 900; c.height = 600; const x = c.getContext('2d'); x.fillStyle = '#c62828'; x.fillRect(0, 0, 900, 600); x.fillStyle = '#fff'; x.font = 'bold 120px sans-serif'; x.fillText('PL', 330, 340); return c.toDataURL('image/png').split(',')[1]; });
const file = '/tmp/claude-0/-home-user-philongmng/45ea7c1a-3b85-59c2-8e77-0ac73b137c37/scratchpad/anh-thu.png'; writeFileSync(file, Buffer.from(png, 'base64'));
await p.setInputFiles('#photoFile', file); await p.waitForSelector('#photoPreview img');
const dims = await p.evaluate(() => new Promise(r => { const i = new Image(); i.onload = () => r([i.width, i.height]); i.src = document.querySelector('#photoPreview img').src; }));
t(dims[0] === 640 && dims[1] === 427, 'ảnh được thu nhỏ trên trình duyệt trước khi gửi', dims.join('×'));
if (shot) await p.screenshot({ path: shot.replace('.png', '-modal.png') });
await p.click('#photoForm [type=submit]'); await p.waitForTimeout(2500);
const src = await p.evaluate(k => { const row = Array.from(document.querySelectorAll('img')).find(i => /\/files\/f_/.test(i.getAttribute('src') || '')); return row ? [row.getAttribute('src'), row.naturalWidth] : null; }, key);
t(src && src[1] > 0, 'ảnh mới hiển thị từ /files (R2)', src && src.join(' · '));
if (shot) await p.screenshot({ path: shot });
// Bàn phím: thẻ trong Danh bạ nhân viên mở hồ sơ bằng Enter
await p.keyboard.press('Escape'); await p.evaluate(() => { document.querySelectorAll('.modal-bg.open,#modalBg.open').forEach(m => m.classList.remove('open')); document.querySelector('.nav [data-view="dashboard"]').click(); }); await p.waitForTimeout(600);
await p.focus('.employee-tile'); await p.keyboard.press('Enter'); await p.waitForTimeout(600);
t(await p.evaluate(() => document.querySelector('#modalBg').classList.contains('open')), 'Enter trên thẻ nhân viên mở hồ sơ');
await p.keyboard.press('Escape'); await p.evaluate(() => document.querySelector('#modalBg').classList.remove('open'));
// Đợt B: nạp mẫu chuẩn từ trang Danh mục, form hồ sơ lấy danh sách từ danh mục
for (const page of ['Loại hợp đồng', 'Chi nhánh – địa điểm']) {
  await p.evaluate(l => document.querySelector('.nav [data-view="catalog"][data-page-label="' + l + '"]').click(), page); await p.waitForTimeout(900);
  const seedBtn = await p.$('[data-cat-seed]'); t(!!seedBtn, 'trang ' + page + ' trống: có nút Nạp mẫu chuẩn');
  if (seedBtn) { await seedBtn.click(); await p.waitForTimeout(1800); }
}
const catRows = await p.evaluate(() => document.querySelectorAll('#catalogRoot tbody tr').length);
t(catRows === 2, 'sau khi nạp: Chi nhánh có 2 đơn vị', catRows);
await p.click('[data-cat-sub="DM_DIA_DIEM"]'); await p.waitForTimeout(500); await p.click('[data-cat-seed]'); await p.waitForTimeout(1800);
// Đợt C: tìm kiếm, xem danh sách người, gộp, xuất Excel trên trang Danh mục
await p.evaluate(() => document.querySelector('.nav [data-view="catalog"][data-page-label="Phòng ban"]').click()); await p.waitForTimeout(900);
const before = await p.$$eval('#catBody tr', r => r.length);
await p.fill('#catSearch', 'zzzkhongco'); await p.waitForTimeout(200);
const none = await p.$eval('#catBody', b => b.textContent);
await p.fill('#catSearch', ''); await p.waitForTimeout(200);
t(before >= 2 && /Không có mục khớp/.test(none) && (await p.$$eval('#catBody tr', r => r.length)) === before, 'danh mục: ô tìm kiếm lọc ngay, giữ được nội dung gõ', before);
const cnt = await p.$('.cat-count'); t(!!cnt, 'số người là nút bấm được');
if (cnt) { await cnt.click(); await p.waitForTimeout(400); t((await p.$$eval('#modal tbody tr[data-action="view"]', r => r.length)) > 0, 'bấm số người: hiện danh sách nhân viên'); await p.evaluate(() => document.querySelector('#modalBg').classList.remove('open')); }
t(!!(await p.$('[data-cat-merge]')) && !!(await p.$('[data-cat-export]')), 'có nút Gộp và Xuất Excel');
const [dl] = await Promise.all([p.waitForEvent('download', { timeout: 5000 }).catch(() => null), p.click('[data-cat-export]')]);
t(dl && /\.xlsx$/.test(dl.suggestedFilename()), 'xuất Excel danh mục', dl && dl.suggestedFilename());
await p.click('[data-cat-edit="DM_PHONG_BAN"]'); await p.waitForTimeout(300);
t((await p.$$eval('#catalogForm select[name="NGUOI_PHU_TRACH"] option', o => o.length)) > 2, 'người phụ trách chọn từ danh sách nhân viên');
await p.evaluate(() => document.querySelector('#modalBg').classList.remove('open'));
// Form thêm nhân viên: báo lỗi ngay khi rời ô
await p.evaluate(() => document.querySelector('[data-new]').click()); await p.waitForSelector('#employeeForm');
for (const [f, v] of [['SO_DIEN_THOAI', 'abc123'], ['EMAIL', 'khong-phai-email'], ['NGAY_SINH', '2099-01-01']]) { await p.focus('#employeeForm [data-field="' + f + '"]'); await p.fill('#employeeForm [data-field="' + f + '"]', v); await p.focus('#employeeForm [data-field="HO_VA_TEN"]'); }
const msgs = await p.evaluate(() => Array.from(document.querySelectorAll('#employeeForm .fld-msg')).map(m => m.textContent));
t(msgs.length === 3, 'form nhân viên báo lỗi điện thoại / email / ngày sinh khi rời ô', msgs.join(' | '));
const opts = await p.evaluate(() => [Array.from(document.querySelectorAll('#employeeForm [data-field="LOAI_HD"] option')).map(o => o.textContent).filter(x => x && !/Chọn|—/.test(x)).length, document.querySelectorAll('#dlWorkplace option').length, Array.from(document.querySelectorAll('#employeeForm [data-field="GHI_CHU"] option')).map(o => o.textContent).join(',')]);
t(opts[0] >= 6 && opts[1] === 1 && /PHI LONG/.test(opts[2]) && /ATOMA/.test(opts[2]), 'form hồ sơ: loại HĐ, nơi làm việc, đơn vị lấy từ danh mục', opts.join(' · '));
await p.fill('#employeeForm [data-field="SO_DIEN_THOAI"]', '0905 123 456'); await p.focus('#employeeForm [data-field="HO_VA_TEN"]');
t((await p.$$('#employeeForm .fld-msg')).length === 2, 'sửa đúng thì thông báo lỗi biến mất');
await p.evaluate(() => document.querySelector('#modalBg').classList.remove('open'));
// Đơn nghỉ: Đến ngày trước Từ ngày
await p.evaluate(() => document.querySelector('.nav [data-view="attendance"]').click()); await p.waitForTimeout(500);
await p.evaluate(() => { const x = Array.from(document.querySelectorAll('[data-attendance-command]')).find(b => /Tạo đơn nghỉ/.test(b.textContent)); x && x.click(); });
if (await p.$('#leaveRequestForm')) {
  await p.fill('#leaveRequestForm [name=TU_NGAY]', '2026-12-25'); await p.fill('#leaveRequestForm [name=DEN_NGAY]', '2026-12-20'); await p.dispatchEvent('#leaveRequestForm [name=DEN_NGAY]', 'change');
  const lv = await p.evaluate(() => { const m = document.querySelector('#leaveRequestForm .fld-msg'); return [m && m.textContent, document.querySelector('#leaveRequestForm [name=DEN_NGAY]').min]; });
  t(lv[0] && lv[1] === '2026-12-25', 'đơn nghỉ báo lỗi khi Đến ngày trước Từ ngày', lv.join(' · '));
} else t(false, 'mở được form Tạo đơn nghỉ');
await p.evaluate(() => { const x = Array.from(document.querySelectorAll('[data-attendance-command]')).find(b => /Phép năm còn lại/.test(b.textContent)); x && x.click(); }); await p.waitForTimeout(1500);
const lbRows = await p.evaluate(() => document.querySelectorAll('#attendanceProcessing tbody tr').length);
t(lbRows >= 4, 'bảng Phép năm còn lại hiển thị theo nhân viên', lbRows);
t(errors.length === 0, 'không lỗi JavaScript', errors.join(' | '));
await b.close(); console.log('Kết quả: ' + pass + ' đạt, ' + fail + ' lỗi'); process.exit(fail ? 1 : 0);
