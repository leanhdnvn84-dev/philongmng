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

// opening hours: all day for the main flow; then closed-hours test
await DB.prepare(`update branches set open_hours = ? where id = ?`).bind(JSON.stringify({ mon:[['00:00','23:59']],tue:[['00:00','23:59']],wed:[['00:00','23:59']],thu:[['00:00','23:59']],fri:[['00:00','23:59']],sat:[['00:00','23:59']],sun:[['00:00','23:59']] }), q1(`select id from branches`).id).run();

// 1. menu
{ const r = await api('GET', '/api/menu?slug=ancha'); const m = await r.json();
  check('menu: 50 products, 7 categories, 1 branch', m.products.length === 50 && m.categories.length === 7 && m.branches.length === 1, JSON.stringify([m.products?.length, m.categories?.length, m.branches?.length]));
  check('menu: each product has size, sugar, ice, toppings', m.groupsByProduct[pearl].length === 4);
  check('menu: branch hours and phone', m.branches[0].phone === '+85561619088' && Array.isArray(m.branches[0].open_hours.mon)); }

// 2. turnstile required
{ const r = await api('POST', '/api/orders', { body: { name: 'Dara', phone, branch_id: branch, items: [item()] } });
  check('order without turnstile is refused', r.status === 403); }

// 3. valid order, priced in the database: Large 350 x2 = 700
let order1;
{ const r = await api('POST', '/api/orders', { body: { turnstile: turn(), name: 'Dara', phone, branch_id: branch, items: [item()], client_request_id: 'req-1' } });
  order1 = await r.json();
  check('order placed, priced on server (700 subtotal)', r.status === 201 && order1.subtotal_cents === 700 && order1.total_cents === 700, JSON.stringify(order1));
  check('order code format AC000001', order1.code === 'AC000001', order1.code); }

// 4. promo ANCHA10 with a second order (700 -> 10% = 70)
let order2;
{ const r = await api('POST', '/api/orders', { body: { turnstile: turn(), name: 'Dara', phone, branch_id: branch, items: [item()], promo_code: 'ancha10', client_request_id: 'req-2' } });
  order2 = await r.json();
  check('promo applied: 10% off, total 630', r.status === 201 && order2.discount_cents === 70 && order2.total_cents === 630, JSON.stringify(order2)); }

// 5. same customer cannot use it again
{ const r = await api('POST', '/api/orders', { body: { turnstile: turn(), name: 'Dara', phone, branch_id: branch, items: [item()], promo_code: 'ANCHA10', client_request_id: 'req-3' } });
  check('promo once per customer', (await r.json()).error === 'promo_already_used'); }

// 6. idempotent: same request twice gives the same order, no duplicate
{ const r = await api('POST', '/api/orders', { body: { turnstile: turn(), name: 'Dara', phone, branch_id: branch, items: [item()], client_request_id: 'req-1' } });
  const b = await r.json();
  check('same client_request_id returns the same order', b.code === order1.code && q1(`select count(*) n from orders where client_request_id='req-1'`).n === 1);
  check('no duplicate counter jump for the retry', q1(`select value from counters where name='order_code'`).value === 2); }

// 7. rules: wrong option for product, sold out, required missing, too many toppings
{ const r = await api('POST', '/api/orders', { body: { turnstile: turn(), name: 'Dara', phone, branch_id: branch, items: [{ product_id: pearl, qty: 1, option_ids: [large, sugar30, ice50, pearlTop] }] } });
  check('toppings are optional: one extra topping is fine', r.status === 201, JSON.stringify(await r.json())); }
{ const r = await api('POST', '/api/orders', { body: { turnstile: turn(), name: 'Dara', phone, branch_id: branch, items: [{ product_id: pearl, qty: 1, option_ids: [sugar30, ice50] }] } });
  check('missing required size refused', (await r.json()).error === 'option_required'); }
{ const r = await api('POST', '/api/orders', { body: { turnstile: turn(), name: 'Dara', phone, branch_id: branch, items: [{ product_id: pearl, qty: 0, option_ids: [large, sugar30, ice50] }] } });
  check('qty 0 refused', (await r.json()).error === 'bad_qty'); }
{ const r = await api('POST', '/api/orders', { body: { turnstile: turn(), name: 'Dara', phone, branch_id: branch, items: [{ product_id: pearl, qty: 1, option_ids: [large, sugar30, ice50, sugar50] }] } });
  check('too many sugar choices refused', (await r.json()).error === 'too_many_options'); }
{ await api('POST', '/api/orders'); }
// staff marks one option sold out, then an order using it is refused
const OWNER = 'leanhdnvn84@gmail.com';
const admin = accessJwt({ email: OWNER });
{ const r = await api('POST', '/api/store/sold-out', { body: { branch_id: branch, option_id: pearlTop, sold_out: true }, jwt: admin });
  check('owner can mark a topping sold out', r.status === 200, String(r.status));
  const o = await api('POST', '/api/orders', { body: { turnstile: turn(), name: 'Dara', phone, branch_id: branch, items: [{ product_id: pearl, qty: 1, option_ids: [large, sugar30, ice50, pearlTop] }] } });
  check('sold-out topping blocks the order', (await o.json()).error === 'sold_out'); }
{ await api('POST', '/api/store/sold-out', { body: { branch_id: branch, option_id: pearlTop, sold_out: false }, jwt: admin }); }

// 8. Access: forged, expired, wrong audience, not staff
check('forged Access token refused', (await api('GET', '/api/store/me', { jwt: accessJwt({ badSig: true }) })).status === 403);
check('expired Access token refused', (await api('GET', '/api/store/me', { jwt: accessJwt({ exp: 1000 }) })).status === 403);
check('wrong audience refused', (await api('GET', '/api/store/me', { jwt: accessJwt({ aud: 'other' }) })).status === 403);
check('no token refused', (await api('GET', '/api/store/me')).status === 403);
check('valid token but not staff refused', (await api('GET', '/api/store/me', { jwt: accessJwt({ email: 'stranger@x.test' }) })).status === 403);
{ const envNoAccess = { ...env, ACCESS_TEAM_DOMAIN: undefined };
  const r = await handleApi(new Request('https://w/api/store/me', { headers: { 'Cf-Access-Jwt-Assertion': accessJwt() } }), envNoAccess);
  check('no Access config fails closed', r.status === 403); }

// 9. staff: list, status flow, points
{ const me = await (await api('GET', '/api/store/me', { jwt: admin })).json();
  check('staff sees their branch', me.branches.length === 1 && me.email === OWNER, JSON.stringify(me));
  const list = await (await api('GET', `/api/store/orders?branch_id=${branch}`, { jwt: admin })).json();
  check('staff sees open orders with items', list.some((o) => o.code === order1.code && o.order_items.length === 1));
  const bad = await api('POST', `/api/store/orders/${order1.id ?? q1(`select id from orders where code=?`, order1.code).id}/status`, { body: { status: 'ready' }, jwt: admin });
  check('cannot skip steps', bad.status === 400 && (await bad.json()).error.startsWith('bad_transition'));
  const oid = q1(`select id from orders where code=?`, order1.code).id;
  for (const s of ['accepted', 'preparing', 'ready', 'completed']) {
    const r = await api('POST', `/api/store/orders/${oid}/status`, { body: { status: s }, jwt: admin });
    if (r.status !== 200) console.log('status step failed', s, await r.text());
  }
  check('order completed', q1(`select status from orders where id=?`, oid).status === 'completed');
  const pts = (await (await api('GET', `/api/points?code=${order1.code}&t=${order1.access_token}`)).json());
  check('points: 700 paid = 7 points', pts.points === 7, JSON.stringify(pts));
  const again = await api('POST', `/api/store/orders/${oid}/status`, { body: { status: 'completed' }, jwt: admin });
  check('completing twice is refused', again.status === 400);
  check('points unchanged after refused repeat', (await (await api('GET', `/api/points?code=${order1.code}&t=${order1.access_token}`)).json()).points === 7);
  // cancel path gives no points
  const oid2 = q1(`select id from orders where code=?`, order2.code).id;
  const c = await api('POST', `/api/store/orders/${oid2}/status`, { body: { status: 'cancelled', note: 'out of milk' }, jwt: admin });
  check('cancel from placed works', c.status === 200);
  check('cancelled order gives no points', (await (await api('GET', `/api/points?code=${order1.code}&t=${order1.access_token}`)).json()).points === 7); }

// 9b. closed by opening hours
{ const past = q1(`select id from branches`).id;
  await DB.prepare(`update branches set open_hours = ? where id = ?`).bind(JSON.stringify({ mon:[],tue:[],wed:[],thu:[],fri:[],sat:[],sun:[] }), past).run();
  const r = await api('POST', '/api/orders', { body: { turnstile: turn(), name: 'Dara', phone, branch_id: past, items: [item()] } });
  check('ASAP order refused outside opening hours', (await r.json()).error === 'branch_closed');
  await DB.prepare(`update branches set open_hours = ? where id = ?`).bind(JSON.stringify({ mon:[['00:00','23:59']],tue:[['00:00','23:59']],wed:[['00:00','23:59']],thu:[['00:00','23:59']],fri:[['00:00','23:59']],sat:[['00:00','23:59']],sun:[['00:00','23:59']] }), past).run(); }

check('order item name stored as JSON once', JSON.parse(q1(`select name_snapshot from order_items limit 1`).name_snapshot).en === 'Brown Sugar Pearl Fresh Milk');

// 10. customer reads: only with the order's own token
{ const T = order1.access_token;
  check('order response carries a 32-char access token', /^[A-Za-z0-9_-]{32}$/.test(T || ''), String(T));
  const t = await (await api('GET', `/api/orders/${order1.code}?t=${T}`)).json();
  check('tracking with the token shows events', t.status === 'completed' && t.order_events.length === 5, JSON.stringify(t.order_events?.length));
  check('tracking by phone number is refused', (await api('GET', `/api/orders/${order1.code}?phone=${encodeURIComponent(phone)}`)).status === 404);
  check('tracking with a wrong token is refused', (await api('GET', `/api/orders/${order1.code}?t=${'A'.repeat(32)}`)).status === 404);
  check('token of order 1 does not open order 2', (await api('GET', `/api/orders/${order2.code}?t=${T}`)).status === 404);
  { const r = await api('GET', `/api/me/orders?phone=${encodeURIComponent(phone)}`); check('old phone listing returns no data', [401, 404].includes(r.status) && !Array.isArray(await r.json())); }
  check('points by phone are refused', (await api('GET', `/api/points?phone=${encodeURIComponent(phone)}`)).status === 404);
  const rq = await (await api('GET', `/api/orders/${order1.code}/reorder?t=${T}`)).json();
  check('reorder returns product and option ids', rq.items[0].product_id === pearl && rq.items[0].option_ids.length === 3 && rq.items[0].qty === 2, JSON.stringify(rq));
  check('reorder without token refused', (await api('GET', `/api/orders/${order1.code}/reorder?phone=${encodeURIComponent(phone)}`)).status === 404);
  const mo = await (await api('POST', '/api/me/orders', { body: { orders: [{ code: order1.code, t: T }, { code: order2.code, t: order2.access_token }, { code: order2.code, t: T }] } })).json();
  check('my orders returns only orders with matching tokens', mo.length === 2 && mo.every((o) => o.order_items.length >= 1) && !('id' in mo[0]), JSON.stringify(mo).slice(0, 200));
  const same = await (await api('POST', '/api/orders', { body: { turnstile: turn(), name: 'Dara', phone, branch_id: q1(`select id from branches`).id, items: [item()], client_request_id: 'replay-token-1' } })).json();
  const again = await (await api('POST', '/api/orders', { body: { turnstile: turn(), name: 'Dara', phone, branch_id: q1(`select id from branches`).id, items: [item()], client_request_id: 'replay-token-1' } })).json();
  check('a retried order returns the same code and the same token', same.code === again.code && same.access_token === again.access_token);
  const noSecret = await handleApi(new Request('https://w/api/orders/' + order1.code + '?t=' + T), { ...env, ORDER_TOKEN_SECRET: undefined });
  check('without the token secret nothing is readable (fail closed)', noSecret.status === 500);
  const pr = await (await api('GET', '/api/promo?code=ANCHA10')).json();
  check('promo check returns percent 10 and cap', pr.valid && pr.kind === 'percent' && pr.value === 10 && pr.max_discount_cents === 100);
  check('promo check rejects bad characters', (await api('GET', `/api/promo?code=${encodeURIComponent("A%B")}`)).status === 400);
  check('unknown promo is not valid', (await (await api('GET', '/api/promo?code=NOPE')).json()).valid === false); }

console.log(`\nD1 API result: ${pass} passed, ${fails} failed`);
