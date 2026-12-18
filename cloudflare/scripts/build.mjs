// Sinh gen/code.mjs từ Code.gs (không sửa Code.gs) và public/ từ Index.html + biểu tượng.
import { readFileSync, writeFileSync, mkdirSync, copyFileSync, readdirSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const src = join(root, '..', 'versions', 'R73-lich-su');
const code = readFileSync(join(src, 'Code.gs'), 'utf8');
const names = [...code.matchAll(/^function\s+([A-Za-z_$][\w$]*)\s*\(/gm)].map(m => m[1]);
const svc = ['Date', 'SpreadsheetApp', 'PropertiesService', 'CacheService', 'LockService', 'Utilities', 'Session', 'Logger', 'console', 'MailApp', 'ScriptApp', 'DriveApp', 'HtmlService'];
mkdirSync(join(root, 'gen'), { recursive: true });
writeFileSync(join(root, 'gen', 'code.mjs'),
  '// TỆP SINH TỰ ĐỘNG từ versions/R73-lich-su/Code.gs bởi scripts/build.mjs. Không sửa tay.\n' +
  "import { services } from '../src/runtime.js';\n" +
  'const { ' + svc.join(', ') + ' } = services;\n' + code +
  '\nexport const app = { ' + names.join(', ') + ' };\n' +
  'export const publicFunctions = ' + JSON.stringify(names.filter(n => !n.endsWith('_'))) + ';\n');
const pub = join(root, 'public');
mkdirSync(pub, { recursive: true });
let html = readFileSync(join(src, 'Index.html'), 'utf8');
if (!/<head>/i.test(html)) throw new Error('Index.html không có thẻ <head>');
html = html.replace(/<head>/i, '<head>\n<script src="/gas-shim.js"></script>');
writeFileSync(join(pub, 'index.html'), html);
copyFileSync(join(root, 'static', 'gas-shim.js'), join(pub, 'gas-shim.js'));
for (const f of readdirSync(join(src, 'web'))) if (f !== 'index.html') copyFileSync(join(src, 'web', f), join(pub, f));
// Nhúng tài nguyên tĩnh vào Worker (không dùng Workers Assets): Worker tự trả kèm header bảo mật.
const types = { html: 'text/html; charset=utf-8', js: 'text/javascript; charset=utf-8', png: 'image/png', ico: 'image/x-icon', webmanifest: 'application/manifest+json' };
const assets = {};
for (const f of readdirSync(pub)) {
  if (f === '_headers') continue;
  const ext = f.split('.').pop(), text = /^(html|js|webmanifest)$/.test(ext);
  assets['/' + f] = { type: types[ext] || 'application/octet-stream', text, body: text ? readFileSync(join(pub, f), 'utf8') : readFileSync(join(pub, f)).toString('base64') };
}
assets['/'] = assets['/index.html'];
writeFileSync(join(root, 'gen', 'assets.mjs'), '// TỆP SINH TỰ ĐỘNG bởi scripts/build.mjs.\nexport const assets = ' + JSON.stringify(assets) + ';\n');
console.log('build: ' + names.length + ' hàm từ Code.gs, ' + Math.round(html.length / 1024) + ' KB Index.html');
