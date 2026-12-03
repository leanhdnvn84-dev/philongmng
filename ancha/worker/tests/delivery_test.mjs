import { DatabaseSync } from 'node:sqlite';
import { readFileSync } from 'node:fs';
import crypto from 'node:crypto';
import { handleApi } from './api.mjs';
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
await DB.prepare(`update branches set open_hours = ? where id = ?`).bind(allDay, branch).run();
const owner = accessJwt();
await DB.prepare(`insert into staff (id, email, merchant_id, role, display_name) values ('st-o', 'owner@ancha.test', (select id from merchants), 'owner', 'Owner')`).run();
const small = q1(`select id from options where json_extract(name,'$.en') = 'Small'`).id;
const STORE = { lat: 11.5440, lng: 104.9165 };
const near = { lat: 11.5500, lng: 104.9200 };     // ~0.75 km straight, ~1 km road
const mid = { lat: 11.5600, lng: 104.9165 };      // ~1.8 km straight, ~2.3 km road
const far = { lat: 11.6200, lng: 104.9165 };      // ~8 km
const call = async (method, path, opts = {}) => {
  const headers = { 'content-type': 'application/json', 'CF-Connecting-IP': '10.0.0.9' };
  if (opts.jwt) headers['Cf-Access-Jwt-Assertion'] = opts.jwt;
  if (opts.cookie) headers['Cookie'] = opts.cookie;
  const r = await handleApi(new Request('https://w' + path, { method, headers, body: opts.body ? JSON.stringify(opts.body) : undefined }), env);
  let j = null; try { j = await r.clone().json(); } catch {}
  return { r, j, status: r.status };
};
const order = (extra = {}) => call('POST', '/api/orders', { body: { branch_id: branch, phone: '012 555 777', name: 'Dee', turnstile: 'ok', items: [item({ qty: 2 })],
  client_request_id: crypto.randomUUID(), mode: 'delivery', address: 'St. 155, house 42', delivery_note: 'blue gate', ...near, ...extra } });
const status = (id, s, jwt = owner) => call('POST', `/api/store/orders/${id}/status`, { jwt, body: { status: s } });

// owner turns delivery on
{ const r = await call('PATCH', '/api/admin/store', { jwt: owner, body: { accepts_delivery: true, ...STORE, delivery_settings: { radius_km: 4, tiers: [[2, 50], [4, 100]], min_cents: 500, cutoff_min: 30 } } });
  check('admin: delivery settings saved', r.status === 200, JSON.stringify(r.j)); }
{ const r = await call('PATCH', '/api/admin/store', { jwt: owner, body: { delivery_settings: { radius_km: 4, tiers: [[4, 100], [2, 50]], min_cents: 500, cutoff_min: 30 } } });
  check('admin: tiers out of order refused', r.status === 400); }
// riders
const add = await call('POST', '/api/admin/riders', { jwt: owner, body: { name: 'Sokha', phone: '012 888 431' } });
check('admin: rider created with a 6-digit PIN shown once', add.status === 201 && /^\d{6}$/.test(add.j.pin), JSON.stringify(add.j));
const add2 = await call('POST', '/api/admin/riders', { jwt: owner, body: { name: 'Dara', phone: '096 410 225' } });
check('pin is stored hashed, not plain', !q1(`select 1 x from riders where pin_hash = ?`, add.j.pin));
{ const r = await call('GET', '/api/menu?slug=ancha'); check('menu: delivery enabled but not available with no rider on shift', r.j.branches[0].delivery.enabled && !r.j.branches[0].delivery.available); }
{ const r = await order(); check('order: no rider on shift -> no_riders', r.j.error === 'no_riders', JSON.stringify(r.j)); }

// rider sign in
{ const r = await call('POST', '/api/rider/login', { body: { phone: '012888431', pin: add.j.pin === '000000' ? '111111' : '000000' } });
  check('rider: wrong PIN refused with tries left', r.status === 401 && r.j.tries_left === 9, JSON.stringify(r.j)); }
const login = async (phone, pin) => { const r = await call('POST', '/api/rider/login', { body: { phone, pin } }); const c = r.r.headers.get('set-cookie') || ''; return { ...r, cookie: c.split(';')[0], raw: c }; };
const s1 = await login('012 888 431', add.j.pin);
check('rider: sign in sets HttpOnly Secure cookie scoped to /api/rider', s1.status === 200 && /HttpOnly/.test(s1.raw) && /Secure/.test(s1.raw) && /Path=\/api\/rider/.test(s1.raw), s1.raw);
const s2 = await login('096410225', add2.j.pin);
{ const r = await call('GET', '/api/rider/me', {}); check('rider: no cookie -> 401', r.status === 401); }
{ const r = await call('POST', '/api/rider/shift/start', { cookie: s1.cookie }); check('rider: shift started', r.status === 201 && r.j.ended_at === null); }
{ const r = await call('POST', '/api/rider/shift/start', { cookie: s1.cookie }); check('rider: starting again returns the same open shift', r.status === 200); }
{ const r = await call('GET', '/api/menu?slug=ancha'); check('menu: delivery available with a rider on shift', r.j.branches[0].delivery.available === true); }

// quotes and order rules
{ const r = await call('GET', `/api/delivery/quote?branch_id=${branch}&lat=${near.lat}&lng=${near.lng}`); check('quote: near is ok, $0.50', r.j.ok && r.j.fee_cents === 50, JSON.stringify(r.j)); }
{ const r = await call('GET', `/api/delivery/quote?branch_id=${branch}&lat=${mid.lat}&lng=${mid.lng}`); check('quote: ~2.3 km is $1.00', r.j.ok && r.j.fee_cents === 100, JSON.stringify(r.j)); }
{ const r = await call('GET', `/api/delivery/quote?branch_id=${branch}&lat=${far.lat}&lng=${far.lng}`); check('quote: far is outside area', !r.j.ok && r.j.reason === 'outside_area'); }
{ const r = await order({ ...far }); check('order: outside area refused', r.j.error === 'outside_area'); }
{ const r = await order({ items: [{ product_id: pearl, qty: 1, option_ids: [small, sugar30, ice50] }] });
  check('order: below $5 minimum refused', String(r.j.error).startsWith('delivery_min:500'), JSON.stringify(r.j)); }
{ const r = await order({ lat: 'x' }); check('order: bad location refused', r.j.error === 'bad_location'); }
{ const r = await order({ address: '' }); check('order: address required', r.j.error === 'address_required'); }
{ const r = await order({ scheduled_at: new Date(Date.now() + 3600e3).toISOString() }); check('order: scheduled delivery refused', r.j.error === 'delivery_asap_only'); }
const o1 = await order();
check('order: delivery placed, total = subtotal + fee, has 4-digit code', o1.status === 201 && o1.j.total_cents === o1.j.subtotal_cents + 50 && o1.j.delivery_fee_cents === 50 && /^\d{4}$/.test(o1.j.delivery_code), JSON.stringify(o1.j));
const id1 = q1(`select id from orders where code = ?`, o1.j.code).id;
{ const r = await call('GET', `/api/orders/${o1.j.code}?t=${o1.j.access_token}`); check('track: delivery block, no rider yet, no location', r.j.delivery && r.j.delivery.rider === null && r.j.delivery.location === null && r.j.delivery.code === o1.j.delivery_code); }

// counter
const rid1 = add.j.id, rid2 = add2.j.id;
{ const r = await call('POST', `/api/store/orders/${id1}/assign`, { jwt: owner, body: { rider_id: rid1 } }); check('assign: refused while order is only placed', r.j.error === 'cannot_assign'); }
await status(id1, 'accepted'); await status(id1, 'preparing');
{ const r = await call('POST', `/api/store/orders/${id1}/assign`, { jwt: owner, body: { rider_id: rid2 } }); check('assign: rider not on shift refused', r.j.error === 'rider_not_on_shift'); }
{ const r = await call('POST', `/api/store/orders/${id1}/assign`, { jwt: owner, body: { rider_id: rid1 } }); check('assign: ok while preparing', r.status === 200 && r.j.rider_name === 'Sokha'); }
{ const r = await call('POST', `/api/rider/orders/${id1}/pickup`, { cookie: s1.cookie, body: near }); check('rider: cannot pick up before ready', r.j.error === 'not_ready'); }
await status(id1, 'ready');
{ const r = await status(id1, 'ready'); check('status: same move twice is refused', r.status === 400); }
check('events: one ready event despite the double tap', q1(`select count(*) n from order_events where order_id = ? and status = 'ready'`, id1).n === 1);
{ const r = await status(id1, 'completed'); check('status: counter cannot complete a delivery order', r.j.error === 'delivery_needs_rider'); }
{ const r = await call('POST', `/api/rider/orders/${id1}/pickup`, { cookie: s2.cookie, body: near }); check('rider: another rider cannot touch it', r.status === 404); }
{ const r = await call('POST', '/api/rider/location', { cookie: s1.cookie, body: STORE }); check('location: not stored while carrying nothing', r.j.tracking === false && !q1(`select 1 x from rider_locations where rider_id = ?`, rid1)); }
{ const r = await call('GET', '/api/rider/me', { cookie: s1.cookie }); check('rider: sees the assigned order with address and items', r.j.orders.length === 1 && r.j.orders[0].delivery_address === 'St. 155, house 42' && r.j.orders[0].items.length === 1); }
{ const r = await call('POST', `/api/rider/orders/${id1}/pickup`, { cookie: s1.cookie, body: STORE }); check('rider: picked up -> out_for_delivery', r.j.status === 'out_for_delivery'); }
{ const r = await call('GET', `/api/orders/${o1.j.code}?t=${o1.j.access_token}`); check('track: rider name and live location shown, rider phone hidden', r.j.status === 'out_for_delivery' && r.j.delivery.rider.name === 'Sokha' && !('phone' in r.j.delivery.rider) && r.j.delivery.location && r.j.delivery.location.age_s <= 2, JSON.stringify(r.j.delivery)); }
{ const r = await call('POST', '/api/rider/location', { cookie: s1.cookie, body: near }); check('location: second update within 4 s is throttled', r.j.throttled === true); }
// rider went to Google Maps for 3 minutes
const past = (s) => new Date(Date.now() - s * 1000).toISOString();
await DB.prepare(`update rider_locations set at = ? where rider_id = ?`).bind(past(180), rid1).run();
await DB.prepare(`update orders set picked_up_at = ? where id = ?`).bind(past(300), id1).run();
{ const r = await call('GET', `/api/store/orders?branch_id=${branch}`, { jwt: owner }); const o = r.j.find((x) => x.id === id1);
  check('counter: lost signal flagged after 2 min', o.signal_lost_s >= 170 && o.rider_name === 'Sokha', JSON.stringify(o)); }
{ const r = await call('GET', `/api/orders/${o1.j.code}?t=${o1.j.access_token}`); check('track: stale location reports its age', r.j.delivery.location.age_s >= 170); }
{ await call('POST', '/api/rider/location', { cookie: s1.cookie, body: { ...near, accuracy: 12 } });
  const o = q1(`select signal_gaps, signal_lost_seconds from orders where id = ?`, id1);
  check('location: the 3-minute gap is counted on the order', o.signal_gaps === 1 && o.signal_lost_seconds >= 170, JSON.stringify(o)); }
{ const r = await call('GET', `/api/store/stats?branch_id=${branch}`, { jwt: owner }); check('stats: on the way and riders on shift', r.j.on_the_way === 1 && r.j.riders_on_shift === 1, JSON.stringify(r.j)); }
{ const r = await call('POST', '/api/rider/shift/end', { cookie: s1.cookie }); check('rider: cannot end shift while carrying an order', r.j.error === 'active_orders'); }
// delivery code
const wrong = o1.j.delivery_code === '0000' ? '1111' : '0000';
{ const r = await call('POST', `/api/rider/orders/${id1}/deliver`, { cookie: s1.cookie, body: { code: wrong } }); check('deliver: wrong code refused, 4 tries left', r.j.error === 'bad_code' && r.j.tries_left === 4); }
{ const r = await call('POST', `/api/rider/orders/${id1}/deliver`, { cookie: s1.cookie, body: { code: o1.j.delivery_code, ...near } });
  check('deliver: right code completes and records cash', r.j.status === 'completed' && r.j.cash_collected_cents === o1.j.total_cents, JSON.stringify(r.j)); }
check('deliver: loyalty points once', q1(`select count(*) n, sum(points) p from loyalty_ledger where order_id = ?`, id1).n === 1);
check('deliver: history has assigned, out_for_delivery, completed once each',
  ['assigned', 'out_for_delivery', 'completed'].every((s) => q1(`select count(*) n from order_events where order_id = ? and status = ?`, id1, s).n === 1));
{ const r = await call('GET', `/api/orders/${o1.j.code}?t=${o1.j.access_token}`); check('track: after delivery no location and no code', r.j.status === 'completed' && r.j.delivery.location === null && r.j.delivery.code === null); }

// failed delivery, sent again, closed by counter
const o2 = await order({ ...mid });
const id2 = q1(`select id from orders where code = ?`, o2.j.code).id;
await status(id2, 'accepted'); await status(id2, 'preparing'); await status(id2, 'ready');
await call('POST', `/api/store/orders/${id2}/assign`, { jwt: owner, body: { rider_id: rid1 } });
await call('POST', `/api/rider/orders/${id2}/pickup`, { cookie: s1.cookie, body: STORE });
{ const r = await call('POST', `/api/rider/orders/${id2}/fail`, { cookie: s1.cookie, body: { reason: 'nope' } }); check('fail: unknown reason refused', r.status === 400); }
{ const r = await call('POST', `/api/rider/orders/${id2}/fail`, { cookie: s1.cookie, body: { reason: 'not_answering', note: 'called twice' } }); check('fail: delivery_failed with reason', r.j.status === 'delivery_failed'); }
{ const r = await status(id2, 'ready'); const o = q1(`select status, rider_id, picked_up_at from orders where id = ?`, id2);
  check('counter: failed order sent again, rider cleared', r.status === 200 && o.status === 'ready' && o.rider_id === null && o.picked_up_at === null, JSON.stringify(o)); }
await call('POST', `/api/store/orders/${id2}/assign`, { jwt: owner, body: { rider_id: rid1 } });
await call('POST', `/api/rider/orders/${id2}/pickup`, { cookie: s1.cookie, body: STORE });
{ const r = await call('POST', `/api/store/orders/${id2}/confirm-delivered`, { jwt: owner, body: { note: 'phone died' } });
  const ev = q1(`select actor, note from order_events where order_id = ? and status = 'completed'`, id2);
  check('counter override: completed, staff named in history', r.j.status === 'completed' && ev.actor === 'owner@ancha.test' && /without code/.test(ev.note), JSON.stringify(ev)); }
// a third order failed and cancelled
const o3 = await order();
const id3 = q1(`select id from orders where code = ?`, o3.j.code).id;
await status(id3, 'accepted'); await status(id3, 'preparing'); await status(id3, 'ready');
await call('POST', `/api/store/orders/${id3}/assign`, { jwt: owner, body: { rider_id: rid1 } });
await call('POST', `/api/rider/orders/${id3}/pickup`, { cookie: s1.cookie, body: STORE });
await call('POST', `/api/rider/orders/${id3}/fail`, { cookie: s1.cookie, body: { reason: 'wrong_address' } });
{ const r = await status(id3, 'cancelled'); check('counter: failed order can be cancelled', r.j.status === 'cancelled'); }

// end of shift and cash hand-over
const expected = o1.j.total_cents + o2.j.total_cents;
{ const r = await call('GET', '/api/rider/me', { cookie: s1.cookie }); check('rider: cash held is the sum of delivered cash', r.j.cash_held_cents === expected, JSON.stringify([r.j.cash_held_cents, expected])); }
{ const r = await call('POST', '/api/rider/shift/end', { cookie: s1.cookie }); check('rider: shift ended with expected cash', r.j.cash_expected_cents === expected && r.j.ended_at); }
const shifts = await call('GET', `/api/store/shifts?branch_id=${branch}`, { jwt: owner });
const sh = shifts.j[0];
check('counter: ended shift waiting for confirmation', sh && sh.confirmed_at === null && sh.delivered === 2 && sh.failed === 1, JSON.stringify(sh));
{ const r = await call('POST', `/api/store/shifts/${sh.id}/confirm`, { jwt: owner, body: { received_cents: expected - 300, note: 'short' } }); check('counter: hand-over recorded with difference', r.j.difference_cents === -300); }
{ const r = await call('POST', `/api/store/shifts/${sh.id}/confirm`, { jwt: owner, body: { received_cents: expected } }); check('counter: cannot confirm twice', r.j.error === 'already_confirmed'); }
{ const r = await call('GET', '/api/admin/shifts', { jwt: owner }); check('admin: shift list shows received and expected', r.j[0].cash_received_cents === expected - 300 && r.j[0].confirmed_by === 'owner@ancha.test'); }
{ const r = await call('GET', '/api/menu?slug=ancha'); check('menu: no rider on shift again -> not available', r.j.branches[0].delivery.available === false); }

// admin views
{ const r = await call('GET', '/api/admin/orders?mode=delivery', { jwt: owner }); check('admin orders: 3 delivery orders, revenue of completed', r.j.orders.length === 3 && r.j.totals.revenue_cents === expected, JSON.stringify(r.j.totals)); }
{ const r = await call('GET', '/api/admin/orders?q=555777', { jwt: owner }); check('admin orders: search by phone digits', r.j.orders.length === 3); }
{ const r = await call('GET', `/api/admin/orders?q=${o2.j.code}`, { jwt: owner }); check('admin orders: search by code', r.j.orders.length === 1 && r.j.orders[0].code === o2.j.code); }
{ const r = await call('GET', `/api/admin/orders/${id1}`, { jwt: owner }); check('admin order detail: events and no delivery code', r.j.order_events.length >= 6 && r.j.delivery_code === undefined && r.j.rider_name === 'Sokha'); }
{ const r = await call('GET', '/api/admin/riders', { jwt: owner }); const s = r.j.find((x) => x.name === 'Sokha');
  check('admin riders: today delivered and lost-signal seconds', s.delivered_today === 2 && s.signal_lost_s_today >= 170, JSON.stringify(s)); }

// security
{ const r = await call('PATCH', `/api/admin/riders/${rid2}`, { jwt: owner, body: { is_active: false } });
  const me = await call('GET', '/api/rider/me', { cookie: s2.cookie }); check('deactivated rider is signed out at once', r.status === 200 && me.status === 401); }
{ const r = await call('PATCH', `/api/admin/riders/${rid1}`, { jwt: owner, body: { reset_pin: true } });
  const me = await call('GET', '/api/rider/me', { cookie: s1.cookie }); const again = await login('012888431', r.j.pin);
  check('PIN reset signs out old sessions; new PIN works', /^\d{6}$/.test(r.j.pin) && me.status === 401 && again.status === 200); }
{ let last; for (let i = 0; i < 10; i++) last = await login('012888431', '999999' === add.j.pin ? '888888' : '999999');
  const locked = await login('012888431', '123456');
  check('10 wrong PINs lock new sign-ins for 15 min', last.status === 401 && locked.status === 429 && locked.j.error === 'locked', JSON.stringify(locked.j)); }
{ const r = await call('GET', '/api/rider/me', { cookie: 'ancha_rider=' + 'a'.repeat(64) }); check('forged session token refused', r.status === 401); }
{ const r = await call('POST', '/api/store/orders/' + id1 + '/assign', { body: { rider_id: rid1 } }); check('counter routes need Access', r.status === 401); }
{ const bar = accessJwt({ email: 'bar@ancha.test' });
  await DB.prepare(`insert into staff (id, email, merchant_id, role, display_name) values ('st-b', 'bar@ancha.test', (select id from merchants), 'barista', 'Bar')`).run();
  const r = await call('POST', '/api/admin/riders', { jwt: bar, body: { name: 'X', phone: '011223344' } }); check('barista cannot add riders', r.status === 403); }
// pickup orders still work unchanged
{ const r = await call('POST', '/api/orders', { body: { branch_id: branch, phone: '012 555 778', name: 'P', turnstile: 'ok', items: [item()], client_request_id: crypto.randomUUID() } });
  check('pickup order unchanged: no fee, mode pickup', r.status === 201 && r.j.mode === 'pickup' && r.j.delivery_fee_cents === 0 && r.j.delivery_code === null, JSON.stringify(r.j)); }

// customers page
{ const r = await call('GET', '/api/admin/customers', { jwt: owner }); const c = r.j.customers.find((x) => x.phone === '+85512555777');
  check('customers: list with orders, spent and deliveries', c && c.orders === 3 && c.completed === 2 && c.spent === o1.j.total_cents + o2.j.total_cents && c.deliveries === 3, JSON.stringify(c));
  check('customers: totals', r.j.totals.customers >= 2 && r.j.totals.repeat >= 1, JSON.stringify(r.j.totals));
  const d = await call('GET', '/api/admin/customers/' + c.id, { jwt: owner });
  check('customer detail: order history, favourites, points', d.j.orders.length === 3 && d.j.favourites[0].qty >= 2 && d.j.points > 0, JSON.stringify(d.j).slice(0, 200)); }
{ const r = await call('GET', '/api/admin/customers?q=555777', { jwt: owner }); check('customers: search by phone digits', r.j.customers.length === 1); }
{ const r = await call('GET', '/api/admin/customers?q=dee', { jwt: owner }); check('customers: search by name', r.j.customers.length === 1 && r.j.customers[0].full_name === 'Dee'); }
{ const r = await call('GET', '/api/admin/customers?sort=spent', { jwt: owner }); check('customers: sort by spent', r.j.customers[0].spent >= r.j.customers[r.j.customers.length - 1].spent); }
{ const r = await call('GET', '/api/admin/customers', { jwt: accessJwt({ email: 'bar@ancha.test' }) }); check('customers: barista cannot see customer data', r.status === 403); }
{ const r = await call('GET', '/api/admin/customers'); check('customers: needs Access', r.status === 401); }
console.log(`\nDelivery API result: ${pass} passed, ${fails} failed`);
process.exit(fails ? 1 : 0);
