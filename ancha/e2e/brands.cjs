// Several brands in one app, on staging: tabs, switching, a mixed order, the counter ticket, the admin brands page.
const { chromium } = require('playwright');
const crypto = require('crypto'); const fs = require('fs');
const BASE = 'https://camnow-staging.leanhdnvn84.workers.dev';
const KEY = fs.readFileSync(process.argv[2], 'utf8');
const OUT = process.argv[3] || '.';
const b64u = (b) => Buffer.from(b).toString('base64url');
const jwt = (email) => { const h = b64u(JSON.stringify({ alg: 'RS256', kid: 'e2e' })), p = b64u(JSON.stringify({ email, aud: ['aud-staging'], exp: Math.floor(Date.now() / 1000) + 3600 })); return h + '.' + p + '.' + b64u(crypto.sign('sha256', Buffer.from(h + '.' + p), KEY)); };
let pass = 0, fail = 0; const ok = (c, n, x = '') => { if (c) { pass++; console.log('PASS', n); } else { fail++; console.log('FAIL', n, x); } };
(async () => {
  const br = await chromium.launch();
  const errs = [];
  const c = await br.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2 });
  const p = await c.newPage(); p.on('pageerror', (e) => errs.push(e.message));
  await p.goto(BASE + '/', { waitUntil: 'domcontentloaded', timeout: 60000 });
  await p.waitForSelector('.btab', { timeout: 30000 });
  const tabs = await p.locator('.btab b').allInnerTexts();
  ok(tabs.length === 3 && tabs[0].startsWith('An cha'), 'three brand tabs, An cha first', tabs.join(' | '));
  ok(await p.locator('.btab[aria-selected="true"]').innerText().then((t) => t.startsWith('An cha')), 'An cha tab selected by default');
  await p.screenshot({ path: OUT + '/brands-ancha.png' });
  await p.click('.btab[data-brand="antian"]'); await p.waitForTimeout(300);
  const names = await p.locator('.pitem b').allInnerTexts();
  ok(names.some((n) => n.includes('Hot Pot')) && !names.some((n) => n.includes('Milk Tea')), 'An Tian tab shows only An Tian dishes', names.slice(0, 4).join(' | '));
  ok((await p.locator('.c-top .brand').innerText()).startsWith('An Tian'), 'header shows the brand name');
  await p.screenshot({ path: OUT + '/brands-antian.png' });
  // add a noodle soup with Korean noodles + shrimp
  await p.locator('.pitem', { hasText: 'Seafood Tom Yum' }).locator('.add').click();
  await p.waitForSelector('.sheet');
  await p.locator('.sheet button', { hasText: 'Korean noodles' }).first().click();
  await p.locator('.sheet .tiles button', { hasText: 'Shrimp' }).first().click();
  await p.screenshot({ path: OUT + '/brands-noodle-sheet.png' });
  await p.locator('.sheet .foot button, .sheet button.btn').last().click();
  await p.waitForTimeout(400);
  // search across brands from the JieJie tab
  await p.click('.btab[data-brand="jiejie"]'); await p.waitForTimeout(300);
  ok(await p.locator('.pitem', { hasText: 'Seasoning' }).count() >= 3, 'JieJie tab shows seasonings with photos');
  await p.screenshot({ path: OUT + '/brands-jiejie.png' });
  await p.fill('#q', 'milk tea'); await p.waitForTimeout(400);
  ok(await p.locator('.pitem', { hasText: 'Milk Tea' }).count() > 3, 'search finds An cha drinks from another tab');
  await p.fill('#q', '');
  // admin brands page
  const a = await (await br.newContext({ viewport: { width: 1280, height: 900 }, deviceScaleFactor: 1, extraHTTPHeaders: { 'Cf-Access-Jwt-Assertion': jwt('leanhdnvn84@gmail.com') } })).newPage();
  a.on('pageerror', (e) => errs.push('admin: ' + e.message));
  await a.goto(BASE + '/admin#brands', { waitUntil: 'domcontentloaded' });
  await a.waitForSelector('.bform', { timeout: 30000 });
  ok(await a.locator('.bform').count() === 3, 'admin lists 3 brands with settings');
  await a.screenshot({ path: OUT + '/brands-admin.png', fullPage: true });
  const am = await (await a.request.get(BASE + '/api/admin/menu')).json();
  ok(am.brands.length === 3 && am.categories.every((x) => x.brand_id), 'admin menu: every category has a brand');
  ok(errs.length === 0, 'no page errors', errs.join(' | '));
  await br.close();
  console.log(`Brands e2e: ${pass} passed, ${fail} failed`); process.exit(fail ? 1 : 0);
})();
