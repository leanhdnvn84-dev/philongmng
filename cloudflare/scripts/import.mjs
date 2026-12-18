// Nhập tệp JSON do exportAllData() (Apps Script) tạo ra vào một bản Worker.
// Dùng: node scripts/import.mjs <url> <adminToken> <tệp.json>
// Thay toàn bộ dữ liệu các sheet có trong tệp; không đụng phiên đăng nhập. In số dòng từng sheet để đối chiếu.
import { readFileSync } from 'node:fs';
const [url, token, file] = process.argv.slice(2);
if (!url || !token || !file) { console.error('Dùng: node scripts/import.mjs <url> <adminToken> <tệp.json>'); process.exit(2); }
const data = JSON.parse(readFileSync(file, 'utf8'));
const skip = new Set(['SO_QUAN_LY_LAO_DONG_BACKUP']);
const post = async (action, body) => { const r = await fetch(url + '/admin/' + action, { method: 'POST', headers: { 'content-type': 'application/json', 'x-admin-token': token }, body: JSON.stringify(body) }); const d = await r.json(); if (d.err) throw new Error(action + ': ' + d.err); return d.ok; };
let ok = true;
for (const s of data.sheets) {
  if (skip.has(s.name)) { console.log('  bỏ qua ' + s.name); continue; }
  const expected = s.rows.filter(r => r.some(v => String(v).trim() !== '')).length;
  const [res] = await post('import', { sheets: [s] });
  const good = res.rows === expected; ok = ok && good;
  console.log((good ? '  ✓ ' : '  ✗ ') + s.name + ': ' + res.rows + '/' + expected + ' dòng');
}
const props = Object.assign({}, data.props); delete props.FORM_DRIVE_FOLDER_ID;
await post('import', { sheets: [], props });
console.log('Thuộc tính: ' + Object.keys(props).join(', '));
console.log('Tệp Drive cần chuyển ở đợt sau: ' + Object.keys(data.driveFiles || {}).length);
console.log(ok ? 'Đối chiếu số dòng: KHỚP' : 'Đối chiếu số dòng: CÓ SHEET LỆCH');
process.exit(ok ? 0 : 1);
