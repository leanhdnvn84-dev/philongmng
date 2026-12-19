// Lớp tương thích Apps Script trên Cloudflare: Code.gs chạy đồng bộ trên bản sao dữ liệu trong bộ nhớ,
// sau đó mọi thay đổi được ghi về D1 trong MỘT giao dịch có kiểm tra phiên bản (optimistic concurrency).
// Nếu có người khác vừa sửa cùng dòng, giao dịch bị hủy và yêu cầu được chạy lại từ đầu.
import { createHmac, randomUUID, createHash } from 'node:crypto';
import { Buffer } from 'node:buffer';
import { VNDate, fmtDate, parseDisplayDate } from './vndate.js';

export class Conflict extends Error {}
export class NeedBlob extends Error { constructor(id) { super('NeedBlob ' + id); this.id = id; } }

const DEFAULT_DT = 'dd/MM/yyyy HH:mm:ss';
const isDate = v => v instanceof Date;

/** Giá trị trong bộ nhớ → chuỗi lưu D1 / chuỗi hiển thị (như getDisplayValues của Sheets). */
function display(v, fmt) {
  if (v == null) return '';
  if (isDate(v)) return isNaN(v.getTime()) ? '' : fmtDate(v, fmt && fmt !== '@' ? fmt : (v.__fmt || DEFAULT_DT));
  if (typeof v === 'boolean') return v ? 'TRUE' : 'FALSE';
  return String(v);
}

// ---------------- Sheets ----------------
class Sheet {
  constructor(book, name, headers, rows, ver) {
    this.book = book; this.name = name; this.headers = headers || []; this.ver = ver || 0; this.isNew = !ver && !rows;
    this.rows = (rows || []).map(r => ({ id: r.id, ver: r.ver, vals: r.vals, orig: JSON.stringify(r.vals), fmt: {} }));
    this.origHeaders = JSON.stringify(this.headers); this.deleted = [];
  }
  getName() { return this.name; }
  getSheetId() { return this.name; }
  _row(r) { // r >= 2
    while (this.rows.length < r - 1) this.rows.push({ id: null, ver: 0, vals: [], orig: null, fmt: {} });
    return this.rows[r - 2];
  }
  _get(r, c) { return r === 1 ? this.headers[c - 1] : (this.rows[r - 2] || { vals: [] }).vals[c - 1]; }
  _fmt(r, c) { return r === 1 ? '@' : ((this.rows[r - 2] || { fmt: {} }).fmt[c] || ''); }
  _set(r, c, v) {
    if (r === 1) { while (this.headers.length < c - 1) this.headers.push(''); this.headers[c - 1] = v == null ? '' : String(v); return; }
    // Như Google Sheets: dấu ' ở đầu chỉ ép kiểu chữ, không phải một phần của giá trị.
    if (typeof v === 'string' && v.charAt(0) === "'") v = v.slice(1);
    const row = this._row(r); while (row.vals.length < c - 1) row.vals.push(''); row.vals[c - 1] = v;
  }
  _rowEmpty(row) { return !row.vals.some(v => v !== '' && v != null); }
  getLastRow() {
    let n = this.rows.length; while (n > 0 && this._rowEmpty(this.rows[n - 1])) n--;
    return n ? n + 1 : (this.headers.some(Boolean) ? 1 : 0);
  }
  getLastColumn() {
    let max = this.headers.length; this.rows.forEach(r => { let n = r.vals.length; while (n > 0 && (r.vals[n - 1] === '' || r.vals[n - 1] == null)) n--; if (n > max) max = n; });
    while (max > 0 && !this.headers[max - 1] && !this.rows.some(r => r.vals[max - 1] !== '' && r.vals[max - 1] != null)) max--;
    return max;
  }
  getMaxRows() { return Math.max(1000, this.rows.length + 1); }
  getMaxColumns() { return Math.max(26, this.getLastColumn()); }
  getRange(r, c, nr, nc) {
    if (typeof r === 'string') { const m = r.match(/^([A-Z]+)(\d+)$/); let col = 0; for (const ch of m[1]) col = col * 26 + ch.charCodeAt(0) - 64; return new Range(this, +m[2], col, 1, 1); }
    return new Range(this, r, c, nr || 1, nc || 1);
  }
  getDataRange() { return new Range(this, 1, 1, Math.max(1, this.getLastRow()), Math.max(1, this.getLastColumn())); }
  getRangeList(list) { const rs = list.map(a => this.getRange(a)); return { setNumberFormat(f) { rs.forEach(r => r.setNumberFormat(f)); return this; } }; }
  appendRow(vals) { this.getRange(this.getLastRow() + 1 || 2, 1, 1, vals.length).setValues([vals]); return this; }
  deleteRow(n) { this.deleteRows(n, 1); }
  deleteRows(s, c) { this.rows.splice(s - 2, c).forEach(r => { if (r.id) this.deleted.push(r); }); }
  setFrozenRows() { return this; } setColumnWidth() { return this; } autoResizeColumns() { return this; } hideColumns() { return this; } insertColumnsAfter() { return this; }
  createTextFinder(text) {
    const self = this; let entire = false;
    return {
      matchEntireCell(b) { entire = b; return this; },
      findAll() { const out = []; const scan = (vals, r) => vals.forEach((v, j) => { const s = display(v); if (entire ? s === String(text) : s.indexOf(text) !== -1) out.push(new Range(self, r, j + 1, 1, 1)); });
        scan(self.headers, 1); self.rows.forEach((row, i) => scan(row.vals, i + 2)); return out; },
      findNext() { return this.findAll()[0] || null; }
    };
  }
  sort() { return this; } getParent() { return this.book; }
}

class Range {
  constructor(s, r, c, nr, nc) { if (r < 1 || c < 1 || nr < 1 || nc < 1) throw new Error('Phạm vi ô không hợp lệ'); Object.assign(this, { s, r, c, nr, nc }); }
  _map(fn) { const out = []; for (let i = 0; i < this.nr; i++) { const row = []; for (let j = 0; j < this.nc; j++) row.push(fn(this.r + i, this.c + j)); out.push(row); } return out; }
  getValues() {
    return this._map((r, c) => {
      const v = this.s._get(r, c); if (v == null) return '';
      if (typeof v === 'string' && this.s._fmt(r, c) !== '@') { const d = parseDisplayDate(v); if (d) return d; }
      return v;
    });
  }
  getDisplayValues() { return this._map((r, c) => display(this.s._get(r, c), this.s._fmt(r, c))); }
  getFormulas() { return this._map(() => ''); }
  getValue() { return this.getValues()[0][0]; }
  getDisplayValue() { return this.getDisplayValues()[0][0]; }
  setValues(v) {
    if (v.length !== this.nr || (v[0] || []).length !== this.nc) throw new Error('Số dòng/cột dữ liệu không khớp phạm vi.');
    for (let i = 0; i < this.nr; i++) for (let j = 0; j < this.nc; j++) this.s._set(this.r + i, this.c + j, v[i][j]);
    return this;
  }
  setValue(v) { return this.setValues([[v]]); }
  setNumberFormat(f) { for (let i = 0; i < this.nr; i++) for (let j = 0; j < this.nc; j++) if (this.r + i > 1) this.s._row(this.r + i).fmt[this.c + j] = f; return this; }
  setNumberFormats() { return this; }
  getRow() { return this.r; } getColumn() { return this.c; } getNumRows() { return this.nr; } getNumColumns() { return this.nc; }
  getA1Notation() { let n = this.c, t = ''; for (; n > 0; n = Math.floor((n - 1) / 26)) t = String.fromCharCode(65 + (n - 1) % 26) + t; return t + this.r; }
  // Không lưu quy tắc chọn từ danh sách (D1 không có ô); đọc thì trả về "không có quy tắc" như ô trống của Sheets.
  getDataValidations() { return Array.from({ length: this.nr }, () => Array(this.nc).fill(null)); } getDataValidation() { return null; } clearDataValidations() { return this; }
  setDataValidation() { return this; } setFontWeight() { return this; } setBackground() { return this; } setWrap() { return this; }
  clearContent() { return this.setValues(this._map(() => '')); }
}

class Book {
  constructor(sheets) { this.sheets = new Map(); sheets.forEach(s => this.sheets.set(s.name, new Sheet(this, s.name, s.headers, s.rows, s.ver))); }
  getSheetByName(n) { return this.sheets.get(n) || null; }
  insertSheet(n) { if (this.sheets.has(n)) throw new Error('Sheet đã tồn tại: ' + n); const s = new Sheet(this, n, [], null, 0); this.sheets.set(n, s); return s; }
  getSheets() { return [...this.sheets.values()]; }
  getName() { return 'PHI LONG HR (D1)'; } getId() { return 'd1'; }
}

// ---------------- Bối cảnh một lần chạy ----------------
export class RunContext {
  constructor(snapshot, opts = {}) {
    this.book = new Book(snapshot.sheets);
    this.props = Object.assign({}, snapshot.props); this.origProps = Object.assign({}, snapshot.props);
    this.files = new Map(snapshot.files.map(f => [f.id, f])); this.folders = new Map(snapshot.folders.map(f => [f.id, f]));
    this.blobs = opts.blobs || new Map(); this.newFiles = []; this.newFolders = []; this.mails = []; this.logs = [];
    this.activeUser = opts.activeUser || ''; this.baseUrl = opts.baseUrl || '';
  }

  /** Câu lệnh D1 cho mọi thay đổi; mỗi lệnh UPDATE/DELETE kèm chốt kiểm tra phiên bản. */
  statements(db) {
    const st = [], guard = () => db.prepare('INSERT INTO _guard(v) SELECT 1 WHERE changes() = 0');
    for (const sh of this.book.sheets.values()) {
      const headers = JSON.stringify(sh.headers);
      if (sh.isNew) st.push(db.prepare('INSERT INTO sheets(name, headers, ver) VALUES (?, ?, 1)').bind(sh.name, headers));
      else if (headers !== sh.origHeaders) { st.push(db.prepare('UPDATE sheets SET headers = ?, ver = ver + 1 WHERE name = ? AND ver = ?').bind(headers, sh.name, sh.ver)); st.push(guard()); }
      for (const row of sh.deleted) { st.push(db.prepare('DELETE FROM rows WHERE id = ? AND ver = ?').bind(row.id, row.ver)); st.push(guard()); }
      sh.rows.forEach(row => {
        const vals = row.vals.map((v, j) => display(v, row.fmt[j + 1])), data = JSON.stringify(trimEnd(vals));
        if (row.id) {
          if (data !== JSON.stringify(trimEnd(JSON.parse(row.orig)))) { st.push(db.prepare('UPDATE rows SET data = ?, ver = ver + 1 WHERE id = ? AND ver = ?').bind(data, row.id, row.ver)); st.push(guard()); }
        } else if (vals.some(v => v !== '')) {
          st.push(db.prepare("INSERT INTO rows(sheet, pos, data) VALUES (?, (SELECT COALESCE(MAX(pos), 0) + 1 FROM rows WHERE sheet = ?), ?)").bind(sh.name, sh.name, data));
        }
      });
    }
    const keys = new Set([...Object.keys(this.props), ...Object.keys(this.origProps)]);
    for (const k of keys) {
      if (!(k in this.props)) st.push(db.prepare('DELETE FROM props WHERE k = ?').bind(k));
      else if (this.props[k] !== this.origProps[k]) st.push(db.prepare('INSERT INTO props(k, v) VALUES (?, ?) ON CONFLICT(k) DO UPDATE SET v = excluded.v').bind(k, this.props[k]));
    }
    for (const f of this.newFolders) st.push(db.prepare('INSERT INTO folders(id, name, parent) VALUES (?, ?, ?)').bind(f.id, f.name, f.parent || null));
    for (const f of this.newFiles) st.push(db.prepare('INSERT INTO files(id, name, mime, size, folder, created) VALUES (?, ?, ?, ?, ?, ?)').bind(f.id, f.name, f.mime, f.size, f.folder || null, new Date().toISOString()));
    for (const m of this.mails) st.push(db.prepare("INSERT INTO mail_outbox(created, recipients, subject, body, status) VALUES (?, ?, ?, ?, 'pending')").bind(new Date().toISOString(), String(m.to || ''), String(m.subject || ''), String(m.body || '')));
    return st;
  }
}
const trimEnd = a => { let n = a.length; while (n > 0 && a[n - 1] === '') n--; return a.slice(0, n); };

// ---------------- Dịch vụ Apps Script (ủy quyền cho bối cảnh đang chạy) ----------------
let CUR = null;
const cur = () => { if (!CUR) throw new Error('Không có bối cảnh chạy.'); return CUR; };
export function withContext(ctx, fn) { CUR = ctx; try { return fn(); } finally { CUR = null; } }

const toBytes = data => Array.isArray(data) ? data : Array.from(new TextEncoder().encode(String(data == null ? '' : data)));
const signed = bytes => bytes.map(b => (b > 127 ? b - 256 : b));
const unsigned = bytes => Uint8Array.from(bytes.map(b => b & 255));
function blob(data, type, name) {
  const B = {
    _b: signed(toBytes(data)), _t: type || '', _n: name || '',
    getBytes: () => B._b, getContentType: () => B._t, getName: () => B._n,
    getDataAsString: () => new TextDecoder().decode(unsigned(B._b)),
    setName(n) { B._n = n; return B; }, setContentType(t) { B._t = t; return B; },
    getAs(t) { if (t === 'application/pdf' && B._t !== 'application/pdf') throw new Error('Chuyển HTML sang PDF không hỗ trợ trên máy chủ mới; trình duyệt tạo PDF.'); return blob(B._b, t, B._n); }
  };
  return B;
}

function fileObj(meta) {
  const c = cur();
  return {
    getId: () => meta.id, getName: () => meta.name, getMimeType: () => meta.mime || '', getSize: () => meta.size || 0,
    getUrl: () => c.baseUrl + '/files/' + meta.id,
    // Nội dung tệp nằm trên R2 (bất đồng bộ): ghi nhận cần tải rồi báo lỗi; runFunction tải về và chạy lại,
    // kể cả khi Code.gs tự bắt lỗi này bằng try/catch.
    getBlob() { const b = c.blobs.get(meta.id); if (!b) { c.needBlob = meta.id; throw new NeedBlob(meta.id); } return blob(Array.from(b), meta.mime, meta.name); },
    getThumbnail() { return this.getBlob(); },
    getParents() { const p = meta.folder ? [c.folders.get(meta.folder)].filter(Boolean) : []; let i = 0; return { hasNext: () => i < p.length, next: () => folderObj(p[i++]) }; },
    makeCopy(name, folder) { const b = this.getBlob(); b.setName(name || meta.name); return (folder || folderObj(c.folders.get(meta.folder) || { id: null, name: '' })).createFile(b); },
    setSharing() { return this; } // Không chia sẻ công khai: tệp chỉ tải qua /files/<id> khi đã đăng nhập.
  };
}
function folderObj(meta) {
  const c = cur();
  return {
    getId: () => meta.id, getName: () => meta.name,
    createFile(b) {
      const id = 'f_' + randomUUID().replace(/-/g, ''), bytes = unsigned(b.getBytes());
      const m = { id, name: b.getName() || 'tep', mime: b.getContentType() || 'application/octet-stream', size: bytes.length, folder: meta.id };
      c.files.set(id, m); c.newFiles.push(Object.assign({ bytes }, m)); c.blobs.set(id, bytes);
      return fileObj(m);
    },
    createFolder(name) { return newFolder(name, meta.id); },
    getFoldersByName(name) {
      const list = [...c.folders.values()].filter(f => f.parent === meta.id && f.name === name); let i = 0;
      return { hasNext: () => i < list.length, next: () => folderObj(list[i++]) };
    }
  };
}
function newFolder(name, parent) { const c = cur(), m = { id: 'd_' + randomUUID().replace(/-/g, ''), name, parent: parent || null }; c.folders.set(m.id, m); c.newFolders.push(m); return folderObj(m); }

export const services = {
  Date: VNDate,
  SpreadsheetApp: {
    openById: () => cur().book, flush() {},
    newDataValidation() { const b = { requireValueInList: () => b, setAllowInvalid: () => b, build: () => ({}) }; return b; },
    DataValidationCriteria: {}
  },
  PropertiesService: {
    getScriptProperties() {
      const p = cur().props, api = {
        getProperty: k => (k in p ? p[k] : null), setProperty(k, v) { p[k] = String(v); return api; },
        deleteProperty(k) { delete p[k]; return api; }, getProperties: () => Object.assign({}, p),
        setProperties(o) { Object.keys(o).forEach(k => { p[k] = String(o[k]); }); return api; }
      };
      return api;
    }
  },
  // Dữ liệu luôn đọc mới từ D1 nên bộ đệm không cần thiết (tránh dữ liệu cũ giữa các máy chủ).
  CacheService: { getScriptCache: () => ({ get: () => null, getAll: () => ({}), put() {}, putAll() {}, remove() {}, removeAll() {} }) },
  // Khóa được thay bằng giao dịch D1 có kiểm tra phiên bản.
  LockService: { getScriptLock: () => ({ waitLock() {}, tryLock: () => true, releaseLock() {}, hasLock: () => true }) },
  Utilities: {
    getUuid: () => randomUUID(),
    computeHmacSha256Signature: (value, key) => signed(Array.from(createHmac('sha256', Buffer.from(unsigned(key))).update(Buffer.from(unsigned(value))).digest())),
    DigestAlgorithm: { SHA_256: 'sha256', SHA_1: 'sha1', MD5: 'md5', SHA_512: 'sha512' },
    computeDigest: (alg, value) => signed(Array.from(createHash(alg || 'sha256').update(Buffer.from(unsigned(Array.isArray(value) ? value : toBytes(value)))).digest())),
    base64Encode: b => Buffer.from(unsigned(Array.isArray(b) ? b : toBytes(b))).toString('base64'),
    base64Decode: s => signed(Array.from(Buffer.from(String(s), 'base64'))),
    newBlob: blob,
    formatDate: (d, tz, f) => fmtDate(d, f),
    sleep() {}
  },
  Session: {
    getActiveUser: () => ({ getEmail: () => cur().activeUser }),
    getEffectiveUser: () => ({ getEmail: () => 'owner@phi-long-hr' }),
    getScriptTimeZone: () => 'Asia/Ho_Chi_Minh'
  },
  Logger: { log: m => { cur().logs.push(String(m)); } },
  console: { log: m => { if (CUR) CUR.logs.push(String(m)); }, warn() {}, error() {}, info() {} },
  MailApp: { sendEmail: o => { cur().mails.push(o); }, getRemainingDailyQuota: () => 100 },
  ScriptApp: {
    // Lịch chạy được khai báo bằng Cron Triggers trong wrangler.toml.
    getProjectTriggers: () => ['remindFormExpiry', 'archiveSystemLogs'].map(h => ({ getHandlerFunction: () => h, getUniqueId: () => h })),
    newTrigger() { const t = { timeBased: () => t, everyDays: () => t, atHour: () => t, onMonthDay: () => t, create: () => t }; return t; },
    deleteTrigger() {}
  },
  DriveApp: {
    Access: { ANYONE_WITH_LINK: 'ANYONE_WITH_LINK' }, Permission: { VIEW: 'VIEW' },
    createFolder: name => newFolder(name, null),
    getFolderById(id) { const m = cur().folders.get(id); if (!m) throw new Error('Không tìm thấy thư mục.'); return folderObj(m); },
    getFileById(id) { const m = cur().files.get(String(id)); if (!m) throw new Error('Không tìm thấy tệp.'); return fileObj(m); }
  },
  HtmlService: { XFrameOptionsMode: { ALLOWALL: 1, DEFAULT: 0 }, createTemplateFromFile: () => ({ evaluate: () => ({ setTitle() { return this; }, setXFrameOptionsMode() { return this; } }) }) }
};

// ---------------- Đọc / ghi D1 ----------------
export async function loadSnapshot(db) {
  const [sheets, rows, props, files, folders] = await db.batch([
    db.prepare('SELECT name, headers, ver FROM sheets ORDER BY rowid'),
    db.prepare('SELECT id, sheet, ver, data FROM rows ORDER BY sheet, pos'),
    db.prepare('SELECT k, v FROM props'),
    db.prepare('SELECT id, name, mime, size, folder FROM files'),
    db.prepare('SELECT id, name, parent FROM folders')
  ]);
  const by = new Map();
  for (const s of sheets.results) by.set(s.name, { name: s.name, headers: JSON.parse(s.headers), ver: s.ver, rows: [] });
  for (const r of rows.results) { const s = by.get(r.sheet); if (s) s.rows.push({ id: r.id, ver: r.ver, vals: JSON.parse(r.data) }); }
  const p = {}; props.results.forEach(x => { p[x.k] = x.v; });
  return { sheets: [...by.values()], props: p, files: files.results, folders: folders.results };
}

/**
 * Chạy một hàm của Code.gs: tải dữ liệu → chạy đồng bộ → ghi thay đổi trong một giao dịch.
 * Xung đột phiên bản → chạy lại (tối đa 4 lần). Cần nội dung tệp → tải từ R2 rồi chạy lại.
 */
export async function runFunction(env, app, fn, args, opts = {}) {
  const blobs = new Map();
  for (let attempt = 0; attempt < 8; attempt++) {
    const snap = await loadSnapshot(env.DB);
    const ctx = new RunContext(snap, Object.assign({}, opts, { blobs }));
    let result, error;
    try { result = withContext(ctx, () => app[fn].apply(null, args)); }
    catch (e) { error = e; }
    if (ctx.needBlob && !blobs.has(ctx.needBlob)) {
      const obj = await env.FILES.get(ctx.needBlob);
      if (obj) { blobs.set(ctx.needBlob, new Uint8Array(await obj.arrayBuffer())); continue; }
      if (error instanceof NeedBlob) throw new Error('Không tìm thấy nội dung tệp.');
    }
    // Lỗi nghiệp vụ vẫn ghi nhật ký đăng nhập sai / khóa tài khoản như Apps Script (Apps Script không hoàn tác khi ném lỗi).
    for (const f of ctx.newFiles) await env.FILES.put(f.id, f.bytes, { httpMetadata: { contentType: f.mime } });
    const st = ctx.statements(env.DB);
    if (st.length) {
      try { await env.DB.batch(st); }
      catch (e) { if (/CHECK constraint failed/i.test(String(e && e.message))) { if (attempt < 7) continue; throw new Error('Dữ liệu vừa được người khác cập nhật. Vui lòng thử lại.'); } throw e; }
    }
    if (error) throw error;
    return { result, logs: ctx.logs };
  }
  throw new Error('Hệ thống đang bận, vui lòng thử lại.');
}
