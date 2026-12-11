// API tests on an in-memory SQLite copy of D1 and an in-memory R2. Run: bash tests/run.sh (Node 22+).
import { DatabaseSync } from 'node:sqlite';
import { readFileSync, readdirSync } from 'node:fs';
import { handleApi } from '../worker/api.js';
import { crc16, transferNote, vietqrPayload } from '../worker/vietqr.js';
import { jobCodeIn } from '../worker/bank.js';

const sqldb = new DatabaseSync(':memory:');
sqldb.exec('PRAGMA foreign_keys = ON;');
const MIG = new URL('../db/migrations/', import.meta.url);
for (const f of readdirSync(MIG).sort()) sqldb.exec(readFileSync(new URL(f, MIG), 'utf8'));
const norm = (a) => a.map((x) => (x === undefined ? null : x));
class Stmt {
  constructor(sql) {
    this.sql = sql;
    this.args = [];
  }
  bind(...a) {
    this.args = norm(a);
    return this;
  }
  async first() {
    return sqldb.prepare(this.sql).all(...this.args)[0] ?? null;
  }
  async all() {
    return { results: sqldb.prepare(this.sql).all(...this.args) };
  }
  async run() {
    const r = sqldb.prepare(this.sql).run(...this.args);
    return { meta: { changes: Number(r.changes) } };
  }
}
const DB = {
  prepare: (sql) => new Stmt(sql),
  async batch(stmts) {
    sqldb.exec('BEGIN');
    try {
      const out = [];
      for (const s of stmts) out.push(await s.run());
      sqldb.exec('COMMIT');
      return out;
    } catch (e) {
      sqldb.exec('ROLLBACK');
      throw e;
    }
  }
};
const r2 = new Map();
const PHOTOS = {
  async put(k, v, o) {
    r2.set(k, { v, o });
  },
  async get(k) {
    const x = r2.get(k);
    return x ? { body: x.v } : null;
  }
};
const tg = [];
globalThis.fetch = async (url, opts) => {
  if (String(url).startsWith('https://api.telegram.org/')) {
    tg.push(JSON.parse(opts.body).text);
    return new Response('{"ok":true}');
  }
  throw new Error('unexpected outbound ' + url);
};
const env = { DB, PHOTOS, SEPAY_API_KEY: 'sepay-test-key', SETUP_KEY: 'setup-secret', TELEGRAM_BOT_TOKEN: 't', TELEGRAM_CHAT_ID: '1' };

const call = async (method, path, { body, cookie, raw, type, origin, auth } = {}) => {
  const headers = {};
  if (auth) headers.authorization = auth;
  if (cookie) headers.cookie = 'pl_staff=' + cookie;
  if (origin) headers.origin = origin;
  if (raw) headers['content-type'] = type || 'image/jpeg';
  else if (body !== undefined) headers['content-type'] = 'application/json';
  const res = await handleApi(
    new Request('https://pl.test' + path, { method, headers, body: raw || (body !== undefined ? JSON.stringify(body) : undefined) }),
    env
  );
  const setc = res.headers.get('set-cookie');
  const ct = res.headers.get('content-type') || '';
  const data = ct.includes('json') ? await res.json() : await res.arrayBuffer();
  return { status: res.status, data, cookie: setc ? (setc.match(/pl_staff=([0-9a-f]*)/) || [])[1] : undefined };
};
const q1s = (sql, ...a) => sqldb.prepare(sql).get(...a);
let pass = 0,
  fails = 0;
const check = (name, ok, extra = '') => {
  if (ok) pass++;
  else {
    fails++;
    console.log('FAIL', name, typeof extra === 'string' ? extra : JSON.stringify(extra));
  }
};
const JPG = new Uint8Array([0xff, 0xd8, 0xff, 0xe0, 1, 2, 3]);

// ---------- setup + staff ----------
let r = await call('POST', '/api/auth/setup', { body: { key: 'wrong', name: 'Chủ', phone: '0901000001', password: 'owner-pass-1' } });
check('setup needs key', r.status === 403);
r = await call('POST', '/api/auth/setup', { body: { key: 'setup-secret', name: 'Chủ', phone: '0901000001', password: 'owner-pass-1' } });
check('setup first owner', r.status === 200 && r.cookie, r.data);
const owner = r.cookie;
r = await call('POST', '/api/auth/setup', { body: { key: 'setup-secret', name: 'X', phone: '0901000009', password: 'owner-pass-1' } });
check('setup only once', r.status === 409);

r = await call('POST', '/api/office/staff', { cookie: owner, body: { name: 'Văn phòng', phone: '0901000002', role: 'office' } });
check('add office', r.status === 201 && r.data.password, r.data);
const officePass = r.data.password;
r = await call('POST', '/api/office/staff', { cookie: owner, body: { name: 'Thợ An', phone: '0901000003', role: 'tech' } });
const techAPass = r.data.password;
r = await call('POST', '/api/office/staff', { cookie: owner, body: { name: 'Thợ Bình', phone: '0901000004', role: 'tech' } });
const techBPass = r.data.password;
r = await call('POST', '/api/office/staff', { cookie: owner, body: { name: 'Trùng', phone: '0901000004', role: 'tech' } });
check('duplicate phone refused', r.status === 409);

r = await call('POST', '/api/auth/login', { body: { phone: '0901000002', password: officePass } });
const office = r.cookie;
check('office login', r.status === 200 && office);
r = await call('POST', '/api/auth/login', { body: { phone: '090 1000 003', password: techAPass } });
const techA = r.cookie;
check('tech login (spaces in phone)', r.status === 200 && techA);
r = await call('POST', '/api/auth/login', { body: { phone: '0901000004', password: techBPass } });
const techB = r.cookie;

r = await call('POST', '/api/office/staff', { cookie: office, body: { name: 'X', phone: '0901000005', role: 'owner' } });
check('office cannot add staff', r.status === 403);
r = await call('GET', '/api/office/jobs', { cookie: techA });
check('tech cannot open office', r.status === 403);
r = await call('GET', '/api/tech/home', { cookie: office });
check('office cannot open tech app', r.status === 403);
r = await call('GET', '/api/office/jobs');
check('no cookie -> 401', r.status === 401);
r = await call('POST', '/api/auth/logout', { cookie: owner, origin: 'https://evil.test' });
check('cross-site POST refused', r.status === 403);

// bank account for VietQR: owner only, validated, alerted
r = await call('PUT', '/api/office/settings', { cookie: office, body: { bank_bin: '970436', bank_account: '0123456789', bank_holder: 'Phi Long' } });
check('office cannot change bank account', r.status === 403);
r = await call('PUT', '/api/office/settings', { cookie: owner, body: { bank_bin: '97043', bank_account: '0123456789', bank_holder: 'Phi Long' } });
check('bad bank BIN refused', r.status === 400 && r.data.error === 'bad_bank_bin');
r = await call('PUT', '/api/office/settings', { cookie: owner, body: { bank_bin: '970436', bank_account: '0123456789' } });
check('bank holder required', r.status === 400 && r.data.error === 'missing_bank_holder');
tg.length = 0;
r = await call('PUT', '/api/office/settings', { cookie: owner, body: { bank_bin: '970436', bank_account: '0123456789', bank_holder: 'Cong ty Phi Long' } });
check('owner sets bank account', r.status === 200 && q1s(`select v from settings where k = 'bank_holder'`).v === 'CONG TY PHI LONG');
check('bank change alerts the office', tg.length === 1 && tg[0].includes('0123456789'));

// lockout after 5 wrong passwords
for (let i = 0; i < 5; i++) r = await call('POST', '/api/auth/login', { body: { phone: '0901000004', password: 'wrong-pass' } });
r = await call('POST', '/api/auth/login', { body: { phone: '0901000004', password: techBPass } });
check('locked after 5 tries', r.status === 429 && r.data.error === 'locked', r.data);
r = await call('POST', '/api/auth/login', { body: { phone: '0999999999', password: 'x' } });
check('unknown phone = bad_login', r.status === 401 && r.data.error === 'bad_login');

// ---------- customer request ----------
r = await call('GET', '/api/services');
check('services listed', r.status === 200 && r.data.length === 5);
const svc = r.data.find((s) => s.name.startsWith('Máy lạnh'));
r = await call('POST', '/api/jobs', { body: { customer_name: 'Chị Lan', phone: 'abc', address: 'x', description: 'y' } });
check('bad phone refused', r.status === 400 && r.data.error === 'bad_phone');
r = await call('POST', '/api/jobs', { body: { customer_name: 'Bot', phone: '0912345678', address: 'x', description: 'y', website: 'spam' } });
check('honeypot swallowed', r.status === 200 && !r.data.token);
tg.length = 0;
r = await call('POST', '/api/jobs', {
  body: { customer_name: 'Chị Lan', phone: '0912 345 678', address: '12 Lê Lợi, Q1', description: 'Máy lạnh chảy nước', service_id: svc.id, preferred_time: 'Sáng mai' }
});
check('customer creates job', r.status === 201 && r.data.code === 'PL-00001' && /^[0-9a-f]{48}$/.test(r.data.token), r.data);
const tok = r.data.token;
check('office alerted on new job', tg.length === 1 && tg[0].includes('PL-00001'));
r = await call('POST', `/api/c/${tok}/photos`, { raw: JPG });
check('customer uploads photo', r.status === 201);
r = await call('POST', `/api/c/${tok}/photos`, { raw: new Uint8Array([1]), type: 'application/pdf' });
check('non-image refused', r.status === 415);
r = await call('GET', `/api/c/${tok}`);
check('customer view', r.status === 200 && r.data.status === 'new' && r.data.photos.length === 1 && !r.data.token_hash, r.data);
r = await call('GET', '/api/c/' + '0'.repeat(48));
check('wrong link 404', r.status === 404);

// ---------- office: job list, quote ----------
r = await call('GET', '/api/office/jobs?status=open', { cookie: office });
check('office lists open jobs', r.data.length === 1);
const jobId = r.data[0].id;
r = await call('GET', `/api/office/jobs?q=345`, { cookie: office });
check('search by phone', r.data.length === 1);

r = await call('PUT', `/api/office/jobs/${jobId}/quote`, {
  cookie: office,
  body: { items: [{ kind: 'labor', name: 'Vệ sinh máy', qty: 1, unit_price: 250000 }, { kind: 'material', name: 'Ống thoát', qty: 2, unit_price: 45000 }], note: 'Bảo hành 3 tháng' }
});
check('quote total computed on server', r.status === 200 && r.data.quote_total === 340000 && r.data.quote_state === 'sent' && r.data.quote_version === 1, r.data);
r = await call('PUT', `/api/office/jobs/${jobId}/quote`, { cookie: office, body: { items: [{ kind: 'labor', name: 'x', qty: 1, unit_price: -5 }] } });
check('negative price refused', r.status === 400);

r = await call('POST', `/api/c/${tok}/quote`, { body: { decision: 'approve', version: 0 } });
check('approving an old version refused', r.status === 409 && r.data.error === 'quote_changed');
r = await call('POST', `/api/c/${tok}/quote`, { body: { decision: 'reject', version: 1, note: 'Đắt quá' } });
check('customer rejects', r.status === 200 && r.data.quote_state === 'rejected');
r = await call('PUT', `/api/office/jobs/${jobId}/quote`, {
  cookie: office,
  body: { items: [{ kind: 'labor', name: 'Vệ sinh máy', qty: 1, unit_price: 200000 }, { kind: 'material', name: 'Ống thoát', qty: 2, unit_price: 45000 }] }
});
check('revised quote v2', r.data.quote_version === 2 && r.data.quote_total === 290000);
r = await call('POST', `/api/c/${tok}/quote`, { body: { decision: 'approve', version: 2 } });
check('customer approves v2', r.status === 200 && r.data.quote_state === 'approved');

// ---------- offer to technicians ----------
r = await call('POST', `/api/office/jobs/${jobId}/offer`, { cookie: office, body: { tech_id: 999 } });
check('offer to unknown tech refused', r.status === 400);
const techAId = sqldb.prepare(`select id from staff where phone = '0901000003'`).get().id;
const techBId = sqldb.prepare(`select id from staff where phone = '0901000004'`).get().id;
r = await call('POST', `/api/office/jobs/${jobId}/offer`, { cookie: office, body: { tech_id: techBId } });
check('offer to B', r.status === 200 && r.data.offers[0].status === 'pending');
sqldb.prepare(`update staff set locked_until = null where id = ?`).run(techBId);
// B's offer expires
sqldb.prepare(`update offers set expires_at = '2000-01-01T00:00:00.000Z' where tech_id = ?`).run(techBId);
r = await call('GET', `/api/office/jobs/${jobId}`, { cookie: office });
check('offer expires on read', r.data.offers[0].status === 'expired');
r = await call('POST', `/api/office/jobs/${jobId}/offer`, { cookie: office, body: { tech_id: techAId } });
r = await call('GET', '/api/tech/home', { cookie: techA });
check('tech A sees offer', r.data.offers.length === 1 && r.data.offers[0].code === 'PL-00001', r.data);
const offerId = r.data.offers[0].id;
r = await call('GET', `/api/tech/jobs/${jobId}`, { cookie: techA });
check('tech cannot open job before accepting', r.status === 404);
r = await call('POST', `/api/tech/offers/${offerId}`, { cookie: techA, body: { accept: true } });
check('tech A accepts', r.status === 200);
r = await call('GET', `/api/tech/jobs/${jobId}`, { cookie: techA });
check('tech sees no QR before work starts', r.data.pay === null);
r = await call('POST', `/api/tech/offers/${offerId}`, { cookie: techA, body: { accept: true } });
check('accept twice refused', r.status === 409);
r = await call('GET', `/api/c/${tok}`);
check('customer sees tech name and phone', r.data.status === 'assigned' && r.data.tech && r.data.tech.name === 'Thợ An');

// ---------- on site ----------
r = await call('POST', `/api/tech/jobs/${jobId}/arrive`, { cookie: techA, body: { lat: 10.77, lng: 106.7 } });
check('arrive', r.status === 200 && r.data.arrived_at);
r = await call('POST', `/api/tech/jobs/${jobId}/start`, { cookie: techA, body: {} });
check('start needs before photo', r.status === 409 && r.data.error === 'need_before_photo');
r = await call('POST', `/api/tech/jobs/${jobId}/photos?kind=after`, { cookie: techA, raw: JPG });
check('after photo before start refused', r.status === 409);
r = await call('POST', `/api/tech/jobs/${jobId}/photos?kind=before`, { cookie: techA, raw: JPG });
check('before photo', r.status === 201);
r = await call('POST', `/api/tech/jobs/${jobId}/start`, { cookie: techA, body: { lat: 10.77, lng: 106.7 } });
check('start', r.status === 200 && r.data.status === 'in_progress');
r = await call('POST', `/api/tech/jobs/${jobId}/materials`, { cookie: techA, body: { name: 'Ống thoát', qty: 2, unit: 'm' } });
check('material recorded', r.data.materials.length === 1);

// extra work found: tech sends a revised quote; finishing waits for the customer
r = await call('PUT', `/api/tech/jobs/${jobId}/quote`, {
  cookie: techA,
  body: { items: [{ kind: 'labor', name: 'Vệ sinh máy', qty: 1, unit_price: 200000 }, { kind: 'material', name: 'Ống thoát', qty: 2, unit_price: 45000 }, { kind: 'material', name: 'Gas R32', qty: 1, unit_price: 350000 }] }
});
check('no QR while the new quote waits', r.data.pay === null);
check('tech revises quote mid-job', r.status === 200 && r.data.quote_state === 'sent' && r.data.quote_total === 640000);
check('office alerted on tech quote', tg.some((t) => t.includes('Thợ gửi báo giá')));
r = await call('POST', `/api/tech/jobs/${jobId}/photos?kind=after`, { cookie: techA, raw: JPG });
r = await call('POST', `/api/tech/jobs/${jobId}/photos?kind=signature`, { cookie: techA, raw: JPG, type: 'image/png' });
r = await call('POST', `/api/tech/jobs/${jobId}/done`, { cookie: techA, body: { signed_name: 'Lan' } });
check('cannot finish with unapproved quote', r.status === 409 && r.data.error === 'quote_not_approved');
r = await call('POST', `/api/office/jobs/${jobId}/quote/approve`, { cookie: office, body: { version: 3 } });
check('phone approval needs a note', r.status === 400);
r = await call('POST', `/api/office/jobs/${jobId}/quote/approve`, { cookie: office, body: { version: 3, note: 'Chị Lan đồng ý qua điện thoại 10:05' } });
check('office records phone approval', r.status === 200 && r.data.quote_state === 'approved' && r.data.quote_decided_by === 'office');
r = await call('POST', `/api/tech/jobs/${jobId}/done`, { cookie: techA, body: { signed_name: 'Lan', cash_collected: 640000 } });
check('done', r.status === 200 && r.data.status === 'done' && r.data.warranty_until > new Date().toISOString(), r.data);
check('no QR when the technician took all in cash', r.data.pay === null);
sqldb.prepare(`update jobs set cash_collected = 140000 where id = ?`).run(jobId);
r = await call('GET', `/api/c/${tok}`);
check('customer gets QR for the rest', r.data.pay && r.data.pay.amount === 500000 && r.data.pay.note === 'PL00001' && r.data.pay.bank === 'Vietcombank', r.data.pay);
check('QR payload carries amount and note', r.data.pay.payload.includes('5406500000') && r.data.pay.payload.includes('0807PL00001') && r.data.pay.payload.endsWith(crc16(r.data.pay.payload.slice(0, -4))));

// ---------- SePay bank feed ----------
const sepay = (b, auth = 'Apikey sepay-test-key') =>
  call('POST', '/api/bank/sepay', { auth, body: { gateway: 'Vietcombank', transactionDate: '2026-12-11 10:00:00', accountNumber: '0123456789', subAccount: '', code: null, transferType: 'in', description: '', accumulated: 0, referenceCode: 'FT1', ...b } });
const txns = () => sqldb.prepare(`select count(*) n from bank_txns`).get().n;
r = await sepay({ id: 1001, content: 'PL00001 chuyen tien', transferAmount: 300000 }, '');
check('webhook without key refused', r.status === 401);
r = await sepay({ id: 1001, content: 'PL00001 chuyen tien', transferAmount: 300000 }, 'Apikey wrong');
check('webhook with wrong key refused', r.status === 401 && txns() === 0);
tg.length = 0;
r = await sepay({ id: 1001, content: 'PL00001 chuyen tien', transferAmount: 300000 });
check('matched transfer answers success', r.status === 200 && r.data.success === true);
check('alert says money arrived', tg.length === 1 && tg[0].includes('PL-00001') && tg[0].includes('300.000'));
r = await sepay({ id: 1001, content: 'PL00001 chuyen tien', transferAmount: 300000 });
check('same transaction twice stored once', r.data.success && txns() === 1 && tg.length === 1);
r = await call('GET', `/api/c/${tok}`);
check('customer sees transfer and the rest to pay', r.data.transfer_received === 300000 && r.data.pay.amount === 200000);
r = await call('POST', `/api/office/jobs/${jobId}/close`, { cookie: office, body: { amount: 640000, method: 'transfer' } });
check('closing as transfer before the money is in refused', r.status === 409 && r.data.error === 'transfer_not_received');
r = await sepay({ id: 1002, content: 'chuyen tien sua may lanh', transferAmount: 200000 });
const unmatched = sqldb.prepare(`select * from bank_txns where provider_id = '1002'`).get();
check('transfer without job code kept as unmatched', unmatched.state === 'unmatched' && unmatched.job_id === null);
r = await call('POST', `/api/office/bank/${unmatched.id}/ignore`, { cookie: office, body: {} });
check('ignoring needs a reason', r.status === 400);
r = await call('POST', `/api/office/bank/${unmatched.id}/attach`, { cookie: office, body: { code: 'pl00001', note: 'Khách ghi thiếu mã, đã gọi xác nhận' } });
check('office attaches unmatched transfer', r.status === 200);
r = await call('GET', `/api/office/jobs/${jobId}`, { cookie: office });
check('job shows both transfers, nothing left to pay', r.data.transfer_received === 500000 && r.data.transfers.length === 2 && r.data.pay === null);
r = await sepay({ id: 1003, content: 'PL00001', transferAmount: 1000, accountNumber: '999999' });
check('transfer into another account not matched', sqldb.prepare(`select state from bank_txns where provider_id = '1003'`).get().state === 'unmatched');
r = await sepay({ id: 1004, content: 'PL00001', transferAmount: 1000, transferType: 'out' });
check('money going out not stored', r.data.success && !sqldb.prepare(`select id from bank_txns where provider_id = '1004'`).get());
r = await call('GET', '/api/office/bank?state=unmatched', { cookie: office });
check('office lists unmatched transfers', r.status === 200 && r.data.length === 1);
r = await call('GET', '/api/office/bank', { cookie: techA });
check('tech cannot see bank feed', r.status === 403);
sqldb.prepare(`update jobs set cash_collected = 640000 where id = ?`).run(jobId);

// ---------- payment ----------
r = await call('GET', `/api/c/${tok}`);
check('customer sees done + warranty', r.data.status === 'done' && r.data.can_claim_warranty && !r.data.photos.some((p) => p.kind === 'signature'));
const sigId = sqldb.prepare(`select id from photos where kind = 'signature'`).get().id;
r = await call('GET', `/api/c/${tok}/photos/${sigId}`);
check('signature not served on customer link', r.status === 404);
r = await call('POST', `/api/office/jobs/${jobId}/close`, { cookie: office, body: { amount: 600000, method: 'cash' } });
check('different amount needs note', r.status === 400 && r.data.error === 'note_required_for_difference');
r = await call('POST', `/api/office/jobs/${jobId}/close`, { cookie: office, body: { amount: 640000, method: 'cash' } });
check('close', r.status === 200 && r.data.status === 'closed' && r.data.paid_amount === 640000);
r = await call('POST', `/api/tech/jobs/${jobId}/materials`, { cookie: techA, body: { name: 'x', qty: 1 } });
check('closed job is read-only for tech', r.status === 409);
tg.length = 0;
r = await sepay({ id: 1005, content: 'PL00001', transferAmount: 640000 });
check('transfer after close flagged as possible double payment', tg[0] && tg[0].includes('trả hai lần'));

// ---------- warranty ----------
r = await call('POST', `/api/c/${tok}/warranty`, { body: { description: 'Lại chảy nước' } });
check('warranty claim', r.status === 201 && r.data.code === 'PL-00002');
const wtok = r.data.token;
r = await call('GET', `/api/c/${wtok}`);
check('warranty job starts approved at 0', r.data.is_warranty === 1 && r.data.quote_state === 'approved' && r.data.quote_total === 0);
r = await call('POST', `/api/c/${tok}/warranty`, { body: { description: 'again' } });
check('one open warranty claim at a time', r.status === 409);

// ---------- cancel ----------
r = await call('POST', `/api/c/${wtok}/cancel`, { body: { reason: 'Tự hết' } });
check('customer cancels new job', r.status === 200 && r.data.status === 'cancelled');
r = await call('POST', '/api/office/jobs', {
  cookie: office,
  body: { customer_name: 'Anh Hùng', phone: '0988000111', address: '5 Hai Bà Trưng', description: 'Mất điện tầng 2' }
});
check('office creates phone job', r.status === 201 && r.data.token);
const j3 = r.data.id;
r = await call('POST', `/api/office/jobs/${j3}/cancel`, { cookie: office, body: {} });
check('office cancel needs reason', r.status === 400);
r = await call('PATCH', `/api/office/jobs/${j3}`, { cookie: office, body: { address: '7 Hai Bà Trưng', ver: 0 } });
check('edit job', r.status === 200 && r.data.address === '7 Hai Bà Trưng');
r = await call('PATCH', `/api/office/jobs/${j3}`, { cookie: office, body: { address: 'old', ver: 0 } });
check('stale edit refused', r.status === 409 && r.data.error === 'stale');

// ---------- technician cash ----------
r = await call('GET', '/api/office/cash', { cookie: office });
const cashA = r.data.find((t) => t.id === techAId);
check('office sees cash held by tech', r.status === 200 && cashA.held === 640000 && cashA.collected === 640000);
r = await call('GET', '/api/tech/home', { cookie: techA });
check('tech sees own cash held', r.data.cash.held === 640000);
r = await call('POST', `/api/office/cash/${techAId}`, { cookie: office, body: { amount: 700000 } });
check('handover above held refused', r.status === 409 && r.data.error === 'more_than_held');
tg.length = 0;
r = await call('POST', `/api/office/cash/${techAId}`, { cookie: office, body: { amount: 600000, note: 'Nộp cuối ngày' } });
check('office records handover', r.status === 200 && r.data.held === 40000 && r.data.handed === 600000);
check('handover alert', tg.length === 1 && tg[0].includes('600.000') && tg[0].includes('40.000'));
r = await call('GET', `/api/office/cash/${techAId}`, { cookie: office });
check('cash detail lists jobs and handovers', r.data.jobs.length === 1 && r.data.handovers.length === 1);
r = await call('POST', `/api/office/cash/${techAId}`, { cookie: techA, body: { amount: 1 } });
check('tech cannot record own handover', r.status === 403);
r = await call('POST', `/api/office/jobs/${jobId}/cash`, { cookie: office, body: { cash_collected: 1, note: 'x' } });
check('cash on closed job cannot be changed', r.status === 409);

// ---------- maintenance contracts ----------
const { addMonths, vnToday } = await import('../worker/contracts.js');
check('month math clamps month ends', addMonths('2026-01-31', 1) === '2026-02-28' && addMonths('2024-01-31', 1) === '2024-02-29' && addMonths('2026-11-30', 3) === '2027-02-28');
const today = vnToday();
const inDays = (n) => new Date(Date.parse(today + 'T00:00:00Z') + n * 86400000).toISOString().slice(0, 10);
const contract = { customer_name: 'Chị Mai', company: 'Cty ABC', phone: '0977000111', address: '20 Nguyễn Huệ', scope: 'Vệ sinh 4 máy lạnh văn phòng', interval_months: 3, visit_price: 800000, next_due: inDays(2), service_id: svc.id };
r = await call('POST', '/api/office/contracts', { cookie: office, body: contract });
check('office cannot add contract (prices)', r.status === 403);
r = await call('POST', '/api/office/contracts', { cookie: owner, body: { ...contract, interval_months: 0 } });
check('bad interval refused', r.status === 400);
r = await call('POST', '/api/office/contracts', { cookie: owner, body: contract });
check('owner adds contract', r.status === 201 && r.data.code === 'HD-0001');
const c1 = r.data.id;
tg.length = 0;
r = await call('POST', '/api/office/contracts/run', { cookie: office, body: {} });
check('due contract creates a job', r.status === 200 && r.data.created.length === 1, r.data);
const cjob = sqldb.prepare(`select * from jobs where contract_id = ?`).get(c1);
check('contract job priced and approved', cjob.quote_state === 'approved' && cjob.quote_total === 800000 && cjob.quote_decided_by === 'contract' && cjob.customer_name === 'Chị Mai (Cty ABC)');
check('contract job has the price line', sqldb.prepare(`select count(*) n from quote_items where job_id = ?`).get(cjob.id).n === 1);
check('contract alert', tg.some((t) => t.includes('HD-0001')));
check('next visit moved 3 months', sqldb.prepare(`select next_due from contracts where id = ?`).get(c1).next_due === addMonths(inDays(2), 3));
r = await call('POST', '/api/office/contracts/run', { cookie: office, body: {} });
check('nothing due twice', r.data.created.length === 0);
sqldb.prepare(`update contracts set next_due = ? where id = ?`).run(today, c1);
tg.length = 0;
r = await call('POST', '/api/office/contracts/run', { cookie: office, body: {} });
check('due again while last visit open: skipped and alerted', r.data.created.length === 0 && r.data.skipped.length === 1 && tg.some((t) => t.includes('chưa xong')));
r = await call('PATCH', `/api/office/contracts/${c1}`, { cookie: owner, body: { status: 'paused' } });
check('pause contract', r.status === 200);
r = await call('GET', '/api/office/contracts', { cookie: office });
check('contract list shows open visit', r.data[0].open_job === cjob.code && r.data[0].status === 'paused');

// prepaid contract with one last visit: job at 0 d, contract ends
r = await call('POST', '/api/office/contracts', { cookie: owner, body: { ...contract, visit_price: 0, next_due: today, end_date: today } });
const c2 = r.data.id;
const { default: worker } = await import('../worker/index.js');
const waits = [];
await worker.scheduled({}, env, { waitUntil: (p) => waits.push(p) });
await Promise.all(waits);
const c2job = sqldb.prepare(`select * from jobs where contract_id = ?`).get(c2);
check('daily cron creates prepaid visit at 0 đ', c2job && c2job.quote_state === 'approved' && c2job.quote_total === 0);
check('contract past its end date is ended', sqldb.prepare(`select status from contracts where id = ?`).get(c2).status === 'ended');

// office corrects cash the technician typed on a finished job
sqldb.prepare(`update jobs set status = 'done', tech_id = ?, cash_collected = 800000, done_at = ? where id = ?`).run(techBId, new Date().toISOString(), cjob.id);
r = await call('POST', `/api/office/jobs/${cjob.id}/cash`, { cookie: office, body: { cash_collected: 500000 } });
check('cash fix needs a reason', r.status === 400);
r = await call('POST', `/api/office/jobs/${cjob.id}/cash`, { cookie: office, body: { cash_collected: 500000, note: 'Khách chuyển khoản 300k' } });
check('office fixes job cash', r.status === 200 && r.data.cash_collected === 500000 && r.data.contract.code === 'HD-0001');
r = await call('GET', `/api/office/cash/${techBId}`, { cookie: office });
check('tech balance follows the fix', r.data.held === 500000);

// ---------- owner-only ----------
r = await call('GET', '/api/office/audit', { cookie: office });
check('audit owner only', r.status === 403);
r = await call('GET', '/api/office/audit', { cookie: owner });
check('audit has close', r.status === 200 && r.data.some((a) => a.action === 'close job'));
r = await call('PATCH', `/api/office/staff/${techAId}`, { cookie: owner, body: { is_active: false } });
r = await call('GET', '/api/tech/home', { cookie: techA });
check('deactivated tech signed out', r.status === 401);

check('job code found in messy notes', jobCodeIn('NGUYEN VAN A CK pl 12 sua dien') === 'PL-00012' && jobCodeIn('PL-00007') === 'PL-00007' && jobCodeIn('tien dien') === null);

// ---------- VietQR encoding ----------
check('CRC-16/CCITT-FALSE check value', crc16('123456789') === '29B1');
check('transfer note keeps letters and digits', transferNote('PL-00012') === 'PL00012');
const p = vietqrPayload({ bin: '970436', account: '0123456789', amount: 340000, note: 'PL00001' });
check(
  'VietQR payload layout',
  p.startsWith('000201010212' + '38540010A000000727' + '0124' + '0006970436' + '01100123456789' + '0208QRIBFTTA') &&
    p.includes('5303704' + '5406340000' + '5802VN' + '62110807PL00001' + '6304'),
  p
);

console.log(`${fails ? 'FAILED' : 'ok'}: ${pass} passed, ${fails} failed`);
process.exit(fails ? 1 : 0);
