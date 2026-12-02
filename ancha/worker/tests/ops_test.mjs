import { DatabaseSync } from 'node:sqlite';
import { readFileSync } from 'node:fs';
import crypto from 'node:crypto';
import { handleApi, runCron, backupNow } from './api.mjs';
const SCHEMA = process.env.SCHEMA, SEED = process.env.SEED;

// ---- D1 emulation over node:sqlite (same prepare/bind/first/all/run/batch surface) ----
const sqldb = new DatabaseSync(':memory:');
sqldb.exec('PRAGMA foreign_keys = ON;');
sqldb.exec(readFileSync(SCHEMA, 'utf8')); sqldb.exec(readFileSync(SEED, 'utf8'));
if (process.env.MIG) for (const f of process.env.MIG.split(',')) { sqldb.exec('BEGIN'); sqldb.exec(readFileSync(f, 'utf8')); sqldb.exec('COMMIT'); }
const norm = (a) => a.map((x) => (x === undefined ? null : x));
class Stmt {
  constructor(sql) { this.sql = sql; this.args = []; }
  bind(...a) { this.args = norm(a); return this; }
  async first() { return sqldb.prepare(this.sql).all(...this.args)[0] ?? null; }
  async all() { return { results: sqldb.prepare(this.sql).all(...this.args), meta: {} }; }
  async run() { if (/^\s*select/i.test(this.sql)) return { results: sqldb.prepare(this.sql).all(...this.args), meta: { changes: 0 } }; const r = sqldb.prepare(this.sql).run(...this.args); return { meta: { changes: Number(r.changes) } }; }
}
const DB = {
  prepare: (sql) => new Stmt(sql),
  async batch(stmts) {
    sqldb.exec('BEGIN');
    try {
      const out = [];
      for (const s of stmts) out.push(await s.run());
      sqldb.exec('COMMIT'); return out;
    } catch (e) { sqldb.exec('ROLLBACK'); throw e; }
  }
};

// ---- Cloudflare Access: a real RSA key so signature checks are exercised ----
const { privateKey, publicKey } = crypto.generateKeyPairSync('rsa', { modulusLength: 2048 });
const jwk = publicKey.export({ format: 'jwk' });
const TEAM = 'team.cloudflareaccess.com', AUD = 'aud-test-123';
const b64u = (buf) => Buffer.from(buf).toString('base64url');
function accessJwt({ email = 'owner@ancha.test', aud = AUD, exp = Math.floor(Date.now() / 1000) + 600, badSig = false } = {}) {
  const h = b64u(JSON.stringify({ alg: 'RS256', kid: 'k1' }));
  const p = b64u(JSON.stringify({ email, aud: [aud], exp }));
  const sig = crypto.sign('sha256', Buffer.from(h + '.' + p), privateKey);
  return h + '.' + p + '.' + (badSig ? b64u(Buffer.from('forged')) : b64u(sig));
}

// ---- outbound fetch: Turnstile and Access certs only ----
globalThis.fetch = async (url, opts) => {
  const u = String(url);
  if (u.includes('challenges.cloudflare.com')) return new Response(JSON.stringify({ success: opts.body.get('response') === 'ok' }));
  if (u.includes('/cdn-cgi/access/certs')) return new Response(JSON.stringify({ keys: [{ kid: 'k1', kty: 'RSA', n: jwk.n, e: jwk.e }] }));
  throw new Error('unexpected outbound ' + u);
};

const env = { DB, TURNSTILE_SECRET: 's', ORDER_TOKEN_SECRET: 'test-order-token-secret', MERCHANT_SLUG: 'ancha', ACCESS_TEAM_DOMAIN: TEAM, ACCESS_AUD: AUD };
const api = (method, path, { body, jwt, ip = '10.0.0.1' } = {}) => {
  const headers = { 'content-type': 'application/json', 'CF-Connecting-IP': ip };
  if (jwt) headers['Cf-Access-Jwt-Assertion'] = jwt;
  return handleApi(new Request('https://w' + path, { method, headers, body: body ? JSON.stringify(body) : undefined }), env);
};
const q1 = (sql, ...a) => sqldb.prepare(sql).get(...a);
let pass = 0, fails = 0;
const check = (name, ok, extra = '') => { if (ok) { pass++; console.log('PASS', name); } else { fails++; console.log('FAIL', name, extra); } };

// ---- ids from the seed ----
const pearl = q1(`select id from products where json_extract(name,'$.en') = 'Brown Sugar Pearl Fresh Milk'`).id;
const large = q1(`select id from options where json_extract(name,'$.en') = 'Large'`).id;
const sugar30 = q1(`select id from options where json_extract(name,'$.code') = '30%' and group_id in (select id from option_groups where json_extract(name,'$.en')='Sugar')`).id;
const ice50 = q1(`select id from options where json_extract(name,'$.code') = '50%' and group_id in (select id from option_groups where json_extract(name,'$.en')='Ice')`).id;
const sugar50 = q1(`select id from options where json_extract(name,'$.code') = '50%' and group_id in (select id from option_groups where json_extract(name,'$.en')='Sugar')`).id;
const pearlTop = q1(`select id from options where json_extract(name,'$.en') = 'Black Bubble'`).id;
const branch = q1(`select id from branches`).id;
const mango = q1(`select id from products where json_extract(name,'$.en') = 'Taiwan Milk Tea'`).id;
const item = (extra = {}) => ({ product_id: pearl, qty: 2, option_ids: [large, sugar30, ice50], ...extra });
const phone = '012 000 111';
let n = 0; const turn = () => 'ok';

const allDay = JSON.stringify(Object.fromEntries(['mon','tue','wed','thu','fri','sat','sun'].map((d) => [d, [['00:00','24:00']]])));
await DB.prepare(`update branches set open_hours = ?, accepts_delivery = 1, lat = 11.544, lng = 104.9165 where id = ?`).bind(allDay, branch).run();
await DB.prepare(`insert into staff (id, email, merchant_id, role, display_name) values ('st-o', 'owner@ancha.test', (select id from merchants), 'owner', 'Owner')`).run();
const owner = accessJwt();
const call = async (method, path, opts = {}) => {
  const headers = { 'content-type': 'application/json', 'CF-Connecting-IP': '10.0.0.9' };
  if (opts.jwt) headers['Cf-Access-Jwt-Assertion'] = opts.jwt;
  if (opts.cookie) headers['Cookie'] = opts.cookie;
  const r = await handleApi(new Request('https://w' + path, { method, headers, body: opts.body ? JSON.stringify(opts.body) : undefined }), env);
  let j = null; try { j = await r.clone().json(); } catch {}
  return { r, j, status: r.status };
};
const near = { lat: 11.5500, lng: 104.9200 };
const place = (extra = {}) => call('POST', '/api/orders', { body: { branch_id: branch, phone: '012 777 001', name: 'Mey', turnstile: 'ok', items: [item({ qty: 2 })], client_request_id: crypto.randomUUID(), ...extra } });
const act = (o, a, body) => call('POST', `/api/orders/${o.code}/${a}?t=${o.access_token}`, { body });
const track = (o) => call('GET', `/api/orders/${o.code}?t=${o.access_token}`);
const idOf = (o) => q1(`select id from orders where code = ?`, o.code).id;
const status = (o, s) => call('POST', `/api/store/orders/${idOf(o)}/status`, { jwt: owner, body: { status: s } });
const complete = async (o) => { for (const s of ['accepted', 'preparing', 'ready', 'completed']) await status(o, s); };

// ---- customer cancel + promo returned ----
const a1 = (await place({ promo_code: 'ANCHA10' })).j;
check('order with promo placed', a1.discount_cents > 0, JSON.stringify(a1));
{ const r = await act(a1, 'cancel', { reason: 'ordered twice' }); const o = q1(`select status, cancelled_by from orders where code = ?`, a1.code);
  check('customer cancels a new order', r.j.status === 'cancelled' && o.status === 'cancelled' && o.cancelled_by === 'customer', JSON.stringify(o)); }
{ const r = await place({ promo_code: 'ANCHA10' }); check('promo code usable again after the cancel', r.status === 201 && r.j.discount_cents > 0, JSON.stringify(r.j)); await act(r.j, 'cancel', {}); }
const a2 = (await place()).j; await status(a2, 'accepted');
{ const r = await act(a2, 'cancel', {}); check('cannot cancel once the shop accepted', r.j.error === 'not_cancellable'); }
{ const r = await call('POST', `/api/orders/${a2.code}/cancel?t=${'B'.repeat(32)}`, { body: {} }); check('cancel with a wrong token is refused', r.status === 404); }

// ---- shop reject marks who and returns promo ----
const a3 = (await place({ promo_code: 'ANCHA10' })).j;
await status(a3, 'cancelled');
check('shop cancel recorded as shop', q1(`select cancelled_by from orders where code = ?`, a3.code).cancelled_by === 'shop');
check('shop cancel gives the promo back', !q1(`select 1 x from promo_uses where order_id = ?`, idOf(a3)));

// ---- auto-cancel by cron ----
const a4 = (await place()).j;
const a5 = (await place({ scheduled_at: new Date(Date.now() + 5 * 3600e3).toISOString() })).j;
await DB.prepare(`update orders set created_at = ? where code in (?, ?)`).bind(new Date(Date.now() - 15 * 60e3).toISOString(), a4.code, a5.code).run();
{ const out = await runCron(env, '*/5 * * * *'); const o = q1(`select status, cancelled_by, cancel_reason from orders where code = ?`, a4.code);
  check('cron cancels an order nobody accepted in 10 min', o.status === 'cancelled' && o.cancelled_by === 'system' && out.cancelled >= 1, JSON.stringify(o));
  check('cron leaves an order scheduled for later', q1(`select status from orders where code = ?`, a5.code).status === 'placed');
  const t = await track(a4); check('customer sees why it was cancelled', /could not accept/.test(t.j.cancel_reason)); }
await status(a5, 'cancelled');

// ---- rating ----
const b1 = (await place()).j;
{ const r = await act(b1, 'rating', { stars: 5 }); check('rating before completion refused', r.j.error === 'not_completed'); }
await complete(b1);
{ const r = await act(b1, 'rating', { stars: 6 }); check('stars outside 1..5 refused', r.status === 400); }
{ const r = await act(b1, 'rating', { stars: 4, rider_stars: 5 }); check('rider stars on a pick-up order refused', r.status === 400); }
{ const r = await act(b1, 'rating', { stars: 4, comment: 'good, a bit sweet' }); check('rating saved', r.status === 201); }
{ const r = await act(b1, 'rating', { stars: 1 }); check('rating only once', r.status === 409 && r.j.error === 'already_rated'); }
{ const t = await track(b1); check('tracking shows the rating', t.j.rating && t.j.rating.stars === 4); }
{ const r = await call('GET', '/api/admin/ratings', { jwt: owner }); check('admin ratings summary', r.j.summary.n === 1 && r.j.summary.avg === 4); }

// ---- complaint and refund ----
const c1 = (await place()).j;
{ const r = await act(c1, 'ticket', { kind: 'late', message: 'still waiting' }); check('complaint on a new order: cancel instead', r.j.error === 'cancel_instead'); }
await complete(c1);
{ const r = await act(c1, 'ticket', { kind: 'nope', message: 'hello there' }); check('unknown complaint kind refused', r.status === 400); }
const tk = await act(c1, 'ticket', { kind: 'wrong_item', message: 'got the small size, paid for large' });
check('complaint created', tk.status === 201);
const tid = tk.j.id;
{ const r = await call('PATCH', `/api/admin/tickets/${tid}`, { jwt: owner, body: { status: 'resolved', refund_cents: c1.total_cents + 1 } }); check('refund above the order total refused', r.status === 400); }
{ const r = await call('PATCH', `/api/admin/tickets/${tid}`, { jwt: owner, body: { status: 'resolved', refund_cents: 100, reply: 'Sorry! $1 back at the counter.' } });
  check('complaint resolved with a $1 refund', r.j.status === 'resolved' && r.j.refund_cents === 100); }
{ const r = await call('PATCH', `/api/admin/tickets/${tid}`, { jwt: owner, body: { status: 'rejected' } }); check('a resolved complaint cannot change', r.status === 409); }
{ const t = await track(c1); check('customer sees the reply and refund', t.j.tickets[0].reply.startsWith('Sorry') && t.j.tickets[0].refund_cents === 100); }
{ const r = await call('GET', '/api/admin/report?range=today', { jwt: owner }); check('report shows refunds', r.j.refunds_cents === 100 && r.j.rating.n === 1, JSON.stringify([r.j.refunds_cents, r.j.rating])); }

// ---- day close ----
{ const s = (await call('GET', `/api/store/day-close?branch_id=${branch}`, { jwt: owner })).j;
  const pickupDone = q1(`select coalesce(sum(o.total_cents),0) c from orders o where o.status='completed' and o.mode='pickup'`).c;
  check('day summary: pick-up cash minus refunds', s.pickup_cash_cents === pickupDone && s.refunds_cents === 100 && s.expected_cents === pickupDone - 100, JSON.stringify(s));
  const r = await call('POST', `/api/store/day-close?branch_id=${branch}`, { jwt: owner, body: { counted_cents: s.expected_cents - 50, note: 'coins' } });
  check('day closed, difference recorded', r.j.difference_cents === -50);
  const again = await call('POST', `/api/store/day-close?branch_id=${branch}`, { jwt: owner, body: { counted_cents: 0 } });
  check('the same day cannot be closed twice', again.status === 409);
  const list = await call('GET', '/api/admin/day-closes', { jwt: owner }); check('admin sees the close', list.j.length === 1 && list.j[0].closed_by === 'owner@ancha.test'); }

// ---- audit log ----
await call('PATCH', '/api/admin/store', { jwt: owner, body: { phone: '+855 61 619 088' } });
{ const r = await call('GET', '/api/admin/audit', { jwt: owner }); const row = r.j.find((x) => x.action === 'PATCH store');
  check('admin change written to the audit log with who and what', row && row.actor === 'owner@ancha.test' && row.detail.includes('619 088'), JSON.stringify(r.j.slice(0, 2))); }

// ---- riders: pay, seen, blocked numbers ----
await call('PATCH', '/api/admin/store', { jwt: owner, body: { delivery_settings: { radius_km: 4, tiers: [[2, 50], [4, 100]], min_cents: 500, cutoff_min: 30, rider_pay_cents: 100, rider_pay_per_km_cents: 20 } } });
const rid = (await call('POST', '/api/admin/riders', { jwt: owner, body: { name: 'Vibol', phone: '011 222 333' } })).j;
const lg = await call('POST', '/api/rider/login', { body: { phone: '011222333', pin: rid.pin } }); const ck = (lg.r.headers.get('set-cookie') || '').split(';')[0];
await call('POST', '/api/rider/shift/start', { cookie: ck });
const deliver = async (phone, finish) => {
  const o = (await place({ phone, mode: 'delivery', address: 'St. 155 no. 3', ...near })).j;
  for (const s of ['accepted', 'preparing', 'ready']) await status(o, s);
  await call('POST', `/api/store/orders/${idOf(o)}/assign`, { jwt: owner, body: { rider_id: rid.id } });
  return o;
};
const d1 = await deliver('012 777 002');
{ const before = q1(`select rider_seen_at from orders where code = ?`, d1.code).rider_seen_at;
  await call('POST', `/api/rider/orders/${idOf(d1)}/seen`, { cookie: ck, body: {} }); await call('POST', `/api/rider/orders/${idOf(d1)}/seen`, { cookie: ck, body: {} });
  const o = q1(`select rider_seen_at from orders where code = ?`, d1.code);
  check('rider "Got it" recorded once', before === null && o.rider_seen_at && q1(`select count(*) n from order_events where order_id = ? and status = 'seen'`, idOf(d1)).n === 1); }
await call('POST', `/api/rider/orders/${idOf(d1)}/pickup`, { cookie: ck, body: near });
await call('POST', `/api/rider/orders/${idOf(d1)}/deliver`, { cookie: ck, body: { code: d1.delivery_code } });
{ const o = q1(`select rider_pay_cents, delivery_km from orders where code = ?`, d1.code);
  check('rider pay = $1.00 + $0.20 per km', o.rider_pay_cents === 100 + Math.round(o.delivery_km * 20), JSON.stringify(o));
  const me = await call('GET', '/api/rider/me', { cookie: ck }); check('rider sees earnings today and this shift', me.j.earnings_today_cents === o.rider_pay_cents && me.j.earnings_shift_cents === o.rider_pay_cents); }
{ const r = await call('GET', `/api/store/riders?branch_id=${branch}`, { jwt: owner }); const v = r.j.find((x) => x.name === 'Vibol');
  check('counter gets rider position for the suggestion', v && v.lat != null && v.seen_at); }
// two "not answering" failures block the number from delivery
for (let i = 0; i < 2; i++) {
  const o = await deliver('012 777 009');
  await call('POST', `/api/rider/orders/${idOf(o)}/pickup`, { cookie: ck, body: near });
  await call('POST', `/api/rider/orders/${idOf(o)}/fail`, { cookie: ck, body: { reason: 'not_answering' } });
  await status(o, 'cancelled');
}
{ const r = await place({ phone: '012 777 009', mode: 'delivery', address: 'St. 155 no. 3', ...near }); check('number with 2 unanswered deliveries cannot order delivery', r.j.error === 'phone_blocked'); }
{ const r = await place({ phone: '012 777 009' }); check('the same number can still order pick up', r.status === 201); await act(r.j, 'cancel', {}); }
{ const r = await call('GET', '/api/admin/blocked', { jwt: owner }); check('admin sees the automatic block', r.j.some((x) => x.phone === '+85512777009' && x.created_by === 'system')); }
await call('DELETE', '/api/admin/blocked/' + encodeURIComponent('+85512777009'), { jwt: owner });
{ const r = await place({ phone: '012 777 009', mode: 'delivery', address: 'St. 155 no. 3', ...near }); check('unblocked number can order delivery again', r.status === 201, JSON.stringify(r.j)); await act(r.j, 'cancel', {}); }
{ const r = await call('POST', '/api/admin/blocked', { jwt: owner, body: { phone: '012 999 888', reason: 'fake orders' } }); check('owner blocks a number by hand', r.status === 201); }

// ---- other channels ----
{ const day = new Date(Date.now() + 7 * 3600e3).toISOString().slice(0, 10);
  const r = await call('PUT', '/api/admin/channels', { jwt: owner, body: { day, channel: 'grab', orders: 12, gross_cents: 4200, net_cents: 3000 } });
  const g = await call('GET', '/api/admin/channels?range=week', { jwt: owner });
  check('Grab day saved and compared with the own app', r.status === 200 && g.j.rows[0].net_cents === 3000 && g.j.own_app.n >= 1, JSON.stringify(g.j.own_app));
  const bad = await call('PUT', '/api/admin/channels', { jwt: owner, body: { day: 'x', channel: 'grab', orders: 1, gross_cents: 1, net_cents: 1 } }); check('bad day refused', bad.status === 400); }

// ---- cron: forgotten shift, backup ----
await DB.prepare(`update rider_shifts set started_at = ? where ended_at is null`).bind(new Date(Date.now() - 30 * 3600e3).toISOString()).run();
{ const out = await runCron(env, '*/5 * * * *'); check('cron ends a shift left open from an earlier day', out.shifts_closed === 1 && !q1(`select 1 x from rider_shifts where ended_at is null`)); }
{ const store = new Map(); for (let i = 1; i <= 31; i++) store.set(`backups/ancha-2026-10-${String(i).padStart(2, '0')}.json`, 'x');
  const fakeR2 = { async put(k, v) { store.set(k, v); }, async list({ prefix }) { return { objects: [...store.keys()].filter((k) => k.startsWith(prefix)).map((key) => ({ key })) }; }, async delete(k) { store.delete(k); } };
  const out = await backupNow({ ...env, MEDIA: fakeR2 });
  const saved = JSON.parse(store.get(out.key));
  check('backup holds every table with rows', out.rows > 50 && saved.tables.orders.length > 5 && saved.tables.customers.length > 0, JSON.stringify(out));
  check('backup does not include rider sessions', !('rider_sessions' in saved.tables));
  check('only the 30 newest backups are kept', [...store.keys()].length === 30);
  const r = await call('GET', '/api/admin/backups', { jwt: owner }); check('admin sees the backup', r.j[0].key === out.key); }
{ const r = await call('GET', '/api/health'); check('health check answers with the database', r.j.ok === true); }
{ const r = await call('GET', '/api/admin/audit', { jwt: accessJwt({ email: 'nobody@x.test' }) }); check('audit log needs an admin', r.status === 403); }

console.log(`\nOperations: ${pass} passed, ${fails} failed`);
process.exit(fails ? 1 : 0);
