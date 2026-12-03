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

await DB.prepare(`insert into staff (id, email, merchant_id, role, display_name) values ('0b0b0b0b-0000-4000-8000-00000000000a', 'owner@ancha.test', (select id from merchants), 'owner', 'O'), ('0b0b0b0b-0000-4000-8000-00000000000b', 'bar@ancha.test', (select id from merchants), 'barista', 'B')`).run();
const owner = accessJwt();
const call = async (method, path, opts = {}, e = env) => {
  const headers = { 'content-type': 'application/json', 'CF-Connecting-IP': opts.ip || '10.0.0.5' };
  if (opts.jwt) headers['Cf-Access-Jwt-Assertion'] = opts.jwt;
  if (opts.cookie) headers['Cookie'] = opts.cookie;
  const r = await handleApi(new Request('https://w' + path, { method, headers, body: opts.body ? JSON.stringify(opts.body) : undefined }), e);
  let j = null; try { j = await r.clone().json(); } catch {}
  return { r, j, status: r.status };
};
const login = async (email, password, ip) => { const r = await call('POST', '/api/staff/login', { body: { email, password }, ip }); const c = r.r.headers.get('set-cookie') || ''; return { ...r, cookie: c.split(';')[0], raw: c }; };
const PW = 'tra-sua-ngon-2026';

{ const r = await call('GET', '/api/admin/me'); check('no sign-in: admin asks to sign in (401)', r.status === 401 && r.j.error === 'staff_login_required'); }
{ const r = await login('owner@ancha.test', PW); check('no password set yet: sign-in refused', r.status === 401 && r.j.error === 'bad_login'); }
{ const r = await call('POST', '/api/staff/password', { jwt: owner, body: { password: 'short' } }); check('weak password refused', r.j.error === 'weak_password'); }
{ const r = await call('POST', '/api/staff/password', { jwt: owner, body: { password: 'owner@ancha.test' } }); check('email as password refused', r.j.error === 'weak_password'); }
{ const r = await call('POST', '/api/staff/password', { jwt: owner, body: { password: PW } }); check('owner signed in with Cloudflare sets a password', r.status === 200); }
check('password stored hashed only', !q1(`select 1 x from staff where pass_hash = ? or pass_salt = ?`, PW, PW) && q1(`select password_set_at from staff where id = '0b0b0b0b-0000-4000-8000-00000000000a'`).password_set_at);
check('setting a password is in the audit log', !!q1(`select 1 x from audit_log where action = 'set own password'`));
{ const r = await login('owner@ancha.test', 'wrong-password-1'); check('wrong password refused with tries left', r.status === 401 && r.j.tries_left === 9); }
const s1 = await login('OWNER@ancha.test ', PW);
check('sign in with email + password (case and spaces ignored)', s1.status === 200 && s1.j.role === 'owner');
check('session cookie: HttpOnly, Secure, SameSite=Strict, /api only', /HttpOnly/.test(s1.raw) && /Secure/.test(s1.raw) && /SameSite=Strict/.test(s1.raw) && /Path=\/api/.test(s1.raw), s1.raw);
{ const r = await call('GET', '/api/admin/me', { cookie: s1.cookie }); check('admin works with the session, no Cloudflare', r.status === 200 && r.j.email === 'owner@ancha.test'); }
{ const r = await call('GET', `/api/store/me`, { cookie: s1.cookie }); check('counter works with the session', r.status === 200); }
{ const r = await call('GET', '/api/admin/me', { jwt: owner }); check('Cloudflare Access still accepted during the switch-over', r.status === 200); }
{ const r = await call('POST', '/api/staff/password', { cookie: s1.cookie, body: { current: 'nope', password: 'another-good-one' } }); check('changing password needs the current one', r.j.error === 'wrong_password'); }
const s2 = await login('owner@ancha.test', PW, '10.0.0.6');
{ const r = await call('POST', '/api/staff/password', { cookie: s1.cookie, body: { current: PW, password: 'another-good-one' } });
  const other = await call('GET', '/api/admin/me', { cookie: s2.cookie }); const same = await call('GET', '/api/admin/me', { cookie: s1.cookie });
  check('new password signs out other devices, keeps this one', r.status === 200 && other.status === 401 && same.status === 200); }
// barista
const temp = await call('PATCH', '/api/admin/staff/0b0b0b0b-0000-4000-8000-00000000000b', { cookie: s1.cookie, body: { reset_password: true } });
check('owner gives a barista a one-time password (12 chars)', /^[A-Za-z2-9]{12}$/.test(temp.j.password || ''), JSON.stringify(temp.j));
check('the audit log does not contain the new password', !q1(`select 1 x from audit_log where detail like ?`, '%' + temp.j.password + '%'));
const sb = await login('bar@ancha.test', temp.j.password);
{ const r = await call('GET', '/api/store/me', { cookie: sb.cookie }); check('barista signs in to the counter', r.status === 200); }
{ const r = await call('GET', '/api/admin/me', { cookie: sb.cookie }); check('barista cannot open admin', r.status === 403); }
{ const r = await call('PATCH', '/api/admin/staff/0b0b0b0b-0000-4000-8000-00000000000a', { cookie: s1.cookie, body: { reset_password: true } }); check('owner cannot reset their own password from the staff list', r.status === 400); }
await call('PATCH', '/api/admin/staff/0b0b0b0b-0000-4000-8000-00000000000b', { cookie: s1.cookie, body: { is_active: false } });
{ const r = await call('GET', '/api/store/me', { cookie: sb.cookie }); check('switching a staff member off signs them out at once', r.status === 401); }
// lockout and limits
{ let last; for (let i = 0; i < 10; i++) last = await login('owner@ancha.test', 'bad-guess-' + i, '10.9.9.' + i);
  const lk = await login('owner@ancha.test', 'another-good-one', '10.9.9.99');
  const still = await call('GET', '/api/admin/me', { cookie: s1.cookie });
  check('10 wrong passwords lock new sign-ins for 15 min; the open session keeps working', lk.status === 429 && lk.j.error === 'locked' && still.status === 200, JSON.stringify(lk.j)); }
check('failed sign-ins are in the audit log', q1(`select count(*) n from audit_log where action = 'sign-in failed'`).n >= 10);
{ const fake = { calls: 0, async limit() { this.calls++; return { success: this.calls <= 2 }; } };
  const e2 = { ...env, RL_LOGIN: fake }; const st = [];
  for (let i = 0; i < 3; i++) st.push((await call('POST', '/api/staff/login', { body: { email: 'x@y.z', password: 'whatever-123' } }, e2)).status);
  check('sign-in attempts limited per IP', st[2] === 429, st.join(',')); }
{ const r = await call('GET', '/api/admin/me', { cookie: 'ancha_s=' + 'f'.repeat(64) }); check('forged session refused', r.status === 401); }
await call('POST', '/api/staff/logout', { cookie: s1.cookie });
{ const r = await call('GET', '/api/admin/me', { cookie: s1.cookie }); check('signed out', r.status === 401); }

console.log(`\nStaff sign-in: ${pass} passed, ${fails} failed`);
process.exit(fails ? 1 : 0);
