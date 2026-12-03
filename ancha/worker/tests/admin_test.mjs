import { DatabaseSync } from 'node:sqlite';
import { readFileSync } from 'node:fs';
import crypto from 'node:crypto';
import { handleApi } from './api.mjs';
const [SCHEMA, SEED, MIG] = [process.env.SCHEMA, process.env.SEED, process.env.MIG];
const sqldb = new DatabaseSync(':memory:'); sqldb.exec('PRAGMA foreign_keys = ON;');
for (const f of [SCHEMA, SEED]) sqldb.exec(readFileSync(f, 'utf8'));
for (const f of MIG.split(',')) { sqldb.exec('BEGIN'); sqldb.exec(readFileSync(f, 'utf8')); sqldb.exec('COMMIT'); }
sqldb.exec(`update branches set open_hours = '{"mon":[["00:00","24:00"]],"tue":[["00:00","24:00"]],"wed":[["00:00","24:00"]],"thu":[["00:00","24:00"]],"fri":[["00:00","24:00"]],"sat":[["00:00","24:00"]],"sun":[["00:00","24:00"]]}'`);
const norm = (a) => a.map((x) => (x === undefined ? null : x));
class Stmt { constructor(sql) { this.sql = sql; this.args = []; } bind(...a) { this.args = norm(a); return this; }
  async first() { return sqldb.prepare(this.sql).all(...this.args)[0] ?? null; }
  async all() { return { results: sqldb.prepare(this.sql).all(...this.args) }; }
  async run() { if (/^\s*select/i.test(this.sql)) return { results: sqldb.prepare(this.sql).all(...this.args), meta: { changes: 0 } }; const r = sqldb.prepare(this.sql).run(...this.args); return { meta: { changes: Number(r.changes) } }; } }
const DB = { prepare: (s) => new Stmt(s), async batch(st) { sqldb.exec('BEGIN'); try { const o = []; for (const s of st) o.push(await s.run()); sqldb.exec('COMMIT'); return o; } catch (e) { sqldb.exec('ROLLBACK'); throw e; } } };
const media = new Map();
const MEDIA = { async put(k, v, o) { media.set(k, { v, o }); }, async get(k) { return media.get(k) || null; } };
const { privateKey, publicKey } = crypto.generateKeyPairSync('rsa', { modulusLength: 2048 });
const jwk = publicKey.export({ format: 'jwk' });
const b64u = (b) => Buffer.from(b).toString('base64url');
const jwt = (email, aud = 'aud-admin') => { const h = b64u(JSON.stringify({ alg: 'RS256', kid: 'k1' })), p = b64u(JSON.stringify({ email, aud: [aud], exp: Math.floor(Date.now() / 1000) + 600 })); return h + '.' + p + '.' + b64u(crypto.sign('sha256', Buffer.from(h + '.' + p), privateKey)); };
globalThis.fetch = async (u, o) => { u = String(u); if (u.includes('turnstile')) return new Response(JSON.stringify({ success: o.body.get('response') === 'ok' })); if (u.includes('/certs')) return new Response(JSON.stringify({ keys: [{ kid: 'k1', kty: 'RSA', n: jwk.n, e: jwk.e }] })); throw new Error('unexpected ' + u); };
const env = { DB, MEDIA, TURNSTILE_SECRET: 's', ORDER_TOKEN_SECRET: 'test-order-token-secret', MERCHANT_SLUG: 'ancha', ACCESS_TEAM_DOMAIN: 't.cloudflareaccess.com', ACCESS_AUD: 'aud-store, aud-admin' };
const OWNER = 'leanhdnvn84@gmail.com';
const call = (method, path, { body, as, form } = {}) => { const h = {}; if (as) h['Cf-Access-Jwt-Assertion'] = jwt(as, path.startsWith('/api/store') ? 'aud-store' : 'aud-admin'); if (body) h['content-type'] = 'application/json'; return handleApi(new Request('https://w' + path, { method, headers: h, body: form || (body ? JSON.stringify(body) : undefined) }), env); };
const j = async (r) => ({ s: r.status, b: await r.json() });
const q1 = (s, ...a) => sqldb.prepare(s).get(...a);
let pass = 0, fails = 0; const check = (n, ok, x = '') => { if (ok) { pass++; console.log('PASS', n); } else { fails++; console.log('FAIL', n, x); } };
const branch = q1('select id from branches').id;
const cat = q1(`select id from categories where json_extract(name,'$.en')='Ancha Tea'`).id;
const groups = sqldb.prepare('select id, json_extract(name,\'$.en\') n from option_groups').all();
const gid = (n) => groups.find((g) => g.n === n).id;

// roles
sqldb.prepare(`insert into staff (id, email, merchant_id, branch_id, role, display_name) values ('b-1', 'barista@test', (select id from merchants), ?, 'barista', 'B')`).run(branch);
sqldb.prepare(`insert into staff (id, email, merchant_id, branch_id, role, display_name) values ('m-1', 'manager@test', (select id from merchants), null, 'manager', 'M')`).run();
check('owner reaches admin', (await call('GET', '/api/admin/me', { as: OWNER })).status === 200);
check('barista refused from admin', (await call('GET', '/api/admin/menu', { as: 'barista@test' })).status === 403);
check('no token refused from admin', (await call('GET', '/api/admin/menu')).status === 401);
check('token for another Access app refused', (await handleApi(new Request('https://w/api/admin/me', { headers: { 'Cf-Access-Jwt-Assertion': jwt(OWNER, 'aud-other') } }), env)).status === 401);

// menu with photos
{ const { b } = await j(await call('GET', '/api/admin/menu', { as: OWNER }));
  const anchaId = b.brands.find((x) => x.slug === 'ancha').id, anchaCats = new Set(b.categories.filter((c) => c.brand_id === anchaId).map((c) => c.id));
  const anchaProducts = b.products.filter((p) => anchaCats.has(p.category_id)), anchaGroups = b.groups.filter((g) => ['Size', 'Sugar', 'Ice', 'Toppings'].includes(g.name.en));
  check('admin menu: 50 An cha products, all with photos', anchaProducts.length === 50 && anchaProducts.every((p) => p.image && p.image.startsWith('/media/menu/')), String(anchaProducts.filter((p) => !p.image).length));
  check('admin menu: An cha has 4 option groups with 19 options', anchaGroups.length === 4 && anchaGroups.reduce((a, g) => a + g.options.length, 0) === 19);
  const pub = await j(await call('GET', '/api/menu?slug=ancha'));
  check('public menu shows photos and best sellers', pub.b.products.filter((p) => p.is_best).length === 6 && pub.b.groupsByProduct[pub.b.products[0].id].find((g) => g.name.en === 'Toppings').options.every((o) => o.image)); }

// product create, edit, hide, delete
let newId;
{ const r = await j(await call('POST', '/api/admin/products', { as: OWNER, body: { name: 'Mango Jasmine Tea', name_km: 'តែ ម្នាស់', category_id: cat, base_price_cents: 275, is_best: true, image_key: 'menu/drink-citron-green-tea.webp', group_ids: [gid('Size'), gid('Sugar'), gid('Ice')] } }));
  newId = r.b.id; check('create product', r.s === 201 && newId);
  const pub = (await j(await call('GET', '/api/menu?slug=ancha'))).b;
  const p = pub.products.find((x) => x.id === newId);
  check('new product is on the public menu with 3 groups', p && p.base_price_cents === 275 && pub.groupsByProduct[newId].length === 3);
  check('bad price refused', (await call('POST', '/api/admin/products', { as: OWNER, body: { name: 'X', category_id: cat, base_price_cents: -5, group_ids: [] } })).status === 400);
  check('category from nowhere refused', (await call('POST', '/api/admin/products', { as: OWNER, body: { name: 'X', category_id: 'nope', base_price_cents: 100, group_ids: [] } })).status === 400);
  check('image key outside media refused', (await call('POST', '/api/admin/products', { as: OWNER, body: { name: 'X', category_id: cat, base_price_cents: 100, image_key: '../secret', group_ids: [] } })).status === 400);
  await call('PATCH', `/api/admin/products/${newId}`, { as: 'manager@test', body: { base_price_cents: 300, is_active: false } });
  const pub2 = (await j(await call('GET', '/api/menu?slug=ancha'))).b;
  check('manager can edit; hidden product leaves public menu', !pub2.products.find((x) => x.id === newId) && q1('select base_price_cents p from products where id=?', newId).p === 300);
  check('delete product', (await call('DELETE', `/api/admin/products/${newId}`, { as: OWNER })).status === 200 && !q1('select id from products where id=?', newId)); }

// topping price change flows into ordering
{ const top = q1(`select id from options where json_extract(name,'$.en')='Salted Egg'`).id;
  check('change topping price', (await call('PATCH', `/api/admin/options/${top}`, { as: OWNER, body: { price_delta_cents: 120 } })).status === 200 && q1('select price_delta_cents d from options where id=?', top).d === 120); }

// upload
{ const fd = new FormData(); fd.append('file', new Blob([new Uint8Array([137, 80, 78, 71])], { type: 'image/png' }), 'a.png');
  const r = await j(await call('POST', '/api/admin/upload', { as: OWNER, form: fd }));
  check('upload stores image in R2', r.s === 201 && media.has(r.b.key) && r.b.key.startsWith('uploads/'));
  const fd2 = new FormData(); fd2.append('file', new Blob(['<svg/>'], { type: 'image/svg+xml' }), 'a.svg');
  check('upload refuses non-photo types', (await call('POST', '/api/admin/upload', { as: OWNER, form: fd2 })).status === 400); }

// promos
{ check('create promo', (await call('POST', '/api/admin/promos', { as: OWNER, body: { code: 'welcome', kind: 'amount', value: 50, min_order_cents: 0 } })).status === 201);
  check('duplicate promo refused', (await call('POST', '/api/admin/promos', { as: OWNER, body: { code: 'WELCOME', kind: 'amount', value: 50 } })).status === 409);
  check('percent over 100 refused', (await call('POST', '/api/admin/promos', { as: OWNER, body: { code: 'BIG', kind: 'percent', value: 150 } })).status === 400);
  const w = q1(`select id from promo_codes where code='WELCOME'`).id;
  await call('PATCH', `/api/admin/promos/${w}`, { as: OWNER, body: { is_active: false } });
  check('deactivated promo is no longer valid', (await j(await call('GET', '/api/promo?code=WELCOME'))).b.valid === false); }

// store settings
{ check('bad hours refused', (await call('PATCH', '/api/admin/store', { as: OWNER, body: { open_hours: { mon: [['22:00', '08:00']] } } })).status === 400);
  check('valid hours saved', (await call('PATCH', '/api/admin/store', { as: OWNER, body: { phone: '+85561619088', open_hours: { mon: [['00:00', '24:00']], tue: [['00:00', '24:00']], wed: [['00:00', '24:00']], thu: [['00:00', '24:00']], fri: [['00:00', '24:00']], sat: [['00:00', '24:00']], sun: [['00:00', '24:00']] } } })).status === 200); }

// staff management
{ check('owner adds a barista', (await call('POST', '/api/admin/staff', { as: OWNER, body: { email: 'New@Test.com', role: 'barista', branch_id: branch } })).status === 201 && q1(`select role from staff where email='new@test.com'`).role === 'barista');
  check('manager cannot add staff', (await call('POST', '/api/admin/staff', { as: 'manager@test', body: { email: 'x@test.com', role: 'owner' } })).status === 403);
  const me = q1(`select id from staff where email=?`, OWNER).id;
  check('owner cannot deactivate themselves', (await call('PATCH', `/api/admin/staff/${me}`, { as: OWNER, body: { is_active: false } })).status === 400); }

// counter: pause, stats, then report
const phone = '012 555 001';
const pearl = q1(`select id from products where json_extract(name,'$.en')='Taiwan Milk Tea'`).id;
const o = (code) => q1(`select id from options where json_extract(name, '$.code') = ? and group_id = ?`, code.split(':')[1], gid(code.split(':')[0])).id;
const small = q1(`select id from options where json_extract(name,'$.en')='Small'`).id;
const item = { product_id: pearl, qty: 2, option_ids: [small, o('Sugar:30%'), o('Ice:50%')] };
{ check('barista pauses orders', (await call('POST', '/api/store/pause', { as: 'barista@test', body: { accepting: false } })).status === 200);
  const r = await j(await call('POST', '/api/orders', { body: { turnstile: 'ok', name: 'Kim', phone, branch_id: branch, items: [item] } }));
  check('paused store refuses orders', r.b.error === 'branch_closed');
  await call('POST', '/api/store/pause', { as: 'barista@test', body: { accepting: true } });
  const r2 = await j(await call('POST', '/api/orders', { body: { turnstile: 'ok', name: 'Kim', phone, branch_id: branch, items: [item] } }));
  check('resumed store takes orders', r2.s === 201, JSON.stringify(r2.b));
  const oid = q1('select id from orders where code=?', r2.b.code).id;
  for (const st of ['accepted', 'preparing', 'ready', 'completed']) await call('POST', `/api/store/orders/${oid}/status`, { as: 'barista@test', body: { status: st } });
  const stats = (await j(await call('GET', `/api/store/stats?branch_id=${branch}`, { as: 'barista@test' }))).b;
  check('counter stats count today and time to ready', stats.today === 1 && stats.open === 0 && stats.avg_ready_minutes !== null && stats.accepting === true, JSON.stringify(stats));
  const rep = (await j(await call('GET', '/api/admin/report?range=today', { as: OWNER }))).b;
  check('report: revenue and orders today', rep.current.revenue === 300 && rep.current.orders === 1 && rep.current.completed === 1, JSON.stringify(rep.current));
  check('report: top drink and points', rep.top[0].name.en === 'Taiwan Milk Tea' && rep.top[0].qty === 2 && rep.top[0].image && rep.points === 3, JSON.stringify(rep.top[0]));
  check('report: 24 hourly buckets with the order in one', rep.series.length === 24 && rep.series.reduce((a, b) => a + b.orders, 0) === 1);
  check('report week has 7 days', (await j(await call('GET', '/api/admin/report?range=week', { as: OWNER }))).b.series.length === 7); }
console.log(`\nAdmin API result: ${pass} passed, ${fails} failed`);
