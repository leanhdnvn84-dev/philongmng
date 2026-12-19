// PHI LONG HR trên Cloudflare Workers.
//  POST /api/<hàm>      ← google.script.run từ giao diện (gas-shim.js)
//  GET  /files/<id>     ← tệp trên R2 (ảnh, PDF, văn bản soạn tự do), cần phiên đăng nhập (cookie)
//  POST /admin/<việc>   ← việc quản trị (cài đặt, nhập/xuất dữ liệu), cần khóa ADMIN_TOKEN
//  scheduled            ← lịch nhắc hạn biểu mẫu và lưu trữ nhật ký
import { app, publicFunctions } from '../gen/code.mjs';
import { runFunction, loadSnapshot } from './runtime.js';
import { assets } from '../gen/assets.mjs';

const PUBLIC = new Set(publicFunctions);
const BLOCKED = new Set(['doGet']);
const COOKIE = 'plhr_session';
const json = (data, status = 200, headers = {}) => new Response(JSON.stringify(data), { status, headers: Object.assign({ 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' }, headers) });

function cookieToken(request) {
  const m = (request.headers.get('Cookie') || '').match(new RegExp('(?:^|;\\s*)' + COOKIE + '=([A-Za-z0-9-]+)'));
  return m ? m[1] : '';
}
function sessionCookie(token, remember) {
  return COOKIE + '=' + token + '; Path=/; HttpOnly; Secure; SameSite=Strict' + (remember ? '; Max-Age=' + 30 * 86400 : '');
}

async function api(request, env, fn) {
  if (request.method !== 'POST') return json({ err: 'Phương thức không hợp lệ.' }, 405);
  if (!PUBLIC.has(fn) || BLOCKED.has(fn)) return json({ err: 'Script function not found: ' + fn }, 404);
  let body;
  try { body = await request.json(); } catch (error) { return json({ err: 'Dữ liệu gửi lên không hợp lệ.' }, 400); }
  const args = Array.isArray(body && body.args) ? body.args : [];
  try {
    const { result } = await runFunction(env, app, fn, args);
    const headers = {};
    // Cookie phiên chỉ dùng để mở tệp (/files); API vẫn xác thực bằng token như bản Apps Script.
    if (fn === 'loginLocal' && result && result.token) headers['Set-Cookie'] = sessionCookie(result.token, !!result.remember);
    if (fn === 'logoutLocal') headers['Set-Cookie'] = COOKIE + '=; Path=/; HttpOnly; Secure; SameSite=Strict; Max-Age=0';
    return json({ ok: result === undefined ? null : result }, 200, headers);
  } catch (error) {
    return json({ err: String(error && error.message || error) });
  }
}

async function file(request, env, id) {
  const token = cookieToken(request);
  try { await runFunction(env, app, 'getSessionContext', [token]); }
  catch (error) { return new Response('Vui lòng đăng nhập PHI LONG HR để xem tệp này.', { status: 401, headers: { 'Content-Type': 'text/plain; charset=utf-8' } }); }
  const meta = await env.DB.prepare('SELECT name, mime FROM files WHERE id = ?').bind(id).first();
  const obj = meta && await env.FILES.get(id);
  if (!obj) return new Response('Không tìm thấy tệp.', { status: 404, headers: { 'Content-Type': 'text/plain; charset=utf-8' } });
  const mime = meta.mime || 'application/octet-stream';
  // HTML do người dùng soạn: tải về, không hiển thị trên tên miền ứng dụng.
  const inline = /^(application\/pdf|image\/(png|jpeg|gif|webp))$/i.test(mime);
  return new Response(obj.body, { headers: {
    'Content-Type': mime, 'Cache-Control': 'private, max-age=300', 'X-Content-Type-Options': 'nosniff',
    'Content-Disposition': (inline ? 'inline' : 'attachment') + "; filename*=UTF-8''" + encodeURIComponent(meta.name || id)
  } });
}

async function admin(request, env, action) {
  const key = request.headers.get('x-admin-token') || '';
  if (!env.ADMIN_TOKEN || env.ADMIN_TOKEN.length < 32 || key !== env.ADMIN_TOKEN) return json({ err: 'Không có quyền.' }, 403);
  const body = await request.json().catch(() => ({}));
  if (action === 'run') {
    // Hàm cài đặt (setupLocalAuth, resetLocalAdminPassword…) chạy như "chủ dự án" trong trình soạn thảo Apps Script.
    if (!app[body.fn] || body.fn.endsWith('_')) return json({ err: 'Không có hàm ' + body.fn }, 404);
    try { const r = await runFunction(env, app, body.fn, body.args || [], { activeUser: 'owner@phi-long-hr' }); return json({ ok: r.result, logs: r.logs }); }
    catch (error) { return json({ err: String(error && error.message || error) }); }
  }
  if (action === 'import') return json(await importSheets(env, body));
  if (action === 'migrate-photos') return json(await migratePhotos(env, body));
  if (action === 'put-files') return json(await putFiles(env, body));
  if (action === 'backup') return json({ ok: await backup(env, 'thu-cong') });
  if (action === 'backups') return json({ ok: await listBackups(env) });
  if (action === 'restore') return json(await restore(env, body));
  if (action === 'relink-forms') return json(await relinkForms(env));
  if (action === 'outbox') return json({ ok: (await env.DB.prepare('SELECT id, created, recipients, subject, status FROM mail_outbox ORDER BY id DESC LIMIT 50').all()).results });
  if (action === 'export') { const s = await loadSnapshot(env.DB); return json({ ok: { sheets: s.sheets.map(x => ({ name: x.name, headers: x.headers, rows: x.rows.map(r => r.vals) })) } }); }
  if (action === 'stats') {
    const r = await env.DB.prepare('SELECT s.name, s.ver, (SELECT COUNT(*) FROM rows r WHERE r.sheet = s.name) AS n FROM sheets s ORDER BY s.name').all();
    return json({ ok: r.results });
  }
  return json({ err: 'Việc không hợp lệ.' }, 404);
}

/**
 * Chuyển ảnh đại diện cũ (mã tệp Google Drive, đã chia sẻ theo liên kết) sang R2, rồi thay mã trong DM_NHAN_VIEN.
 * Chạy lặp lại an toàn: ảnh đã chuyển (mã f_…) được bỏ qua. body.limit: số ảnh mỗi lần (mặc định 25).
 */
async function migratePhotos(env, body) {
  const db = env.DB, sheet = await db.prepare("SELECT headers FROM sheets WHERE name = 'DM_NHAN_VIEN'").first();
  if (!sheet) return { err: 'Chưa có DM_NHAN_VIEN.' };
  const headers = JSON.parse(sheet.headers), col = headers.findIndex(h => String(h).trim() === 'ANH_DAI_DIEN'), codeCol = headers.indexOf('MA_NHAN_VIEN');
  if (col < 0) return { ok: { moved: 0, note: 'Không có cột ANH_DAI_DIEN.' } };
  let folder = (await db.prepare("SELECT v FROM props WHERE k = 'EMPLOYEE_PHOTO_FOLDER_ID'").first() || {}).v;
  if (!folder) {
    folder = 'd_' + crypto.randomUUID().replace(/-/g, '');
    await db.batch([db.prepare('INSERT INTO folders(id, name, parent) VALUES (?, ?, NULL)').bind(folder, 'PHI LONG HR - Ảnh nhân viên'), db.prepare("INSERT INTO props(k, v) VALUES ('EMPLOYEE_PHOTO_FOLDER_ID', ?)").bind(folder)]);
  }
  const rows = (await db.prepare("SELECT id, ver, data FROM rows WHERE sheet = 'DM_NHAN_VIEN'").all()).results;
  const limit = Math.max(1, Math.min(100, Number(body.limit) || 25)), tpl = env.DRIVE_PHOTO_URL || 'https://drive.google.com/thumbnail?id={id}&sz=w800';
  const report = { moved: 0, failed: [], failedIds: [], remaining: 0 }, skip = new Set(Array.isArray(body.skip) ? body.skip : []);
  for (const row of rows) {
    const vals = JSON.parse(row.data), raw = String(vals[col] || '').trim();
    const m = raw.match(/(?:\/d\/|[?&]id=)([A-Za-z0-9_-]{15,})/) || raw.match(/^([A-Za-z0-9_-]{15,})$/);
    if (!m || /^f_[0-9a-f]{32}$/.test(m[1]) || skip.has(m[1])) continue;
    if (report.moved + report.failed.length >= limit) { report.remaining++; continue; }
    const who = vals[codeCol] || ('dòng ' + row.id);
    try {
      const res = await fetch(tpl.replace('{id}', encodeURIComponent(m[1])), { redirect: 'follow' });
      const type = (res.headers.get('content-type') || '').split(';')[0].trim();
      if (!res.ok || !/^image\/(jpeg|png|webp|gif)$/.test(type)) throw new Error('Không tải được ảnh (HTTP ' + res.status + ', ' + (type || 'không rõ') + '). Kiểm tra ảnh còn chia sẻ theo liên kết.');
      const bytes = new Uint8Array(await res.arrayBuffer());
      if (bytes.length > 5 * 1024 * 1024) throw new Error('Ảnh lớn hơn 5 MB.');
      const id = 'f_' + crypto.randomUUID().replace(/-/g, ''), ext = type.split('/')[1].replace('jpeg', 'jpg');
      await env.FILES.put(id, bytes, { httpMetadata: { contentType: type } });
      vals[col] = id;
      const r = await db.batch([
        db.prepare('INSERT INTO files(id, name, mime, size, folder, created) VALUES (?, ?, ?, ?, ?, ?)').bind(id, who + ' - anh dai dien.' + ext, type, bytes.length, folder, new Date().toISOString()),
        db.prepare('UPDATE rows SET data = ?, ver = ver + 1 WHERE id = ? AND ver = ?').bind(JSON.stringify(vals), row.id, row.ver)
      ]);
      if (!r[1].meta.changes) throw new Error('Hồ sơ vừa được sửa, chạy lại để chuyển ảnh này.');
      report.moved++;
    } catch (error) {
      const msg = String(error && error.message || error);
      report.failed.push(who + ': ' + msg);
      // Ảnh chưa chia sẻ (Drive trả trang HTML) thì lần sau thử lại; lỗi khác mới bỏ qua hẳn.
      if (!/text\/html/.test(msg)) report.failedIds.push(m[1]);
    }
  }
  return { ok: report };
}

// ---------------- Việc chạy nền (bật bằng cờ trong bảng props) ----------------
// Dùng khi chuyển dữ liệu mà không gọi được /admin trực tiếp: đặt cờ bằng SQL (wrangler d1 execute), lịch 10 phút tự xử lý
// và ghi kết quả vào props <cờ>_KET_QUA.  JOB_MIGRATE_PHOTOS=1: chuyển ảnh Drive → R2;  JOB_RELINK_FORMS=1: sửa liên kết phiếu.
// ---------------- Sao lưu sang Google (Apps Script kéo về): chỉ đọc, xác thực bằng khóa sao lưu ----------------
// Khóa do Quản trị tạo trong Hệ thống → Cấu hình (createBackupToken); D1 chỉ giữ SHA-256 của khóa.
async function sha256Hex(text) { const d = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(text)); return [...new Uint8Array(d)].map(b => b.toString(16).padStart(2, '0')).join(''); }
async function backupApi(request, env, action) {
  const token = request.headers.get('x-backup-token') || '', row = await env.DB.prepare("SELECT v FROM props WHERE k = 'BACKUP_TOKEN_HASH'").first();
  if (!row || !row.v || token.length < 32 || (await sha256Hex(token)) !== row.v) return new Response(JSON.stringify({ err: 'Khóa sao lưu không đúng hoặc đã bị thu hồi.' }), { status: 401, headers: { 'content-type': 'application/json; charset=utf-8' } });
  if (action === 'full') return json({ ok: await backupData(env) });
  if (action === 'files') {
    const since = new URL(request.url).searchParams.get('since') || '';
    return json({ ok: (await env.DB.prepare('SELECT id, name, mime, size, created FROM files WHERE created > ? ORDER BY created LIMIT 500').bind(since).all()).results });
  }
  if (action.startsWith('file/')) {
    const id = action.slice(5); if (!/^f_[0-9a-f]{32}$/.test(id)) return new Response('Sai mã tệp', { status: 400 });
    const obj = await env.FILES.get(id); if (!obj) return new Response('Không có tệp', { status: 404 });
    return new Response(obj.body, { headers: { 'content-type': obj.httpMetadata && obj.httpMetadata.contentType || 'application/octet-stream', 'cache-control': 'no-store' } });
  }
  if (action === 'report' && request.method === 'POST') {
    const b = await request.json().catch(() => ({})), ch = { sheets: 'SHEETS', drive: 'DRIVE', files: 'FILES' }[b.channel];
    if (!ch) return json({ err: 'Kênh không hợp lệ.' });
    await setStatus(env, ch, b.ok, b.detail); return json({ ok: true });
  }
  return json({ err: 'Không có thao tác ' + action });
}

async function runJobs(env) {
  const now = await env.DB.prepare("SELECT v FROM props WHERE k = 'JOB_BACKUP_NOW'").first();
  if (now && now.v === '1') { await env.DB.prepare("UPDATE props SET v = '0' WHERE k = 'JOB_BACKUP_NOW'").run(); await backup(env, 'tay').catch(error => console.error('backup', error)); }
  const db = env.DB, flags = (await db.prepare("SELECT k, v FROM props WHERE k IN ('JOB_MIGRATE_PHOTOS', 'JOB_RELINK_FORMS')").all()).results;
  const save = (k, v) => db.prepare('INSERT INTO props(k, v) VALUES (?, ?) ON CONFLICT(k) DO UPDATE SET v = excluded.v').bind(k, v).run();
  for (const f of flags) {
    if (f.v !== '1') continue;
    if (f.k === 'JOB_MIGRATE_PHOTOS') {
      // Ảnh lỗi ở lượt trước được bỏ qua ở lượt sau (không chặn các ảnh khác); danh sách lỗi cộng dồn trong kết quả.
      const prev = JSON.parse((await db.prepare("SELECT v FROM props WHERE k = 'JOB_MIGRATE_PHOTOS_KET_QUA'").first() || {}).v || '{"moved":0,"failed":[],"failedIds":[]}');
      const r = await migratePhotos(env, { limit: 50, skip: prev.failedIds || [] });
      // Xong khi không còn ảnh chờ và không còn ảnh chưa chia sẻ (loại lỗi được thử lại); "failed" là lỗi của lượt này.
      const retry = r.ok ? r.ok.failed.length - r.ok.failedIds.length : 0;
      const done = !r.err && r.ok.remaining === 0 && retry === 0;
      await save('JOB_MIGRATE_PHOTOS_KET_QUA', JSON.stringify({ at: new Date().toISOString(), moved: prev.moved + (r.ok ? r.ok.moved : 0), failed: (r.ok ? r.ok.failed : [r.err]).slice(0, 300), retry, failedIds: (prev.failedIds || []).concat(r.ok ? r.ok.failedIds : []), remaining: r.ok ? r.ok.remaining : null, done }));
      if (done) await save('JOB_MIGRATE_PHOTOS', 'xong');
    }
    if (f.k === 'JOB_RELINK_FORMS') { const r = await relinkForms(env); await save('JOB_RELINK_FORMS_KET_QUA', JSON.stringify(Object.assign({ at: new Date().toISOString() }, r.ok || r))); await save('JOB_RELINK_FORMS', 'xong'); }
  }
}

// ---------------- Sao lưu / khôi phục ----------------
// Sao lưu toàn bộ dữ liệu D1 (trừ phiên đăng nhập) thành JSON nén gzip trên R2: backups/<thời điểm>-<loại>.json.gz.
// Giữ BACKUP_KEEP bản mới nhất. Nội dung tệp (ảnh, PDF) đã nằm trên R2 nên không chép lại.
const BACKUP_TABLES = { sheets: 'name, headers, ver', rows: 'id, sheet, pos, ver, data', props: 'k, v', folders: 'id, name, parent', files: 'id, name, mime, size, folder, created', file_migrations: 'drive_id, file_id, kind, created', mail_outbox: 'id, created, recipients, subject, body, status' };
const BACKUP_KEEP = 30, SESSION_PREFIX = 'PHI_LONG_LOCAL_SESSION_';
async function gzip(text) { return new Response(new Blob([text]).stream().pipeThrough(new CompressionStream('gzip'))).arrayBuffer(); }
async function gunzip(buf) { return new Response(new Blob([buf]).stream().pipeThrough(new DecompressionStream('gzip'))).text(); }
async function backupData(env) {
  const data = { version: 1, created: new Date().toISOString(), tables: {} };
  for (const [table, cols] of Object.entries(BACKUP_TABLES)) {
    let rows = (await env.DB.prepare('SELECT ' + cols + ' FROM ' + table).all()).results;
    // Không sao lưu phiên đăng nhập và khóa sao lưu (chỉ là mã băm, nhưng không cần mang ra ngoài).
    if (table === 'props') rows = rows.filter(r => !String(r.k).startsWith(SESSION_PREFIX) && r.k !== 'BACKUP_TOKEN_HASH');
    data.tables[table] = rows;
  }
  return data;
}
async function setStatus(env, channel, ok, detail) {
  await env.DB.prepare('INSERT INTO props(k, v) VALUES (?, ?) ON CONFLICT(k) DO UPDATE SET v = excluded.v').bind('BACKUP_STATUS_' + channel, JSON.stringify({ at: new Date().toISOString(), ok: !!ok, detail: String(detail || '').slice(0, 300) })).run();
}
async function backup(env, kind) {
  let data;
  try { data = await backupData(env); } catch (error) { await setStatus(env, 'R2', false, error.message); throw error; }
  const stamp = new Date(Date.now() + 7 * 3600000).toISOString().replace(/[:T]/g, '-').slice(0, 19);
  const key = 'backups/' + stamp + '-' + kind + '.json.gz', body = await gzip(JSON.stringify(data));
  await env.FILES.put(key, body, { httpMetadata: { contentType: 'application/gzip' }, customMetadata: { rows: String(data.tables.rows.length) } });
  const list = await listBackups(env);
  for (const old of list.slice(BACKUP_KEEP)) await env.FILES.delete(old.key);
  await setStatus(env, 'R2', true, data.tables.rows.length + ' dòng · ' + Math.round(body.byteLength / 1024) + ' KB · ' + Math.min(list.length, BACKUP_KEEP) + ' bản đang giữ');
  return { key, size: body.byteLength, rows: data.tables.rows.length };
}
async function listBackups(env) {
  const out = []; let cursor;
  do { const page = await env.FILES.list({ prefix: 'backups/', cursor }); page.objects.forEach(o => out.push({ key: o.key, size: o.size, uploaded: o.uploaded })); cursor = page.truncated ? page.cursor : undefined; } while (cursor);
  return out.sort((a, b) => (a.key < b.key ? 1 : -1));
}
/** Khôi phục từ một bản sao lưu: tự sao lưu trạng thái hiện tại trước, thay toàn bộ dữ liệu, xóa mọi phiên đăng nhập. */
async function restore(env, body) {
  if (body.confirm !== 'KHOI PHUC') return { err: 'Cần gửi confirm: "KHOI PHUC" để xác nhận thay toàn bộ dữ liệu.' };
  const obj = await env.FILES.get(String(body.key || ''));
  if (!obj || !String(body.key).startsWith('backups/')) return { err: 'Không tìm thấy bản sao lưu.' };
  const data = JSON.parse(await gunzip(await obj.arrayBuffer()));
  if (!data || data.version !== 1 || !data.tables) return { err: 'Tệp sao lưu không hợp lệ.' };
  const before = await backup(env, 'truoc-khoi-phuc'), db = env.DB, st = [];
  for (const table of Object.keys(BACKUP_TABLES)) st.push(db.prepare('DELETE FROM ' + table));
  for (const [table, cols] of Object.entries(BACKUP_TABLES)) {
    const names = cols.split(', ');
    for (const row of data.tables[table] || []) st.push(db.prepare('INSERT INTO ' + table + '(' + cols + ') VALUES (' + names.map(() => '?').join(', ') + ')').bind(...names.map(n => row[n] === undefined ? null : row[n])));
  }
  // Một lô D1 là một giao dịch; dữ liệu lớn chia lô – bản "truoc-khoi-phuc" dùng để quay lại nếu bị gián đoạn.
  for (let i = 0; i < st.length; i += 500) await db.batch(st.slice(i, i + 500));
  await db.prepare("INSERT INTO props(k, v) VALUES ('PHI_LONG_AUTH_VERSION', ?) ON CONFLICT(k) DO UPDATE SET v = excluded.v").bind(String(Date.now())).run();
  return { ok: { restored: body.key, rows: (data.tables.rows || []).length, safetyBackup: before.key } };
}

/** Nhận tệp Drive cũ (base64) do exportFormFiles() xuất: lưu R2 + bảng files; bỏ qua tệp đã chuyển. */
async function putFiles(env, body) {
  const db = env.DB, files = Array.isArray(body.files) ? body.files : [], report = { stored: 0, skipped: 0, failed: [] };
  let folder = (await db.prepare("SELECT v FROM props WHERE k = 'FORM_DRIVE_FOLDER_ID'").first() || {}).v;
  if (!folder || !(await db.prepare('SELECT id FROM folders WHERE id = ?').bind(folder).first())) {
    folder = 'd_' + crypto.randomUUID().replace(/-/g, '');
    await db.batch([db.prepare('INSERT INTO folders(id, name, parent) VALUES (?, ?, NULL)').bind(folder, 'PHI LONG HR - Văn bản biểu mẫu'),
      db.prepare("INSERT INTO props(k, v) VALUES ('FORM_DRIVE_FOLDER_ID', ?) ON CONFLICT(k) DO UPDATE SET v = excluded.v").bind(folder)]);
  }
  for (const f of files) {
    try {
      if (!f || !/^[A-Za-z0-9_-]{15,}$/.test(String(f.driveId || ''))) throw new Error('mã tệp không hợp lệ');
      if (await db.prepare('SELECT file_id FROM file_migrations WHERE drive_id = ?').bind(f.driveId).first()) { report.skipped++; continue; }
      const bytes = Uint8Array.from(atob(String(f.base64 || '')), c => c.charCodeAt(0)), mime = String(f.mime || 'application/octet-stream');
      if (f.kind === 'pdf' && String.fromCharCode(...bytes.slice(0, 4)) !== '%PDF') throw new Error('không phải PDF');
      const id = 'f_' + crypto.randomUUID().replace(/-/g, '');
      await env.FILES.put(id, bytes, { httpMetadata: { contentType: mime } });
      await db.batch([
        db.prepare('INSERT INTO files(id, name, mime, size, folder, created) VALUES (?, ?, ?, ?, ?, ?)').bind(id, String(f.name || id).slice(0, 200), mime, bytes.length, folder, new Date().toISOString()),
        db.prepare('INSERT INTO file_migrations(drive_id, file_id, kind, created) VALUES (?, ?, ?, ?)').bind(f.driveId, id, String(f.kind || ''), new Date().toISOString())
      ]);
      report.stored++;
    } catch (error) { report.failed.push((f && (f.phieu || f.driveId)) + ': ' + (error && error.message || error)); }
  }
  return { ok: report };
}

/** Thay mã tệp Drive trong PHIEU_BIEU_MAU (văn bản soạn tự do, LINK_PDF) bằng tệp R2 đã chuyển. Chạy lại an toàn. */
async function relinkForms(env) {
  const db = env.DB, sheet = await db.prepare("SELECT headers FROM sheets WHERE name = 'PHIEU_BIEU_MAU'").first();
  if (!sheet) return { ok: { updated: 0 } };
  const headers = JSON.parse(sheet.headers), cJson = headers.indexOf('DU_LIEU_MAU_JSON'), cPdf = headers.indexOf('LINK_PDF');
  const map = new Map((await db.prepare('SELECT drive_id, file_id FROM file_migrations').all()).results.map(r => [r.drive_id, r.file_id]));
  const rows = (await db.prepare("SELECT id, ver, data FROM rows WHERE sheet = 'PHIEU_BIEU_MAU'").all()).results, st = [];
  for (const row of rows) {
    const vals = JSON.parse(row.data); let changed = false;
    if (cJson >= 0 && vals[cJson]) {
      try { const d = JSON.parse(vals[cJson]); if (d && d.free && d.free.file && map.has(d.free.file)) { d.free.file = map.get(d.free.file); vals[cJson] = JSON.stringify(d); changed = true; } } catch (error) {}
    }
    if (cPdf >= 0 && vals[cPdf]) {
      const m = String(vals[cPdf]).match(/(?:\/d\/|[?&]id=)([A-Za-z0-9_-]{15,})/);
      if (m && map.has(m[1])) { vals[cPdf] = '/files/' + map.get(m[1]); changed = true; }
    }
    if (changed) st.push(db.prepare('UPDATE rows SET data = ?, ver = ver + 1 WHERE id = ? AND ver = ?').bind(JSON.stringify(vals), row.id, row.ver));
  }
  for (let i = 0; i < st.length; i += 100) await db.batch(st.slice(i, i + 100));
  return { ok: { updated: st.length, known: map.size } };
}

/** Nhập dữ liệu (thay toàn bộ các sheet được gửi): { sheets: [{ name, headers, rows: [[...]] }], props?: {k: v} }. */
async function importSheets(env, body) {
  const db = env.DB, sheets = Array.isArray(body.sheets) ? body.sheets : [];
  if (!sheets.length && !body.props) return { err: 'Không có dữ liệu để nhập.' };
  const report = [];
  for (const s of sheets) {
    if (!s || !s.name || !Array.isArray(s.headers)) return { err: 'Sheet không hợp lệ.' };
    const st = [
      db.prepare('DELETE FROM rows WHERE sheet = ?').bind(s.name),
      db.prepare('INSERT INTO sheets(name, headers, ver) VALUES (?, ?, 1) ON CONFLICT(name) DO UPDATE SET headers = excluded.headers, ver = sheets.ver + 1').bind(s.name, JSON.stringify(s.headers.map(String)))
    ];
    let n = 0;
    (s.rows || []).forEach(row => {
      const vals = (row || []).map(v => (v == null ? '' : String(v)));
      while (vals.length && vals[vals.length - 1] === '') vals.pop();
      if (!vals.length) return;
      n++; st.push(db.prepare('INSERT INTO rows(sheet, pos, data) VALUES (?, ?, ?)').bind(s.name, n, JSON.stringify(vals)));
    });
    for (let i = 0; i < st.length; i += 200) await db.batch(st.slice(i, i + 200));
    report.push({ name: s.name, rows: n });
  }
  if (body.props && typeof body.props === 'object') {
    const st = Object.keys(body.props).map(k => db.prepare('INSERT INTO props(k, v) VALUES (?, ?) ON CONFLICT(k) DO UPDATE SET v = excluded.v').bind(k, String(body.props[k])));
    for (let i = 0; i < st.length; i += 200) await db.batch(st.slice(i, i + 200));
  }
  return { ok: report };
}

const SECURITY = {
  'X-Frame-Options': 'DENY', 'X-Content-Type-Options': 'nosniff', 'Referrer-Policy': 'same-origin',
  'Permissions-Policy': 'camera=(), microphone=(), geolocation=()', 'Strict-Transport-Security': 'max-age=31536000'
};
const decoded = new Map();
function staticAsset(request, path) {
  const a = assets[path];
  if (!a || (request.method !== 'GET' && request.method !== 'HEAD')) return new Response('Không tìm thấy.', { status: 404, headers: Object.assign({ 'Content-Type': 'text/plain; charset=utf-8' }, SECURITY) });
  if (!a.text && !decoded.has(path)) decoded.set(path, Uint8Array.from(atob(a.body), c => c.charCodeAt(0)));
  return new Response(a.text ? a.body : decoded.get(path), { headers: Object.assign({ 'Content-Type': a.type, 'Cache-Control': a.type.startsWith('text/html') ? 'no-cache' : 'public, max-age=86400' }, SECURITY) });
}

export default {
  async fetch(request, env) {
    const url = new URL(request.url), path = url.pathname;
    if (path.startsWith('/api/')) return api(request, env, decodeURIComponent(path.slice(5)));
    if (path.startsWith('/files/')) return file(request, env, decodeURIComponent(path.slice(7)));
    if (path.startsWith('/admin/')) return admin(request, env, path.slice(7));
    if (path.startsWith('/backup/')) return backupApi(request, env, decodeURIComponent(path.slice(8)));
    return staticAsset(request, path);
  },
  async scheduled(event, env, ctx) {
    if (event.cron === '0 19 * * *') { ctx.waitUntil(backup(env, 'hang-ngay').catch(error => console.error('backup', error))); return; }
    if (event.cron === '*/10 * * * *') { ctx.waitUntil(runJobs(env).catch(error => console.error('jobs', error))); return; }
    const fn = event.cron === '30 1 1 * *' ? 'archiveSystemLogs' : 'remindFormExpiry';
    ctx.waitUntil(runFunction(env, app, fn, [{ triggerUid: 'cron:' + event.cron }]).catch(error => console.error(fn, error)));
  }
};
