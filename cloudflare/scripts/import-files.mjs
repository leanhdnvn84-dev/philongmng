// Nhập các tệp JSON do exportFormFiles() (Apps Script) tạo: lưu R2 rồi sửa liên kết trong phiếu.
// Dùng: node scripts/import-files.mjs <url> <adminToken> <tệp1.json> [tệp2.json …]
import { readFileSync } from 'node:fs';
const [url, token, ...paths] = process.argv.slice(2);
if (!url || !token || !paths.length) { console.error('Dùng: node scripts/import-files.mjs <url> <adminToken> <tệp.json>…'); process.exit(2); }
const post = async (action, body) => { const r = await fetch(url + '/admin/' + action, { method: 'POST', headers: { 'content-type': 'application/json', 'x-admin-token': token }, body: JSON.stringify(body) }); const d = await r.json(); if (d.err) throw new Error(action + ': ' + d.err); return d.ok; };
let stored = 0, skipped = 0, failed = [];
for (const p of paths) {
  const files = JSON.parse(readFileSync(p, 'utf8')).files || [];
  let batch = [], size = 0;
  const flush = async () => { if (!batch.length) return; const r = await post('put-files', { files: batch }); stored += r.stored; skipped += r.skipped; failed = failed.concat(r.failed); batch = []; size = 0; };
  for (const f of files) { if (size + f.base64.length > 20e6) await flush(); batch.push(f); size += f.base64.length; }
  await flush();
  console.log('  ' + p + ': ' + files.length + ' tệp');
}
const rel = await post('relink-forms', {});
console.log('Đã lưu ' + stored + ', bỏ qua (đã có) ' + skipped + ', lỗi ' + failed.length + (failed.length ? ': ' + failed.join('; ') : ''));
console.log('Đã sửa liên kết trong ' + rel.updated + ' phiếu.');
process.exit(failed.length ? 1 : 0);
