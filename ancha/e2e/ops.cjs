// Staging e2e for phase 1/2: customer cancel, rating, report + admin reply/refund, counter labels and day close,
// admin channels/backup/audit, private backups, and Content-Security-Policy violations on every page.
const { chromium } = require('playwright'); const crypto = require('crypto'); const fs = require('fs');
const BASE = 'https://camnow-staging.leanhdnvn84.workers.dev'; const KEY = fs.readFileSync(process.argv[2], 'utf8');
const b64u = (b) => Buffer.from(b).toString('base64url');
const jwt = (email) => { const h = b64u(JSON.stringify({ alg: 'RS256', kid: 'e2e' })), p = b64u(JSON.stringify({ email, aud: ['aud-staging'], exp: Math.floor(Date.now() / 1000) + 3600 })); return h + '.' + p + '.' + b64u(crypto.sign('sha256', Buffer.from(h + '.' + p), KEY)); };
const OWNER = jwt('leanhdnvn84@gmail.com');
let pass = 0, fail = 0; const ok = (c, n, x = '') => { if (c) { pass++; console.log('PASS', n); } else { fail++; console.log('FAIL', n, x); } };
(async () => {
  const browser = await chromium.launch({ executablePath: '/opt/pw-browsers/chromium', args: ['--no-sandbox'], proxy: { server: process.env.HTTPS_PROXY } });
  const csp = [], errs = [];
  const watch = (p, who) => { p.on('pageerror', (e) => errs.push(who + ': ' + e.message)); p.on('console', (m) => { if (/Content Security Policy|Refused to/i.test(m.text()) && !/fonts\.g/.test(m.text())) csp.push(who + ': ' + m.text().slice(0, 160)); }); };
  const block = (ctx) => ctx.route(/fonts\.(googleapis|gstatic)\.com/, (r) => r.abort());
  const staffCtx = await browser.newContext({ viewport: { width: 1280, height: 900 }, extraHTTPHeaders: { 'Cf-Access-Jwt-Assertion': OWNER } }); await block(staffCtx);
  const api = async (method, path, body) => { const r = await staffCtx.request.fetch(BASE + path, { method, headers: { 'content-type': 'application/json' }, data: body ? JSON.stringify(body) : undefined }); return { status: r.status(), j: await r.json().catch(() => null) }; };

  // ---------- a new phone: Orders must not stay on the loading skeleton (regression) ----------
  { const fresh = await (await browser.newContext({ viewport: { width: 390, height: 844 } })).newPage(); watch(fresh, 'new phone');
    await fresh.goto(BASE + '/', { waitUntil: 'domcontentloaded' }); await fresh.waitForSelector('.pitem', { timeout: 30000 });
    await fresh.click('button[data-go="orders"]'); await fresh.waitForSelector('text=No orders on this phone yet', { timeout: 10000 }).catch(() => {});
    ok(await fresh.locator('.skeleton').count() === 0 && await fresh.locator('text=No orders on this phone yet').count() === 1, 'new phone: Orders shows "no orders" instead of loading forever'); }

  // ---------- customer: place, cancel ----------
  const cctx = await browser.newContext({ viewport: { width: 390, height: 844 } }); await block(cctx);
  const c = await cctx.newPage(); watch(c, 'customer');
  const placePickup = async () => {
    await c.goto(BASE + '/', { waitUntil: 'domcontentloaded' }); await c.waitForSelector('.pitem', { timeout: 30000 });
    await c.click('button.add[aria-label="Add Taiwan Milk Tea"]'); await c.waitForSelector('.sheet'); await c.click('[data-addcart]');
    await c.click('.cartbar .btn'); await c.waitForSelector('#placeBtn');
    await c.fill('#cname', 'Ops E2E'); await c.fill('#cphone', '012 ' + String(Math.floor(100000 + Math.random() * 899999)));
    for (let i = 0; i < 40; i++) { const tk = await c.evaluate(() => (window.turnstile && document.querySelector('[name="cf-turnstile-response"]')?.value) || ''); if (tk) break; await c.waitForTimeout(500); }
    await c.click('#placeBtn'); await c.waitForSelector('.pcode', { timeout: 20000 });
    return (await c.locator('.topbar h1').innerText()).match(/AC\d{6}/)[0];
  };
  const code1 = await placePickup();
  ok(await c.locator('[data-cancelorder]').count() === 1, 'customer: cancel button on a new order');
  await c.click('[data-cancelorder]'); await c.click('[data-cancelorder]');
  await c.waitForSelector('text=This order was cancelled', { timeout: 15000 }).catch(() => {});
  const st1 = (await api('GET', `/api/admin/orders?q=${code1}&range=today`)).j.orders[0];
  ok(st1 && st1.status === 'cancelled', 'customer cancelled the order (two taps)', JSON.stringify(st1));

  // ---------- customer: rate + report after completion ----------
  const code2 = await placePickup();
  const id2 = (await api('GET', `/api/admin/orders?q=${code2}&range=today`)).j.orders[0].id;
  for (const s of ['accepted', 'preparing', 'ready', 'completed']) await api('POST', `/api/store/orders/${id2}/status`, { status: s });
  await c.reload({ waitUntil: 'domcontentloaded' }); await c.click('button[data-go="orders"]'); await c.waitForSelector(`[data-again="${code2}"]`, { timeout: 15000 });
  await c.evaluate((code) => { location.hash = '#track'; localStorage.setItem('ancha_last_order', JSON.stringify(code)); }, code2); await c.reload({ waitUntil: 'domcontentloaded' });
  await c.waitForSelector('#rateform', { timeout: 20000 });
  await c.click('[data-star="4"]'); await c.fill('#ratecomment', 'nice, less ice next time'); await c.click('#rateform button.btn');
  await c.waitForSelector('text=Thank you for your rating', { timeout: 15000 });
  ok(true, 'customer rated 4 stars');
  await c.click('[data-tickettoggle]'); await c.selectOption('#tkind', 'wrong_item'); await c.fill('#tmsg', 'Got sugar 100%, asked for 30%');
  await c.click('#ticketform button.grow'); await c.waitForSelector('text=waiting for the shop', { timeout: 15000 });
  ok(true, 'customer reported a problem');

  // ---------- admin: reply + refund ----------
  const a = await staffCtx.newPage(); watch(a, 'admin');
  await a.goto(BASE + '/admin#feedback', { waitUntil: 'domcontentloaded' }); await a.waitForSelector(`form[data-ticket]:has-text("${code2}")`, { timeout: 20000 });
  const tf = a.locator(`form[data-ticket]:has-text("${code2}")`);
  await tf.locator('input[name=reply]').fill('Sorry! 50 cents back at the counter.'); await tf.locator('input[name=refund]').fill('0.50');
  await tf.locator('button[value=resolved]').click(); await a.waitForSelector('text=Đã giải quyết', { timeout: 10000 });
  ok(await a.waitForSelector(`tr:has-text("${code2}"):has-text("$0.50")`, { timeout: 10000 }).then(() => true).catch(() => false), 'admin resolved the report with a $0.50 refund');
  await c.reload({ waitUntil: 'domcontentloaded' }); await c.waitForSelector('text=Refund:', { timeout: 20000 });
  ok((await c.locator('.pad').innerText()).includes('50 cents back'), 'customer sees the reply and refund');
  await c.screenshot({ path: __dirname + '/ops-customer.png' });

  // ---------- counter: labels, day close ----------
  const code3 = await placePickup();
  const id3 = (await api('GET', `/api/admin/orders?q=${code3}&range=today`)).j.orders[0].id;
  await api('POST', `/api/store/orders/${id3}/status`, { status: 'accepted' });
  const s = await staffCtx.newPage(); watch(s, 'counter');
  await s.goto(BASE + '/store', { waitUntil: 'domcontentloaded' }); await s.waitForSelector(`.ticket:has-text("${code3}")`, { timeout: 20000 });
  await s.evaluate(() => { window.print = () => { window.__printed = true; }; });
  await s.locator('.ticket', { hasText: code3 }).locator('[data-print]').click();
  ok(await s.evaluate(() => window.__printed === true && document.querySelectorAll('#print .label').length === 1), 'counter: one label per cup sent to the printer');
  await api('POST', `/api/store/orders/${id3}/status`, { status: 'cancelled' });
  await s.click('[data-act="riders"]'); await s.waitForSelector('text=End of day', { timeout: 10000 });
  const closedAlready = await s.locator('text=Today is closed').count();
  if (!closedAlready) { await s.fill('#dayclose input[name=counted]', '1.00'); await s.click('#dayclose button.btn'); await s.waitForSelector('text=Today is closed', { timeout: 10000 }); }
  ok(await s.locator('text=Today is closed').count() === 1, 'counter: day closed with expected vs counted');
  await s.screenshot({ path: __dirname + '/ops-counter.png' });

  // ---------- admin: channels, backup, audit ----------
  await a.goto(BASE + '/admin#channels', { waitUntil: 'domcontentloaded' }); await a.waitForSelector('#chform', { timeout: 20000 });
  await a.selectOption('#chform select[name=channel]', 'grab'); await a.fill('#chform input[name=orders]', '9'); await a.fill('#chform input[name=gross]', '31.50'); await a.fill('#chform input[name=net]', '22.05');
  await a.click('#chform button.btn'); await a.waitForSelector('text=Đã lưu', { timeout: 10000 });
  ok(await a.waitForSelector('td:has-text("GrabFood")', { timeout: 10000 }).then(() => true).catch(() => false), 'admin: Grab day saved and compared');
  await a.goto(BASE + '/admin#system', { waitUntil: 'domcontentloaded' }); await a.waitForSelector('[data-backup]', { timeout: 20000 });
  await a.click('[data-backup]'); await a.waitForSelector('text=Đã sao lưu', { timeout: 20000 });
  ok(true, 'admin: backup now');
  ok((await a.locator('table').innerText()).includes('PUT channels'), 'admin: audit log shows the channel change');
  await a.screenshot({ path: __dirname + '/ops-admin.png' });
  const key = (await api('GET', '/api/admin/backups')).j[0].key;
  const pub = await staffCtx.request.get(BASE + '/media/' + key); const img = await staffCtx.request.get(BASE + '/media/menu/drink-taiwan-milk-tea.webp');
  ok(pub.status() === 404 && img.status() === 200, 'backups are never served publicly; photos still are', pub.status() + '/' + img.status());
  const h = await staffCtx.request.get(BASE + '/'); ok(/default-src 'self'/.test(h.headers()['content-security-policy'] || ''), 'pages carry a Content-Security-Policy');
  const health = await staffCtx.request.get(BASE + '/api/health'); ok((await health.json()).ok === true, 'health check');

  // ---------- CSP on the map and rider pages ----------
  const r = await (await browser.newContext({ viewport: { width: 390, height: 844 } })).newPage(); watch(r, 'rider');
  await r.goto(BASE + '/rider', { waitUntil: 'domcontentloaded' }); await r.waitForSelector('#login', { timeout: 20000 });
  ok(csp.length === 0, 'no Content-Security-Policy violations on customer, counter, admin, rider', csp.join(' | '));
  ok(errs.length === 0, 'no page errors', errs.join(' | '));
  console.log(`\nOps e2e: ${pass} passed, ${fail} failed`); await browser.close(); process.exit(fail ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });
