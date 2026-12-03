const { chromium } = require('playwright');
const crypto = require('crypto'); const fs = require('fs');
const BASE = 'https://camnow-staging.leanhdnvn84.workers.dev';
const KEY = fs.readFileSync(process.argv[2], 'utf8');
const b64u = (b) => Buffer.from(b).toString('base64url');
const jwt = (email) => { const h = b64u(JSON.stringify({ alg: 'RS256', kid: 'e2e' })), p = b64u(JSON.stringify({ email, aud: ['aud-staging'], exp: Math.floor(Date.now() / 1000) + 3600 })); return h + '.' + p + '.' + b64u(crypto.sign('sha256', Buffer.from(h + '.' + p), KEY)); };
let pass = 0, fail = 0; const ok = (c, n, x = '') => { if (c) { pass++; console.log('PASS', n); } else { fail++; console.log('FAIL', n, x); } };
(async () => {
  const proxy = process.env.HTTPS_PROXY || process.env.https_proxy;
  const browser = await chromium.launch({ executablePath: '/opt/pw-browsers/chromium', args: ['--no-sandbox'], proxy: proxy ? { server: proxy } : undefined });
  const block = async (ctx) => { await ctx.route(/fonts\.(googleapis|gstatic)\.com/, (r) => r.abort()); };
  const errs = [];

  // ---------- customer ----------
  const cctx = await browser.newContext({ viewport: { width: 390, height: 844 } }); await block(cctx);
  const c = await cctx.newPage(); c.on('pageerror', (e) => errs.push('customer: ' + e.message));
  await c.goto(BASE + '/', { waitUntil: 'domcontentloaded', timeout: 60000 });
  await c.waitForSelector('.pitem', { timeout: 30000 });
  ok(await c.locator('.pitem').count() === 50, 'menu lists all 50 drinks', String(await c.locator('.pitem').count()));
  const imgOk = await c.evaluate(async () => { const im = document.querySelector('.bcard img'); await new Promise((r) => (im.complete ? r() : im.onload = r)); return im.naturalWidth > 0; });
  ok(imgOk, 'drink photos load from R2');
  ok(await c.locator('.bcard').count() === 6, 'six best sellers shown');
  ok(await c.locator('text=Less sugar. More love.').count() > 0, 'brand line on the hero');
  await c.click('button.add[aria-label="Add Taiwan Milk Tea"]');
  await c.waitForSelector('.sheet');
  ok(!(await c.locator('[data-addcart]').isDisabled()), 'sensible defaults picked (size, sugar, ice)');
  await c.locator('.segbtn', { hasText: 'Large' }).click();
  await c.locator('.tiles button', { hasText: 'Black Bubble' }).click();
  await c.locator('[data-q="1"]').click();
  const addTxt = await c.locator('[data-addcart]').innerText();
  ok(addTxt.includes('$6.00'), 'price: (1.50 + 1.00 large + 0.50 topping) x 2 = $6.00', addTxt);
  await c.click('[data-addcart]');
  await c.click('.cartbar .btn');
  await c.waitForSelector('#placeBtn');
  await c.fill('#cname', 'E2E Sokha'); await c.fill('#cphone', '012 ' + String(Math.floor(100000 + Math.random() * 899999)));
  await c.fill('#promo', 'ANCHA10'); await c.click('[data-promo]');
  await c.waitForSelector('text=applied when you order', { timeout: 15000 });
  ok((await c.locator('.sum').innerText()).includes('−$0.60'), 'promo estimate −$0.60');
  for (let i = 0; i < 40; i++) { const tk = await c.evaluate(() => (window.turnstile && document.querySelector('[name="cf-turnstile-response"]')?.value) || ''); if (tk) break; await c.waitForTimeout(500); }
  await c.click('#placeBtn');
  await c.waitForSelector('.pcode', { timeout: 20000 });
  const code = (await c.locator('.topbar h1').innerText()).match(/AC\d{6}/)[0];
  ok(/AC\d{6}/.test(code), 'order placed: ' + code);
  const trk = await c.locator('.pad').innerText();
  ok(trk.includes('Taiwan Milk Tea') && trk.includes('$5.40'), 'tracking shows real item name and total $5.40', trk.slice(0, 200));

  // ---------- counter ----------
  const sctx = await browser.newContext({ viewport: { width: 1180, height: 820 }, extraHTTPHeaders: { 'Cf-Access-Jwt-Assertion': jwt('leanhdnvn84@gmail.com') } }); await block(sctx);
  const s = await sctx.newPage(); s.on('pageerror', (e) => errs.push('counter: ' + e.message));
  await s.goto(BASE + '/store', { waitUntil: 'domcontentloaded' });
  await s.waitForSelector(`text=${code}`, { timeout: 30000 });
  ok(true, 'counter shows the new order in New');
  const tix = s.locator('.ticket', { hasText: code });
  ok((await tix.innerText()).includes('Taiwan Milk Tea') && (await tix.innerText()).includes('Black Bubble'), 'ticket shows drink and topping', await tix.innerText());
  for (const label of ['Accept', 'Start making', 'Mark ready', 'Picked up']) { await s.locator('.ticket', { hasText: code }).locator('button', { hasText: label }).click(); await s.waitForTimeout(900); }
  ok(await s.locator(`.ticket:has-text("${code}")`).count() === 0, 'order leaves the board after pick up');
  ok(Number(await s.locator('.k-stats div:nth-child(4) strong').innerText()) >= 1, 'orders today counted');
  await s.click('[data-act="stock"]'); await s.waitForSelector('.drawer');
  const SW = '[data-kind="option"][aria-label="Sold out: Salted Egg"]'; await s.click(SW); await s.waitForTimeout(800);
  ok(await s.getAttribute(SW, 'aria-checked') === 'true', 'topping marked sold out');
  await s.click(SW); await s.waitForTimeout(800);
  await s.click('[data-act="stock-close"]');
  await s.click('[data-act="pause"]'); await s.waitForSelector('.paused', { timeout: 10000 });
  const closed = await (await cctx.request.get(BASE + '/api/menu?slug=ancha')).json();
  ok(closed.branches[0].is_open === false, 'pause makes the shop closed for customers');
  await s.click('[data-act="pause"]'); await s.waitForTimeout(1200);
  ok(await s.locator('.paused').count() === 0, 'resume orders');

  // ---------- admin ----------
  const a = await sctx.newPage(); a.on('pageerror', (e) => errs.push('admin: ' + e.message));
  await a.goto(BASE + '/admin', { waitUntil: 'domcontentloaded' });
  await a.waitForSelector('.kpi', { timeout: 30000 });
  const kp = await a.locator('.kpis').innerText();
  ok(/\$\d+\.\d\d/.test(kp) && !kp.includes('$0.00\n'), 'overview shows revenue', kp.replace(/\n/g, ' | '));
  ok((await a.locator('.top5').innerText()).includes('Taiwan Milk Tea'), 'top drinks include Taiwan Milk Tea');
  await a.click('[data-sec="menu"]'); await a.waitForSelector('table');
  const am = await (await sctx.request.get(BASE + '/api/admin/menu')).json();
  ok(await a.locator('tbody tr').count() === am.products.length && am.products.length >= 50, 'menu table lists every product of every brand', String(am.products.length));
  await a.locator('tr', { hasText: 'Taiwan Milk Tea' }).first().locator('[data-edit]').click();
  await a.waitForSelector('#pform');
  await a.fill('#pform input[name=price]', '1.60'); await a.click('#pform button.grow');
  await a.waitForSelector('text=Menu của khách cập nhật ngay', { timeout: 10000 });
  let menu = await (await sctx.request.get(BASE + '/api/menu?slug=ancha')).json();
  ok(menu.products.find((p) => p.name.en === 'Taiwan Milk Tea').base_price_cents === 160, 'price change reaches the customer menu');
  await a.locator('tr', { hasText: 'Taiwan Milk Tea' }).first().locator('[data-edit]').click(); await a.waitForSelector('#pform');
  await a.fill('#pform input[name=price]', '1.50'); await a.click('#pform button.grow'); await a.waitForTimeout(1200);
  await a.click('[data-sec="options"]'); await a.waitForSelector('.opts');
  ok(await a.locator('.opts > div').count() === am.groups.reduce((n, g) => n + g.options.length, 0), 'options page lists every choice');
  await a.click('[data-sec="promos"]'); await a.waitForSelector('table');
  await a.click('[data-newpromo]'); await a.fill('#promoform input[name=code]', 'E2E' + Date.now().toString().slice(-5)); await a.click('#promoform button');
  await a.waitForSelector('text=Đã tạo mã', { timeout: 10000 });
  ok(true, 'create promo code');
  await a.click('[data-sec="store"]'); await a.waitForSelector('#storeform');
  ok((await a.inputValue('#storeform input[name=phone]')).includes('855'), 'store settings load');
  await a.click('#storeform button'); await a.waitForSelector('text=Đã lưu cửa hàng', { timeout: 10000 }); ok(true, 'store settings save');
  await a.click('[data-sec="staff"]'); await a.waitForSelector('table');
  ok((await a.locator('tbody').innerText()).includes('leanhdnvn84@gmail.com'), 'staff list shows the owner');

  // ---------- customer again ----------
  await c.waitForFunction(() => document.body.innerText.includes('Picked up') && document.querySelector('.st.now b')?.innerText === 'Picked up', null, { timeout: 25000 }).then(() => ok(true, 'customer tracking reaches Picked up by itself')).catch(() => ok(false, 'customer tracking auto-update'));
  await c.click('[data-go="home"]'); await c.click('[data-go="rewards"]');
  await c.waitForFunction(() => /\d/.test(document.querySelector('.points strong')?.innerText || ''), null, { timeout: 10000 });
  ok(Number(await c.locator('.points strong').innerText()) >= 5, 'points added after pick up', await c.locator('.points strong').innerText());
  ok(errs.length === 0, 'no page errors', errs.join(' | '));
  await c.screenshot({ path: process.argv[3] + '/e2e-rewards.png' });
  await browser.close();
  console.log(`\nE2E result: ${pass} passed, ${fail} failed`);
})().catch((e) => { console.error('RUN ERROR', e.message); console.log(`E2E result: ${pass} passed, ${fail + 1} failed`); process.exit(1); });
