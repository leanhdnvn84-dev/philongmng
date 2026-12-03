// Staff sign-in without the Cloudflare page: owner sets a password, signs in with it, gives a barista a temporary one.
const { chromium } = require('playwright'); const crypto = require('crypto'); const fs = require('fs');
const BASE = 'https://camnow-staging.leanhdnvn84.workers.dev'; const KEY = fs.readFileSync(process.argv[2], 'utf8');
const D1 = 'https://api.cloudflare.com/client/v4/accounts/663a898141695ef68d7c25780e140c4d/d1/database/c0341053-1f21-4fe6-a175-4adf2853c700/query';
const b64u = (b) => Buffer.from(b).toString('base64url');
const jwt = (email) => { const h = b64u(JSON.stringify({ alg: 'RS256', kid: 'e2e' })), p = b64u(JSON.stringify({ email, aud: ['aud-staging'], exp: Math.floor(Date.now() / 1000) + 3600 })); return h + '.' + p + '.' + b64u(crypto.sign('sha256', Buffer.from(h + '.' + p), KEY)); };
let pass = 0, fail = 0; const ok = (c, n, x = '') => { if (c) { pass++; console.log('PASS', n); } else { fail++; console.log('FAIL', n, x); } };
const PW = 'e2e-' + crypto.randomBytes(6).toString('hex');
(async () => {
  const b = await chromium.launch({ executablePath: '/opt/pw-browsers/chromium', args: ['--no-sandbox'], proxy: { server: process.env.HTTPS_PROXY } });
  const errs = []; const block = (ctx) => ctx.route(/fonts\.(googleapis|gstatic)\.com/, (r) => r.abort());
  const acx = await b.newContext({ viewport: { width: 1280, height: 900 }, extraHTTPHeaders: { 'Cf-Access-Jwt-Assertion': jwt('leanhdnvn84@gmail.com') } }); await block(acx);
  await acx.request.post(D1, { data: { sql: `update staff set pass_hash = null, pass_salt = null, password_set_at = null, failed_attempts = 0, locked_until = null; delete from staff_sessions` } });
  // 1. owner, still signed in through Access, sets a password
  const a = await acx.newPage(); a.on('pageerror', (e) => errs.push(e.message));
  await a.goto(BASE + '/admin#staff', { waitUntil: 'domcontentloaded' }); await a.waitForSelector('#pwform', { timeout: 20000 });
  ok(await a.locator('#pwform .pill.red').count() === 1, 'staff page says the password is not set');
  await a.fill('#pwform input[name=pw]', PW); await a.fill('#pwform input[name=pw2]', PW); await a.click('#pwform button.btn');
  await a.waitForSelector('#pwform .pill.ok', { timeout: 10000 });
  ok(true, 'owner set a password');
  // barista with a temporary password
  const staff = await (await acx.request.get(BASE + '/api/admin/staff')).json();
  let bar = staff.find((s) => s.email === 'barista.e2e@ancha.test');
  if (!bar) { await acx.request.post(BASE + '/api/admin/staff', { data: { email: 'barista.e2e@ancha.test', role: 'barista', display_name: 'Bar E2E' } }); bar = (await (await acx.request.get(BASE + '/api/admin/staff')).json()).find((s) => s.email === 'barista.e2e@ancha.test'); }
  await a.reload({ waitUntil: 'domcontentloaded' }); await a.waitForSelector(`[data-resetpw="${bar.id}"]`, { timeout: 15000 });
  await a.click(`[data-resetpw="${bar.id}"]`); await a.click(`[data-resetpw="${bar.id}"]`);
  await a.waitForSelector('.pinbox', { timeout: 10000 });
  const temp = (await a.locator('.pinbox .num').innerText()).trim();
  ok(/^[A-Za-z2-9]{12}$/.test(temp), 'owner made a one-time password for the barista');
  // 2. a fresh browser with no Cloudflare: sign-in form
  const fresh = await b.newContext({ viewport: { width: 1280, height: 900 } }); await block(fresh);
  const p = await fresh.newPage(); p.on('pageerror', (e) => errs.push(e.message));
  await p.goto(BASE + '/admin', { waitUntil: 'domcontentloaded' }); await p.waitForSelector('#loginform', { timeout: 20000 });
  ok(true, 'admin shows the app sign-in form (no Cloudflare page)');
  await p.fill('#lemail', 'leanhdnvn84@gmail.com'); await p.fill('#lpass', 'not-the-password'); await p.click('#loginform button');
  await p.waitForSelector('#loginform .err', { timeout: 10000 });
  ok((await p.locator('#loginform .err').innerText()).includes('không đúng'), 'wrong password refused');
  await p.fill('#lemail', 'leanhdnvn84@gmail.com'); await p.fill('#lpass', PW); await p.click('#loginform button');
  await p.waitForSelector('.side', { timeout: 20000 });
  ok(true, 'owner signed in with email + password');
  await p.screenshot({ path: __dirname + '/login-admin.png' });
  await p.goto(BASE + '/store', { waitUntil: 'domcontentloaded' }); await p.waitForSelector('.k-head', { timeout: 20000 });
  ok(true, 'the same session opens the counter');
  await p.goto(BASE + '/admin', { waitUntil: 'domcontentloaded' }); await p.waitForSelector('[data-logout]', { timeout: 20000 }); await p.click('[data-logout]');
  await p.waitForSelector('#loginform', { timeout: 15000 });
  ok(true, 'sign out returns to the sign-in form');
  // 3. barista on the counter tablet
  const t = await (await b.newContext({ viewport: { width: 1180, height: 820 } })).newPage(); t.on('pageerror', (e) => errs.push(e.message));
  await t.goto(BASE + '/store', { waitUntil: 'domcontentloaded' }); await t.waitForSelector('#loginform', { timeout: 20000 });
  await t.screenshot({ path: __dirname + '/login-store.png' });
  await t.fill('#lemail', 'barista.e2e@ancha.test'); await t.fill('#lpass', temp); await t.click('#loginform button');
  await t.waitForSelector('.k-head', { timeout: 20000 });
  ok(true, 'barista signed in to the counter with the temporary password');
  await t.goto(BASE + '/admin', { waitUntil: 'domcontentloaded' }); await t.waitForTimeout(3000);
  ok(await t.locator('.side').count() === 0, 'barista cannot open admin');
  ok(errs.length === 0, 'no page errors', errs.join(' | '));
  console.log(`\nLogin e2e: ${pass} passed, ${fail} failed`); await b.close(); process.exit(fail ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });
