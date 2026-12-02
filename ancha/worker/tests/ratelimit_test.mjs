// Rate limit wiring with a fake Workers rate-limit binding (limit N per key).
// Normal use is never counted (customers share carrier IPs); guessable endpoints and failed order lookups are.
import { handleApi } from './api.mjs';
let pass = 0, fails = 0; const check = (n, ok, x = '') => { if (ok) { pass++; console.log('PASS', n); } else { fails++; console.log('FAIL', n, x); } };
const fake = (limit) => { const seen = new Map(); return { calls: [], async limit({ key }) { this.calls.push(key); const n = (seen.get(key) || 0) + 1; seen.set(key, n); return { success: n <= limit }; } }; };
const DB = { prepare: () => ({ bind() { return this; }, async first() { return null; }, async all() { return { results: [] }; }, async run() { return { meta: {} }; } }), async batch(s) { return s.map(() => ({ results: [] })); } };
const env = { DB, MERCHANT_SLUG: 'ancha', ORDER_TOKEN_SECRET: 'x', RL_PUBLIC: fake(3), RL_ORDER: fake(1), RL_LOGIN: fake(2), RL_GEO: fake(1), RL_PROBE: fake(2) };
const req = (path, ip, init = {}) => handleApi(new Request('https://w' + path, { ...init, headers: { 'CF-Connecting-IP': ip, 'content-type': 'application/json' } }), env);
const menu = []; for (let i = 0; i < 10; i++) menu.push((await req('/api/menu?slug=ancha', '1.1.1.1')).status);
check('menu is never rate limited (shared carrier IPs)', !menu.includes(429), menu.join(','));
const pr = []; for (let i = 0; i < 4; i++) pr.push((await req('/api/promo?code=X' + i, '1.1.1.1')).status);
check('promo code guessing: 4th try from one IP gets 429', pr[3] === 429 && pr[0] !== 429, pr.join(','));
check('another IP is not affected', (await req('/api/promo?code=Y', '2.2.2.2')).status !== 429);
const probe = []; for (let i = 0; i < 3; i++) probe.push((await req(`/api/orders/AC00000${i}?t=${'A'.repeat(32)}`, '6.6.6.6')).status);
check('failed order lookups: 404, 404, then 429', probe.join(',') === '404,404,429', probe.join(','));
const mo = (await req('/api/me/orders', '6.6.6.6', { method: 'POST', body: '{"orders":[]}' })).status;
check('a lookup that does not fail is not blocked', mo === 200, String(mo));
const o1 = (await req('/api/orders', '3.3.3.3', { method: 'POST', body: '{}' })).status, o2 = (await req('/api/orders', '3.3.3.3', { method: 'POST', body: '{}' })).status;
check('placing orders has its own limit', o1 !== 429 && o2 === 429, o1 + ',' + o2);
const l = []; for (let i = 0; i < 3; i++) l.push((await req('/api/rider/login', '4.4.4.4', { method: 'POST', body: '{"phone":"012345678","pin":"000000"}' })).status);
check('rider sign-in: 3rd try from one IP gets 429', l[2] === 429, l.join(','));
const g = [(await req('/api/geo/reverse?lat=11.5&lng=104.9', '5.5.5.5')).status, (await req('/api/geo/reverse?lat=11.5&lng=104.9', '5.5.5.5')).status];
check('address lookup limited separately', g[1] === 429, g.join(','));
check('staff routes are not counted', (await req('/api/store/me', '1.1.1.1')).status !== 429);
console.log(`\nRate limits: ${pass} passed, ${fails} failed`); process.exit(fails ? 1 : 0);
