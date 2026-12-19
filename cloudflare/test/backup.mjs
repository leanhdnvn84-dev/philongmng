// Sao lưu 3 kênh: khóa sao lưu (chỉ đọc), /backup/*, trạng thái, Sao lưu R2 ngay, thu hồi khóa; chạy tệp Apps Script SaoLuuTuCloudflare.gs với Google giả lập.
// Dùng: node test/backup.mjs <url> <adminToken>   (Worker chạy với --test-scheduled)
import { readFileSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { gunzipSync, gzipSync } from 'node:zlib';
const [url, token] = process.argv.slice(2);
let pass = 0, fail = 0; const t = (ok, msg, ev) => { ok ? pass++ : fail++; console.log((ok ? '  ✓ ' : '  ✗ ') + msg + (ev !== undefined && ev !== '' ? ' → ' + String(ev).slice(0, 200) : '')); };
const admin = async (a, b) => (await fetch(url + '/admin/' + a, { method: 'POST', headers: { 'content-type': 'application/json', 'x-admin-token': token }, body: JSON.stringify(b || {}) })).json();
const api = async (fn, ...args) => (await fetch(url + '/api/' + fn, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ args }) })).json();
const temp = (await admin('run', { fn: 'resetLocalAdminPassword' })).ok.temporaryPassword;
const A = (await api('loginLocal', { username: 'admin', password: temp })).ok.token;
const bk = (path, key, body) => fetch(url + '/backup/' + path, { method: body ? 'POST' : 'GET', headers: Object.assign({ 'x-backup-token': key || '' }, body ? { 'content-type': 'application/json' } : {}), body: body ? JSON.stringify(body) : undefined });

t((await bk('full', 'x'.repeat(64))).status === 401, 'chưa tạo khóa: /backup/full bị chặn (401)');
const user = await api('saveSystemAccount', { _sessionToken: A, TEN_DANG_NHAP: 'bk.user', MA_NHAN_VIEN: 'NV002', MA_VAI_TRO: 'ROLE-MANAGER' });
const U = (await api('loginLocal', { username: 'bk.user', password: user.ok.temporaryPassword })).ok.token;
t(/Quản trị|quyền/.test((await api('createBackupToken', { _sessionToken: U })).err || ''), 'tài khoản không phải Quản trị không tạo được khóa');
const k1 = (await api('createBackupToken', { _sessionToken: A })).ok.token;
t(/^[0-9a-f]{64}$/.test(k1), 'Quản trị tạo khóa 64 ký tự (chỉ trả một lần)');
const full = await bk('full', k1), body = await full.json();
t(full.status === 200 && body.ok.tables.rows.length > 0, 'đúng khóa: tải được toàn bộ dữ liệu', body.ok && body.ok.tables.rows.length + ' dòng');
t(!body.ok.tables.props.some(p => p.k === 'BACKUP_TOKEN_HASH' || p.k.startsWith('PHI_LONG_LOCAL_SESSION_')), 'tệp sao lưu không chứa mã băm khóa sao lưu và phiên đăng nhập');
t((await bk('full', k1.slice(0, 63) + 'x')).status === 401, 'sai 1 ký tự: bị chặn');
t((await bk('files?since=', k1)).status === 200, 'liệt kê ảnh/PDF được');
t((await bk('file/abc%2F..%2Fx', k1)).status === 400, 'chặn mã tệp không hợp lệ');
t((await (await bk('report', k1, { channel: 'sheets', ok: true, detail: '30 sheet · 1200 dòng' })).json()).ok, 'Apps Script báo trạng thái kênh Sheets');
t(/không hợp lệ/.test((await (await bk('report', k1, { channel: 'rows', ok: true })).json()).err || ''), 'không cho ghi kênh lạ');
let st = (await api('getBackupStatus', { _sessionToken: A })).ok;
t(st.hasKey && st.channels.find(c => c.code === 'SHEETS').ok && !st.channels.find(c => c.code === 'SHEETS').stale, 'Cấu hình: kênh Sheets hiện Tốt', JSON.stringify(st.channels.map(c => c.code + ':' + c.ok)));
t((await api('requestBackupNow', { _sessionToken: A })).ok && (await api('getBackupStatus', { _sessionToken: A })).ok.pending, 'Sao lưu R2 ngay: đặt cờ chờ');
await fetch(url + '/__scheduled?cron=' + encodeURIComponent('*/10 * * * *')); await new Promise(r => setTimeout(r, 2500));
st = (await api('getBackupStatus', { _sessionToken: A })).ok; const r2 = st.channels.find(c => c.code === 'R2');
t(r2.ok && !st.pending && /dòng/.test(r2.detail) && (await admin('backups')).ok.some(b => /-tay\.json\.gz$/.test(b.key)), 'lịch 10 phút chạy sao lưu R2 và ghi trạng thái', r2.detail);
// Chạy tệp Apps Script với Google giả lập (UrlFetch gọi thật vào Worker cục bộ)
const sheets = {}, files = {}, props = {}, logs = [];
let folderSeq = 0; const folders = {};
const mkFolder = (name) => { const id = 'fd' + (++folderSeq), f = { id, name, files: [], subs: [], trashed: false,
  getId: () => id, isTrashed: () => false, setDescription() { return f; }, createFolder: n => { const s = mkFolder(n); f.subs.push(s); return s; },
  getFoldersByName: n => { const l = f.subs.filter(x => x.name === n); return { hasNext: () => l.length > 0, next: () => l.shift() }; },
  getFilesByName: n => { const l = f.files.filter(x => x.name === n && !x.trashed); return { hasNext: () => l.length > 0, next: () => l.shift() }; },
  getFiles: () => { const l = f.files.filter(x => !x.trashed); return { hasNext: () => l.length > 0, next: () => l.shift() }; },
  createFile: b => { const x = { name: b.name, bytes: b.bytes, trashed: false, getName: () => x.name, setTrashed(v) { x.trashed = v; } }; f.files.push(x); return x; } }; folders[id] = f; return f; };
const blob = (bytes, type, name) => { const b = { bytes, type, name, getBytes: () => b.bytes, setName(n) { b.name = n; return b; }, getContentType: () => type }; return b; };
const sheetObj = name => { const s = sheets[name] = sheets[name] || { name, values: [], fmt: '', prot: 0, rows: 1000, cols: 26 };
  return { getMaxRows: () => s.rows, getMaxColumns: () => s.cols, insertRowsAfter: (a, n) => { s.rows += n; }, insertColumnsAfter: (a, n) => { s.cols += n; }, clearContents() { s.values = []; },
    getRange: (r, c, nr, nc) => ({ setNumberFormat(f) { s.fmt = f; return this; }, setValues(v) { s.values = v; return this; } }),
    getProtections: () => Array(s.prot), protect() { s.prot = 1; const p = { setDescription: () => p, setWarningOnly: () => p }; return p; },
    getLastRow: () => s.values.length, appendRow(r) { s.values.push(r); } }; };
const G = {
  PropertiesService: { getScriptProperties: () => ({ getProperty: k => (k in props ? props[k] : null), setProperty(k, v) { props[k] = String(v); } }) },
  UrlFetchApp: { fetch(u, o) { const args = ['--noproxy', '*', '-s', '-w', '\n%{http_code}', '-H', 'x-backup-token: ' + o.headers['x-backup-token']]; if (o.payload) args.push('-X', 'POST', '-H', 'content-type: application/json', '--data-binary', o.payload); const out = execFileSync('curl', args.concat([u]), { maxBuffer: 64e6 }); const s = out.toString('latin1'), i = s.lastIndexOf('\n'), code = Number(s.slice(i + 1)), raw = out.subarray(0, Buffer.byteLength(s.slice(0, i), 'latin1'));
    return { getResponseCode: () => code, getContentText: () => raw.toString('utf8'), getBlob: () => blob(raw, 'application/octet-stream', 'x') }; } },
  SpreadsheetApp: { openById: () => ({ getSheetByName: n => sheets[n] ? sheetObj(n) : null, insertSheet: n => sheetObj(n) }), ProtectionType: { SHEET: 'SHEET' } },
  DriveApp: { createFolder: n => mkFolder(n), getFolderById: id => { if (!folders[id]) throw new Error('nf'); return folders[id]; } },
  Utilities: { formatDate: () => '2026-12-19', newBlob: (text, type, name) => blob(Buffer.from(text, 'utf8'), type, name), gzip: (b, name) => blob(gzipSync(b.bytes), 'application/gzip', name) },
  Session: { getScriptTimeZone: () => 'Asia/Ho_Chi_Minh' }, Logger: { log: m => logs.push(m) },
  ScriptApp: { getProjectTriggers: () => [], deleteTrigger() {}, newTrigger: h => { const b = { timeBased: () => b, everyDays: () => b, atHour: () => b, nearMinute: () => b, create: () => { logs.push('trigger:' + h); } }; return b; } }
};
const src = readFileSync(new URL('../apps-script/SaoLuuTuCloudflare.gs', import.meta.url), 'utf8').replace("var CFB_URL = 'https://hcns.philong.cloud';", "var CFB_URL = '" + url + "';").replace("var CFB_KHOA = '';", "var CFB_KHOA = '" + k1 + "';");
const run = new Function(...Object.keys(G), src + '\nreturn { caiDatSaoLuu, saoLuuHangDem };')(...Object.values(G));
try { run.caiDatSaoLuu(); t(true, 'Apps Script: caiDatSaoLuu chạy hết (cất khóa, cài lịch, sao lưu lần đầu)'); } catch (e) { t(false, 'Apps Script: caiDatSaoLuu', e.message + ' | ' + logs.join(' / ')); }
t(props.CFB_TOKEN === k1 && logs.includes('trigger:saoLuuHangDem'), 'khóa cất vào Thuộc tính tập lệnh, lịch 02:30 được cài');
const nv = sheets.DM_NHAN_VIEN, nd = sheets.NGUOI_DUNG || { values: [[]] };
t(nv && nv.values.length === 6 && nv.values[0][1] === 'MA_NHAN_VIEN' && nv.fmt === '@' && nv.prot === 1, 'Sheets: DM_NHAN_VIEN ghi đủ (tiêu đề + 5 dòng), định dạng chữ, khóa cảnh báo', nv && nv.values.length);
const pi = nd.values[0].indexOf('MAT_KHAU');
t(pi >= 0 && nd.values.slice(1).every(r => r[pi] === ''), 'Sheets: cột MAT_KHAU để trống (không chép mã băm mật khẩu)');
t(sheets._SAO_LUU && sheets._SAO_LUU.values.length === 2, 'Sheets: ghi dòng nhật ký _SAO_LUU');
const root = Object.values(folders).find(f => f.name === 'PHI LONG HR - Sao lưu (không chia sẻ)'), gz = root && root.files.find(f => /\.json\.gz$/.test(f.name));
t(gz && JSON.parse(gunzipSync(gz.bytes).toString('utf8')).ok.tables.rows.length > 0, 'Drive: tệp phi-long-hr-<ngày>.json.gz giải nén ra đúng dữ liệu');
run.saoLuuHangDem(); t(root.files.filter(f => /\.json\.gz$/.test(f.name) && !f.trashed).length === 1, 'chạy lại cùng ngày: thay tệp cũ, không nhân đôi');
st = (await api('getBackupStatus', { _sessionToken: A })).ok;
t(['SHEETS', 'DRIVE', 'FILES'].every(c => st.channels.find(x => x.code === c).ok), 'cả 3 kênh Google báo Tốt về hcns', JSON.stringify(st.channels.map(c => c.code + ':' + c.ok + ':' + c.detail)));
t((await api('revokeBackupToken', { _sessionToken: A })).ok && (await bk('full', k1)).status === 401, 'thu hồi khóa: Apps Script bị chặn ngay');
console.log(`Kết quả: ${pass} đạt, ${fail} lỗi`); process.exit(fail ? 1 : 0);
