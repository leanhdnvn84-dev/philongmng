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
const groups = sqldb.prepare('select id, json_extract(name,\'$.en\') n from option_groups').all();
const gid = (n) => groups.find((g) => g.n === n).id;


const OPEN24 = Object.fromEntries(['mon','tue','wed','thu','fri','sat','sun'].map((d) => [d, [['00:00', '24:00']]]));
const SHUT = Object.fromEntries(['mon','tue','wed','thu','fri','sat','sun'].map((d) => [d, [['00:00', '00:01']]]));
sqldb.prepare(`insert into staff (id, email, merchant_id, branch_id, role, display_name) values ('b-1', 'barista@test', (select id from merchants), ?, 'barista', 'B')`).run(branch);
const brand = (slug) => q1('select * from brands where slug = ?', slug);
const prod = (en) => q1(`select id from products where json_extract(name,'$.en') = ?`, en).id;
const opt = (group, en) => q1(`select o.id from options o join option_groups g on g.id = o.group_id where json_extract(g.name,'$.en') = ? and json_extract(o.name,'$.en') = ?`, group, en).id;
const pearl = prod('Brown Sugar Pearl Milk Tea');
const menu = async () => (await j(await call('GET', '/api/menu?slug=ancha'))).b;
let k = 0;
const order = async (items) => j(await call('POST', '/api/orders', { body: { turnstile: 'ok', name: 'Sok', phone: '012 345 6' + String(10 + (k++)).padStart(2, '0'), branch_id: branch, items } }));

// migration: everything that existed belongs to An cha, the two new brands start hidden
check('3 brands, only An cha visible at first', sqldb.prepare('select count(*) n from brands').get().n === 3 && brand('ancha').is_active === 1 && brand('antian').is_active === 0 && brand('jiejie').is_active === 0);
check('every old category is An cha', q1(`select count(*) n from categories where json_extract(name,'$.en') in ('Milk Tea','Signature','Ancha Tea') and brand_id = ?`, brand('ancha').id).n === 3);
check('An Tian menu loaded: 18 dishes, JieJie: 6 products', q1(`select count(*) n from products p join categories c on c.id = p.category_id where c.brand_id = ?`, brand('antian').id).n === 18
  && q1(`select count(*) n from products p join categories c on c.id = p.category_id where c.brand_id = ?`, brand('jiejie').id).n === 6);
{ const m = await menu();
  check('public menu: hidden brands and their dishes are not shown', m.brands.length === 1 && m.brands[0].slug === 'ancha' && m.products.length === 50 && m.categories.every((c) => c.brand_id === brand('ancha').id)); }

// the size column of the An cha sheet still means An cha's Size
const sugar = q1(`select o.id from options o join option_groups g on g.id=o.group_id where json_extract(g.name,'$.en')='Sugar' order by o.sort limit 1`).id;
const ice = q1(`select o.id from options o join option_groups g on g.id=o.group_id where json_extract(g.name,'$.en')='Ice' order by o.sort limit 1`).id;
const small = q1(`select o.id from options o join option_groups g on g.id=o.group_id where json_extract(g.name,'$.en')='Size' and json_extract(o.name,'$.en')='Small'`).id;
const tea = { product_id: pearl, qty: 1, option_ids: [small, sugar, ice] };
const noodle = prod('Seafood Tom Yum Rice Noodle Soup');
const noodleItem = { product_id: noodle, qty: 2, option_ids: [opt('Noodle', 'Korean noodles'), opt('Noodle toppings', 'Shrimp')] };

{ const r = await order([tea, noodleItem]);
  check('dish of a hidden brand cannot be ordered', r.s >= 400 && r.b.error === 'product_unavailable', JSON.stringify(r)); }

// owner turns An Tian on
check('barista cannot change brands', (await call('PATCH', `/api/admin/brands/${brand('antian').id}`, { as: 'barista@test', body: { is_active: true } })).status === 403);
check('owner turns An Tian on', (await call('PATCH', `/api/admin/brands/${brand('antian').id}`, { as: OWNER, body: { is_active: true } })).status === 200);
{ const m = await menu();
  check('menu now has 2 brand tabs in order', m.brands.map((b) => b.slug).join() === 'ancha,antian');
  check('An Tian dishes and options are on the menu', m.products.length === 68 && m.groupsByProduct[noodle].map((g) => g.name.en).join() === 'Noodle,Noodle toppings'); }

{ const r = await order([{ ...noodleItem, option_ids: [opt('Noodle toppings', 'Shrimp')] }]);
  check('noodle choice is required', r.b.error === 'option_required', JSON.stringify(r.b)); }

let mixed;
{ const r = await order([tea, noodleItem]);
  mixed = r.b; check('one order mixes An cha and An Tian', r.s === 201, JSON.stringify(r.b));
  check('price: tea + 2 × (3.50 + 1.50 shrimp)', r.b.subtotal_cents === q1('select base_price_cents p from products where id=?', pearl).p + 2 * 500, String(r.b.subtotal_cents));
  const lines = sqldb.prepare('select i.brand_id, b.slug from order_items i join orders o on o.id=i.order_id left join brands b on b.id=i.brand_id where o.code=? order by b.slug').all(r.b.code);
  check('each line remembers its brand', lines.map((l) => l.slug).join() === 'ancha,antian', JSON.stringify(lines)); }

{ const id = q1('select id from orders where code=?', mixed.code).id;
  const d = await j(await call('GET', `/api/admin/orders/${id}`, { as: OWNER }));
  check('admin order shows the brand on each line', d.b.order_items.every((i) => i.brand && i.brand.en), JSON.stringify(d.b.order_items));
  const r = await j(await call('GET', '/api/admin/report?range=today', { as: OWNER }));
  const by = Object.fromEntries(r.b.by_brand.map((b) => [b.name && b.name.en, b]));
  check('report: sales by brand', by['An Tian 安甜'] && by['An Tian 安甜'].sales === 1000 && by['An cha 安茶'] && by['An cha 安茶'].qty === 1, JSON.stringify(r.b.by_brand)); }

// brand opening hours
{ const jj = brand('jiejie');
  check('bad hours refused', (await call('PATCH', `/api/admin/brands/${jj.id}`, { as: OWNER, body: { open_hours: { mon: [['20:00', '09:00']] } } })).status === 400);
  check('bad colour refused', (await call('PATCH', `/api/admin/brands/${jj.id}`, { as: OWNER, body: { color: 'red' } })).status === 400);
  await call('PATCH', `/api/admin/brands/${jj.id}`, { as: OWNER, body: { is_active: true, open_hours: SHUT } });
  const m = await menu();
  const b = m.brands.find((x) => x.slug === 'jiejie');
  check('closed brand is shown as closed', b && b.open_now === false);
  const r = await order([tea, { product_id: prod('Pork Seasoning 250 g'), qty: 1, option_ids: [] }]);
  check('closed brand cannot be ordered, the rest of the shop can', r.b.error === 'brand_closed' && (await order([tea])).s === 201, JSON.stringify(r.b));
  await call('PATCH', `/api/admin/brands/${jj.id}`, { as: OWNER, body: { open_hours: OPEN24 } });
  check('open again with its own hours', (await order([{ product_id: prod('Pork Seasoning 250 g'), qty: 3, option_ids: [] }])).s === 201);
  await call('PATCH', `/api/admin/brands/${jj.id}`, { as: OWNER, body: { open_hours: null } });
  check('hours cleared = follows the shop', brand('jiejie').open_hours === null); }

// categories
{ const r = await j(await call('POST', '/api/admin/categories', { as: OWNER, body: { name: 'Taiwan Dessert', brand_id: brand('antian').id } }));
  check('add a category to a brand', r.s === 201 && q1('select brand_id b from categories where id=?', r.b.id).b === brand('antian').id);
  check('category needs a real brand', (await call('POST', '/api/admin/categories', { as: OWNER, body: { name: 'X', brand_id: 'nope' } })).status === 400);
  check('move a category to another brand', (await call('PATCH', `/api/admin/categories/${r.b.id}`, { as: OWNER, body: { brand_id: brand('jiejie').id, name: 'Dessert' } })).status === 200
    && q1(`select brand_id b, json_extract(name,'$.en') n from categories where id=?`, r.b.id).n === 'Dessert');
  const pc = q1(`select id from categories where json_extract(name,'$.en')='Pennywort Juice'`).id;
  await call('PATCH', `/api/admin/categories/${pc}`, { as: OWNER, body: { is_active: false } });
  check('hidden category leaves the menu', !(await menu()).products.some((p) => p.category_id === pc)); }

{ const m = (await j(await call('GET', '/api/admin/menu', { as: OWNER }))).b;
  check('admin menu lists all 3 brands', m.brands.length === 3 && m.categories.every((c) => c.brand_id)); }

console.log(`brands: ${pass} passed, ${fails} failed`);
process.exit(fails ? 1 : 0);
