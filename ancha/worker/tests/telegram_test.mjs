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

// ---- fake Telegram API: records every call ----
const sent = []; const base = globalThis.fetch;
globalThis.fetch = async (url, opts) => {
  const u = String(url);
  if (u.startsWith('https://api.telegram.org/bot')) {
    const method = u.split('/').pop(), body = JSON.parse(opts.body || '{}'); sent.push({ method, body });
    if (method === 'getMe') return new Response(JSON.stringify({ ok: true, result: { username: 'AnchaTestBot' } }));
    return new Response(JSON.stringify({ ok: true, result: true }));
  }
  return base(url, opts);
};
const allDay = JSON.stringify(Object.fromEntries(['mon','tue','wed','thu','fri','sat','sun'].map((d) => [d, [['00:00','24:00']]])));
await DB.prepare(`update branches set open_hours = ? where id = ?`).bind(allDay, branch).run();
await DB.prepare(`insert into staff (id, email, merchant_id, role, display_name) values ('st-o', 'owner@ancha.test', (select id from merchants), 'owner', 'O'), ('st-m', 'mgr@ancha.test', (select id from merchants), 'manager', 'M')`).run();
const owner = accessJwt(), mgr = accessJwt({ email: 'mgr@ancha.test' });
const SECRET = 'hook-secret-123';
const E = (extra = {}) => ({ ...env, ...extra });
const call = async (method, path, opts = {}, e = env) => {
  const headers = { 'content-type': 'application/json', 'CF-Connecting-IP': '10.0.0.7', ...(opts.headers || {}) };
  if (opts.jwt) headers['Cf-Access-Jwt-Assertion'] = opts.jwt;
  if (opts.cookie) headers['Cookie'] = opts.cookie;
  const r = await handleApi(new Request('https://shop.test' + path, { method, headers, body: opts.body ? JSON.stringify(opts.body) : undefined }), e);
  let j = null; try { j = await r.clone().json(); } catch {}
  return { r, j, status: r.status };
};
const TG = E({ TELEGRAM_BOT_TOKEN: '123:abc', TELEGRAM_WEBHOOK_SECRET: SECRET });
const hook = (message, secret = SECRET) => call('POST', '/api/telegram/webhook', { headers: { 'X-Telegram-Bot-Api-Secret-Token': secret }, body: { update_id: 1, message } }, TG);
const lastTo = (chat) => [...sent].reverse().find((s) => s.method === 'sendMessage' && String(s.body.chat_id) === String(chat));

// ---- off without a token ----
{ const r = await call('GET', '/api/menu?slug=ancha'); check('no token: menu has no Telegram button', r.j.telegram === null); }
{ const r = await call('POST', '/api/auth/telegram/start'); check('no token: verification unavailable', r.status === 503); }
{ const r = await call('POST', '/api/admin/telegram/setup', { jwt: owner }); check('no token: setup explains the token is missing', r.j.error === 'telegram_token_missing'); }

// ---- owner connects the bot ----
{ const r = await call('POST', '/api/admin/telegram/setup', { jwt: mgr }, TG); check('a manager cannot connect the bot', r.status === 403); }
{ const r = await call('POST', '/api/admin/telegram/setup', { jwt: owner }, TG); const wh = sent.find((s) => s.method === 'setWebhook');
  check('setup: bot name saved, webhook points at this site with the secret', r.j.bot === 'AnchaTestBot' && wh.body.url === 'https://shop.test/api/telegram/webhook' && wh.body.secret_token === SECRET, JSON.stringify(wh)); }
{ const r = await call('GET', '/api/menu?slug=ancha', {}, TG); check('menu now offers Telegram verification', r.j.telegram === 'AnchaTestBot'); }
{ const r = await call('GET', '/api/admin/telegram', { jwt: owner }, TG); check('admin status: token and bot shown, chats not linked yet', r.j.token_set && r.j.bot === 'AnchaTestBot' && !r.j.counter_linked); }

// ---- webhook is only for Telegram ----
{ const r = await hook({ chat: { id: 1, type: 'private' }, from: { id: 1 }, text: '/start' }, 'wrong'); check('webhook with a wrong secret is refused', r.status === 403); }
{ const r = await call('POST', '/api/telegram/webhook', { body: {} }, TG); check('webhook without the secret header is refused', r.status === 403); }

// ---- customer verifies their phone ----
const st = (await call('POST', '/api/auth/telegram/start', {}, TG)).j;
check('start gives a one-time t.me link', /^[0-9a-f]{32}$/.test(st.nonce) && st.url === `https://t.me/AnchaTestBot?start=${st.nonce}`);
{ const r = await call('POST', '/api/auth/telegram/finish', { body: { nonce: st.nonce } }, TG); check('finish before Telegram confirms: still pending', r.status === 202); }
await hook({ chat: { id: 111, type: 'private' }, from: { id: 111, first_name: 'Sreyleak' }, text: '/start ' + st.nonce });
check('bot asks for the phone with the share-contact button', lastTo(111).body.reply_markup.keyboard[0][0].request_contact === true);
await hook({ chat: { id: 111, type: 'private' }, from: { id: 111 }, contact: { phone_number: '85512999000', user_id: 999 } });
check('someone else\'s contact is refused', /your own number/.test(lastTo(111).body.text));
{ const r = await call('POST', '/api/auth/telegram/finish', { body: { nonce: st.nonce } }, TG); check('still pending after a wrong contact', r.status === 202); }
await hook({ chat: { id: 111, type: 'private' }, from: { id: 111, first_name: 'Sreyleak' }, contact: { phone_number: '+85512345000', user_id: 111 } });
check('own contact accepted, keyboard removed', /verified/.test(lastTo(111).body.text) && lastTo(111).body.reply_markup.remove_keyboard === true);
const fin = await call('POST', '/api/auth/telegram/finish', { body: { nonce: st.nonce } }, TG);
const cookie = (fin.r.headers.get('set-cookie') || '').split(';')[0];
check('finish gives a session cookie (HttpOnly, Secure, /api)', fin.j.phone === '+85512345000' && /HttpOnly/.test(fin.r.headers.get('set-cookie')) && /Path=\/api/.test(fin.r.headers.get('set-cookie')), fin.r.headers.get('set-cookie'));
{ const r = await call('POST', '/api/auth/telegram/finish', { body: { nonce: st.nonce } }, TG); check('a verification can be used only once', r.status === 404); }
{ const c = q1(`select verified_at, telegram_chat_id, full_name from customers where phone = '+85512345000'`); check('customer marked verified with the Telegram chat', c.verified_at && c.telegram_chat_id === '111' && c.full_name === 'Sreyleak', JSON.stringify(c)); }
{ const r = await call('GET', '/api/me', { cookie }, TG); check('signed in: /api/me returns the verified number', r.j.phone === '+85512345000'); }

// ---- the verified customer: orders on every device, number cannot be faked ----
const o1 = (await call('POST', '/api/orders', { cookie, body: { branch_id: branch, phone: '099 999 999', name: 'X', turnstile: 'ok', items: [item()] } }, TG)).j;
check('an order from a signed-in customer uses the verified number, not the typed one', q1(`select contact_phone from orders where code = ?`, o1.code).contact_phone === '+85512345000');
check('counter is not linked yet, so no order post', !sent.some((s) => s.method === 'sendMessage' && /New order/.test(s.body.text)));
{ const r = await call('POST', '/api/me/orders', { cookie, body: { orders: [] } }, TG);
  const mine = r.j.find((x) => x.code === o1.code);
  check('all orders of the verified number come back with their tokens', mine && /^[A-Za-z0-9_-]{32}$/.test(mine.access_token));
  const t = await call('GET', `/api/orders/${o1.code}?t=${mine.access_token}`, {}, TG); check('a returned token opens the order', t.status === 200); }
{ const r = await call('POST', '/api/me/orders', { body: { orders: [] } }, TG); check('without the session the device list is empty', Array.isArray(r.j) && r.j.length === 0); }
{ const r = await call('GET', '/api/me/points', { cookie }, TG); check('points for the verified customer', typeof r.j.points === 'number'); }
{ const r = await call('GET', '/api/me/points', {}, TG); check('points need the session', r.status === 401); }

// ---- expired link ----
{ const s2 = (await call('POST', '/api/auth/telegram/start', {}, TG)).j;
  await DB.prepare(`update tg_logins set expires_at = ? where status = 'pending'`).bind(new Date(Date.now() - 1000).toISOString()).run();
  await hook({ chat: { id: 333, type: 'private' }, from: { id: 333 }, text: '/start ' + s2.nonce });
  check('an expired link is refused in the chat', /expired/.test(lastTo(333).body.text)); }

// ---- link the counter group and the owner ----
const code = (await call('POST', '/api/admin/telegram/link', { jwt: owner, body: { purpose: 'counter' } }, TG)).j.code;
await hook({ chat: { id: -500, type: 'group', title: 'An cha counter' }, from: { id: 7, username: 'barista' }, text: '/link 000000' === '/link ' + code ? '/link 111111' : '/link 000000' });
check('wrong link code refused', /wrong or expired/.test(lastTo(-500).body.text));
await hook({ chat: { id: -500, type: 'group', title: 'An cha counter' }, from: { id: 7, username: 'barista' }, text: '/link ' + code });
check('counter group linked with the code', /Linked/.test(lastTo(-500).body.text) && q1(`select value from settings where key = 'tg_chat_counter'`).value === '-500');
await hook({ chat: { id: -600, type: 'group' }, from: { id: 8 }, text: '/link ' + code });
check('a link code works only once', /wrong or expired/.test(lastTo(-600).body.text));
const code2 = (await call('POST', '/api/admin/telegram/link', { jwt: owner, body: { purpose: 'owner' } }, TG)).j.code;
await hook({ chat: { id: 222, type: 'private' }, from: { id: 222 }, text: '/link ' + code2 });
check('owner chat linked', q1(`select value from settings where key = 'tg_chat_owner'`).value === '222');
check('linking is written to the audit log', !!q1(`select 1 x from audit_log where action = 'link telegram chat' and target = 'counter'`));

// ---- notifications ----
const o2 = (await call('POST', '/api/orders', { body: { branch_id: branch, phone: '012 345 000', name: 'Sreyleak', turnstile: 'ok', items: [item({ qty: 2 })] } }, TG)).j;
check('new order posted to the counter group', /New order/.test(lastTo(-500).body.text) && lastTo(-500).body.text.includes(o2.code), lastTo(-500).body.text);
const oid2 = q1(`select id from orders where code = ?`, o2.code).id;
await call('POST', `/api/store/orders/${oid2}/status`, { jwt: owner, body: { status: 'accepted' } }, TG);
check('verified customer told on Telegram that the shop accepted', /accepted your order/.test(lastTo(111).body.text) && lastTo(111).body.text.includes(o2.code));
for (const s of ['preparing', 'ready', 'completed']) await call('POST', `/api/store/orders/${oid2}/status`, { jwt: owner, body: { status: s } }, TG);
{ const tk = await call('GET', `/api/orders/${o2.code}?t=${o2.access_token}`, {}, TG);
  await call('POST', `/api/orders/${o2.code}/ticket?t=${o2.access_token}`, { body: { kind: 'missing_item', message: 'one cup missing' } }, TG);
  check('complaint sent to the owner', /Complaint on/.test(lastTo(222).body.text) && /one cup missing/.test(lastTo(222).body.text)); }
{ const r = await call('POST', '/api/admin/telegram/test', { jwt: owner, body: { purpose: 'counter' } }, TG); check('test message to the counter', r.status === 200 && /Test from An cha/.test(lastTo(-500).body.text)); }

// ---- server errors alert the owner, at most every 10 minutes ----
{ const broken = E({ TELEGRAM_BOT_TOKEN: '123:abc', DB: { ...DB, prepare: (sql) => (sql.includes('from merchants where slug') ? { bind() { return this; }, async first() { throw new Error('boom'); } } : DB.prepare(sql)) } });
  const before = sent.filter((s) => String(s.body.chat_id) === '222').length;
  const r1 = await handleApi(new Request('https://shop.test/api/menu?slug=ancha'), broken);
  const r2 = await handleApi(new Request('https://shop.test/api/menu?slug=ancha'), broken);
  const after = sent.filter((s) => String(s.body.chat_id) === '222' && /API error/.test(s.body.text)).length;
  check('a 500 sends one alert to the owner, the second is held back', r1.status === 500 && r2.status === 500 && after === 1, `${r1.status} ${r2.status} ${after} ${before}`); }

// ---- sign out ----
await call('POST', '/api/me/logout', { cookie }, TG);
{ const r = await call('GET', '/api/me', { cookie }, TG); check('signed out', r.status === 401); }

console.log(`\nTelegram: ${pass} passed, ${fails} failed`);
process.exit(fails ? 1 : 0);
