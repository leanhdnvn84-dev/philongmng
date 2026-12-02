const { chromium } = require('playwright');
const crypto = require('crypto'); const fs = require('fs');
const BASE = 'https://camnow-staging.leanhdnvn84.workers.dev';
const KEY = fs.readFileSync(process.argv[2], 'utf8');
const D1 = 'https://api.cloudflare.com/client/v4/accounts/663a898141695ef68d7c25780e140c4d/d1/database/c0341053-1f21-4fe6-a175-4adf2853c700/query';
const b64u = (b) => Buffer.from(b).toString('base64url');
const jwt = (email) => { const h = b64u(JSON.stringify({ alg: 'RS256', kid: 'e2e' })), p = b64u(JSON.stringify({ email, aud: ['aud-staging'], exp: Math.floor(Date.now() / 1000) + 3600 })); return h + '.' + p + '.' + b64u(crypto.sign('sha256', Buffer.from(h + '.' + p), KEY)); };
const OWNER = jwt('leanhdnvn84@gmail.com');
let pass = 0, fail = 0; const ok = (c, n, x = '') => { if (c) { pass++; console.log('PASS', n); } else { fail++; console.log('FAIL', n, x); } };
const SHOT = (p, n) => p.screenshot({ path: __dirname + '/d-' + n + '.png' });
const STORE = { latitude: 11.5440, longitude: 104.9165 }, HOME = { latitude: 11.5512, longitude: 104.9210 };
(async () => {
  const proxy = process.env.HTTPS_PROXY || process.env.https_proxy;
  const browser = await chromium.launch({ executablePath: '/opt/pw-browsers/chromium', args: ['--no-sandbox'], proxy: proxy ? { server: proxy } : undefined });
  const block = async (ctx) => { await ctx.route(/fonts\.(googleapis|gstatic)\.com/, (r) => r.abort()); };
  const errs = [];
  const api = async (ctx, method, path, body) => { const r = await ctx.request.fetch(BASE + path, { method, headers: { 'Cf-Access-Jwt-Assertion': OWNER, 'content-type': 'application/json' }, data: body ? JSON.stringify(body) : undefined }); return { status: r.status(), j: await r.json().catch(() => null) }; };
  const sql = async (ctx, q) => (await (await ctx.request.post(D1, { data: { sql: q } })).json());

  // ---------- owner turns delivery on and adds a rider (admin page + API) ----------
  const actx = await browser.newContext({ viewport: { width: 1280, height: 900 }, extraHTTPHeaders: { 'Cf-Access-Jwt-Assertion': OWNER } }); await block(actx);
  const a = await actx.newPage(); a.on('pageerror', (e) => errs.push('admin: ' + e.message));
  await sql(actx, `delete from rider_sessions; update orders set rider_id = null, shift_id = null where rider_id is not null; delete from rider_shifts; delete from rider_locations; delete from riders`);
  await a.goto(BASE + '/admin#delivery', { waitUntil: 'domcontentloaded' });
  await a.waitForSelector('#delform', { timeout: 30000 });
  await a.waitForSelector('#delform .leaflet-container', { timeout: 15000 }).catch(() => {});
  ok(await a.locator('#delform .leaflet-container').count() === 1, 'admin: store location map renders');
  await a.check('#delform input[name=on]');
  await a.click('#delform button.btn');
  await a.waitForSelector('text=Đã lưu cài đặt giao hàng', { timeout: 10000 });
  ok((await api(actx, 'GET', '/api/admin/store')).j.accepts_delivery === true, 'admin: delivery turned on from the form');
  await a.click('button[data-sec="riders"]'); await a.click('[data-newrider]');
  const rphone = '0' + String(10000000 + Math.floor(Math.random() * 8999999));
  await a.fill('#riderform input[name=name]', 'Sokha E2E'); await a.fill('#riderform input[name=phone]', rphone);
  await a.click('#riderform button.btn');
  await a.waitForSelector('.pinbox', { timeout: 10000 });
  const pin = (await a.locator('.pinbox b .num').innerText()).trim();
  ok(/^\d{6}$/.test(pin), 'admin: rider added, PIN shown once');
  await SHOT(a, 'admin-riders');

  // ---------- rider signs in and starts a shift ----------
  const rctx = await browser.newContext({ viewport: { width: 390, height: 844 }, geolocation: STORE, permissions: ['geolocation'] }); await block(rctx);
  const r = await rctx.newPage(); r.on('pageerror', (e) => errs.push('rider: ' + e.message));
  await r.goto(BASE + '/rider', { waitUntil: 'domcontentloaded' });
  await r.waitForSelector('#login', { timeout: 30000 });
  await r.fill('#lphone', rphone.slice(1)); await r.fill('#lpin', pin === '000000' ? '111111' : '000000'); await r.click('#login button');
  await r.waitForSelector('.err', { timeout: 10000 });
  ok((await r.locator('.err').innerText()).includes('PIN is wrong'), 'rider: wrong PIN refused');
  r.on('response', async (x) => { if (x.url().includes('/api/rider/')) console.log('  rider api', x.request().method(), x.url().split('/api')[1], x.status(), (await x.text().catch(() => '')).slice(0, 160), JSON.stringify(x.headers()['set-cookie'] || '').slice(0, 80)); });
  ok(await r.inputValue('#lphone') === rphone.slice(1), 'rider: phone kept after a wrong PIN');
  await r.fill('#lpin', pin); await r.click('#login button');
  await r.waitForSelector('[data-act="start"]', { timeout: 15000 }).catch(async () => { console.log('PAGE:', (await r.locator('#app').innerText()).slice(0, 300)); throw new Error('no start'); });
  ok(true, 'rider: signed in');
  await r.click('[data-act="start"]'); await r.waitForSelector('text=Cash you hold', { timeout: 10000 });
  ok(true, 'rider: shift started');

  // ---------- customer orders a delivery ----------
  const cctx = await browser.newContext({ viewport: { width: 390, height: 844 }, geolocation: HOME, permissions: ['geolocation'] }); await block(cctx);
  const c = await cctx.newPage(); c.on('pageerror', (e) => errs.push('customer: ' + e.message));
  await c.goto(BASE + '/', { waitUntil: 'domcontentloaded', timeout: 60000 });
  await c.waitForSelector('.pitem', { timeout: 30000 });
  ok((await c.locator('.c-status').innerText()).includes('Delivery'), 'customer: home says Pick up · Delivery');
  await c.click('button.add[aria-label="Add Taiwan Milk Tea"]'); await c.waitForSelector('.sheet');
  await c.locator('.segbtn', { hasText: 'Large' }).click(); await c.locator('[data-q="1"]').click(); await c.click('[data-addcart]');
  await c.click('.cartbar .btn'); await c.waitForSelector('#placeBtn');
  await c.click('[data-mode="delivery"]');
  await c.waitForSelector('.leaflet-container', { timeout: 15000 });
  ok(true, 'customer: delivery map shown');
  await c.click('[data-locate]');
  await c.waitForSelector('text=delivery $0.50', { timeout: 15000 });
  ok(true, 'customer: "Use my location" sets the pin and quotes $0.50');
  await c.fill('#daddr', 'St. 163, house 12, green gate'); await c.fill('#dnote', 'call when here');
  await c.fill('#cname', 'E2E Dee'); await c.fill('#cphone', '012 ' + String(Math.floor(100000 + Math.random() * 899999)));
  ok((await c.locator('.sum').innerText()).includes('Delivery') && (await c.locator('.sum').innerText()).includes('$5.50'), 'customer: total $5.00 + $0.50 delivery', await c.locator('.sum').innerText());
  ok((await c.locator('.payopt').first().innerText()).includes('Cash to the rider'), 'customer: pay the rider in cash');
  ok(await c.locator('[data-when]').count() === 0, 'customer: no scheduling for delivery');
  await SHOT(c, 'customer-checkout');
  for (let i = 0; i < 40; i++) { const tk = await c.evaluate(() => (window.turnstile && document.querySelector('[name="cf-turnstile-response"]')?.value) || ''); if (tk) break; await c.waitForTimeout(500); }
  await c.click('#placeBtn');
  await c.waitForSelector('.pcode', { timeout: 20000 });
  const code = (await c.locator('.topbar h1').innerText()).match(/AC\d{6}/)[0];
  const dcode = (await c.locator('.pcode strong').innerText()).trim();
  ok(/^\d{4}$/.test(dcode), 'customer: delivery code shown ' + code);
  ok((await c.locator('.pad').innerText()).includes('Pay the rider in cash'), 'customer: tracking says pay the rider');

  // ---------- counter accepts and gives it to the rider ----------
  const sctx = await browser.newContext({ viewport: { width: 1280, height: 860 }, extraHTTPHeaders: { 'Cf-Access-Jwt-Assertion': OWNER } }); await block(sctx);
  const s = await sctx.newPage(); s.on('pageerror', (e) => errs.push('counter: ' + e.message));
  await s.goto(BASE + '/store', { waitUntil: 'domcontentloaded' });
  await s.waitForSelector(`.ticket:has-text("${code}")`, { timeout: 30000 });
  const tk = () => s.locator('.ticket', { hasText: code });
  ok((await tk().innerText()).includes('St. 163'), 'counter: delivery ticket shows the address');
  for (const label of ['Accept', 'Start making']) { await tk().locator('button', { hasText: label }).click(); await s.waitForTimeout(1000); }
  await tk().locator('[data-assign]').first().click(); await s.waitForTimeout(1200);
  ok((await tk().innerText()).toUpperCase().includes('SOKHA E2E'), 'counter: given to the rider while making');
  await tk().locator('button', { hasText: 'Mark ready' }).click(); await s.waitForTimeout(1200);
  ok(await tk().locator('button', { hasText: 'Picked up' }).count() === 0, 'counter: no "Picked up" button on a delivery order');
  await SHOT(s, 'counter-ready');

  // ---------- rider picks up; customer sees live position ----------
  await r.reload({ waitUntil: 'domcontentloaded' });
  await r.waitForSelector(`[data-open]`, { timeout: 20000 });
  await r.click('[data-open]');
  await r.waitForSelector('[data-act="pickup"]', { timeout: 10000 });
  ok(await r.locator('a', { hasText: 'Navigate with Google Maps' }).count() === 1, 'rider: Google Maps button');
  await r.click('[data-act="pickup"]');
  await r.waitForSelector('text=Sharing location with the customer', { timeout: 15000 });
  ok(true, 'rider: on the way, sharing location');
  await rctx.setGeolocation({ latitude: 11.5480, longitude: 104.9190 });
  await r.waitForTimeout(11500); await rctx.setGeolocation({ latitude: 11.5485, longitude: 104.9192 }); await r.waitForTimeout(1500);
  await SHOT(r, 'rider-onway');
  const loc = await sql(actx, `select lat, at from rider_locations`);
  ok(loc.result[0].results.length === 1 && loc.result[0].results[0].lat > 11.547, 'rider: position reached the server', JSON.stringify(loc.result[0].results));
  await c.waitForSelector('.leaflet-container', { timeout: 25000 });
  await c.waitForSelector('#tinfo .pill', { timeout: 15000 });
  ok((await c.locator('#tinfo').innerText()).toUpperCase().includes('LIVE'), 'customer: map shows the rider live', await c.locator('#tinfo').innerText());
  ok((await c.locator('.pad').innerText()).includes('Sokha E2E'), 'customer: rider name shown');
  await SHOT(c, 'customer-live');

  // ---------- rider switches to Google Maps for 3 minutes ----------
  await sql(actx, `update rider_locations set at = strftime('%Y-%m-%dT%H:%M:%fZ', 'now', '-180 seconds'); update orders set picked_up_at = strftime('%Y-%m-%dT%H:%M:%fZ', 'now', '-300 seconds') where code = '${code}'`);
  await c.reload({ waitUntil: 'domcontentloaded' }); 
  await c.evaluate(() => {}); await c.waitForSelector('.pitem, .topbar', { timeout: 20000 });
  await c.click('button[data-go="orders"]').catch(() => {}); await c.waitForSelector(`[data-track="${code}"]`, { timeout: 15000 }); await c.click(`[data-track="${code}"]`);
  await c.waitForSelector('#tinfo .pill', { timeout: 20000 });
  const est = await c.locator('#tinfo').innerText();
  ok(est.toUpperCase().includes('ESTIMATED POSITION') && est.includes('last seen'), 'customer: estimated position after 3 min without signal', est);
  await SHOT(c, 'customer-estimated');
  await s.reload({ waitUntil: 'domcontentloaded' }); await s.waitForSelector(`.ticket:has-text("${code}")`, { timeout: 20000 });
  ok((await tk().innerText()).includes('No position for 3 min'), 'counter: lost signal flagged with rider phone', await tk().innerText());
  await SHOT(s, 'counter-lost');

  // ---------- delivered with the code ----------
  await r.reload({ waitUntil: 'domcontentloaded' }); await r.waitForSelector('[data-open]', { timeout: 15000 }); await r.click('[data-open]');
  await r.click('[data-act="keypad"]');
  for (const k of (dcode === '0000' ? '1111' : '0000')) await r.click(`[data-k="${k}"]`);
  await r.waitForSelector('.err', { timeout: 10000 });
  ok((await r.locator('.err').innerText()).includes("doesn't match"), 'rider: wrong code refused');
  for (const k of dcode) await r.click(`[data-k="${k}"]`);
  await r.waitForSelector('text=Cash you hold', { timeout: 15000 });
  ok((await r.locator('.card').first().innerText()).includes('$5.50'), 'rider: holds $5.50 after delivery', await r.locator('.card').first().innerText());
  const ord = await sql(actx, `select status, cash_collected_cents, signal_gaps from orders where code = '${code}'`);
  const o = ord.result[0].results[0];
  ok(o.status === 'completed' && o.cash_collected_cents === 550 && o.signal_gaps >= 1, 'server: completed, $5.50 cash, gap counted', JSON.stringify(o));
  await c.waitForTimeout(11000);
  ok((await c.locator('.trackhero').innerText()).includes('Delivered'), 'customer: sees Delivered');

  // ---------- end of shift, counter checks cash ----------
  await r.click('[data-act="end"]'); await r.click('[data-act="end"]');
  await r.waitForSelector('text=Hand $5.50 to the counter', { timeout: 15000 });
  ok(true, 'rider: told to hand $5.50 to the counter');
  await s.click('[data-act="riders"]'); await s.waitForSelector('form[data-shift]', { timeout: 10000 });
  await s.fill('form[data-shift] input[name=got]', '5.00'); await s.fill('form[data-shift] input[name=note]', 'e2e short');
  await s.click('form[data-shift] button'); await s.waitForSelector('text=Difference', { timeout: 10000 });
  ok(true, 'counter: cash confirmed with a difference');
  await SHOT(s, 'counter-cash');

  // ---------- admin views ----------
  await a.click('button[data-sec="orders"]'); await a.waitForSelector(`tr[data-order]:has-text("${code}")`, { timeout: 15000 });
  await a.click(`tr[data-order]:has-text("${code}")`); await a.waitForSelector('.odetail', { timeout: 10000 });
  const det = await a.locator('.odetail').innerText();
  ok(det.includes('Sokha E2E') && det.includes('mất tín hiệu'), 'admin: order detail with rider and signal gaps', det.slice(0, 300));
  await SHOT(a, 'admin-orders');
  await a.click('button[data-sec="cash"]'); await a.waitForSelector('text=e2e short', { timeout: 10000 });
  ok((await a.locator('table').first().innerText()).includes('−$0.50'), 'admin: cash page shows −$0.50');
  await SHOT(a, 'admin-cash');

  ok(errs.length === 0, 'no page errors', errs.join(' | '));
  console.log(`\nDelivery e2e: ${pass} passed, ${fail} failed`);
  await browser.close(); process.exit(fail ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });
