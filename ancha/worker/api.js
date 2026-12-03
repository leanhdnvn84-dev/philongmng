// An Cha Worker API on Cloudflare D1 (binding DB). The Worker is the only writer and enforces every rule.
// Env: DB (D1 binding), TURNSTILE_SECRET and ORDER_TOKEN_SECRET (secrets), ACCESS_TEAM_DOMAIN and ACCESS_AUD (vars, for staff),
//      MERCHANT_SLUG (var), RL_* (rate limit bindings). Without ACCESS_* every staff route refuses (fail closed);
//      without ORDER_TOKEN_SECRET no customer can read an order (fail closed).
//      Optional: TELEGRAM_BOT_TOKEN + TELEGRAM_WEBHOOK_SECRET (secrets) turn on the Telegram bot.
const JSON_HEADERS = { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store' };
const MAX_OPEN_ORDERS_PER_PHONE = 5;
const CAN_MOVE = {            // from -> allowed next states (cancel handled separately)
  placed: ['accepted', 'cancelled'], accepted: ['preparing', 'cancelled'], preparing: ['ready'], ready: ['completed'],
  delivery_failed: ['ready', 'cancelled']     // after a failed delivery the counter sends it again or cancels
};
const OPEN_STATUSES = `('placed','accepted','preparing','ready','out_for_delivery')`;
const now = () => new Date().toISOString();
const json = (body, status = 200) => new Response(JSON.stringify(body), { status, headers: JSON_HEADERS });
const fail = (status, error) => json({ error }, status);
const J = (s) => { try { return JSON.parse(s); } catch { return null; } };

// ---------- D1 helpers ----------
const one = async (env, sql, ...a) => env.DB.prepare(sql).bind(...a).first();
const many = async (env, sql, ...a) => (await env.DB.prepare(sql).bind(...a).all()).results;
const exec = (env, sql, ...a) => env.DB.prepare(sql).bind(...a).run();

// Errors raised by the rules below carry a key (same keys the browser understands).
class RuleError extends Error { constructor(key) { super(key); this.key = key; } }
const rule = (key) => { throw new RuleError(key); };

function dbError(err) {
  if (err instanceof RuleError) {
    const st = { forbidden: 403, not_found: 404, not_staff: 403, branch_required: 400, server_error: 500, already_closed: 409, already_rated: 409, already_resolved: 409, telegram_unavailable: 503 }[err.key] || 400;
    return fail(st, err.key);
  }
  if (/UNIQUE/i.test(String(err && err.message))) return fail(409, 'duplicate');
  console.error('db error', err && err.message);
  return fail(500, 'server_error');
}

// Opening hours are local time in Phnom Penh (UTC+7, no daylight saving). Keys: mon..sun, values [[start,end],...].
export function openAt(hours, when = new Date()) {
  const local = new Date(when.getTime() + 7 * 3600000);
  const day = ['sun', 'mon', 'tue', 'wed', 'thu', 'fri', 'sat'][local.getUTCDay()];
  const hm = String(local.getUTCHours()).padStart(2, '0') + ':' + String(local.getUTCMinutes()).padStart(2, '0');
  const ranges = (hours && hours[day]) || [];
  if (!Object.keys(hours || {}).length) return true;          // no hours set = always open
  return ranges.some(([a, b]) => hm >= a && hm < b);
}

// Start of today in Phnom Penh, as a UTC instant.
export function dayStartUtc(nowMs) {
  const local = new Date(nowMs + 7 * 3600000);
  local.setUTCHours(0, 0, 0, 0);
  return new Date(local.getTime() - 7 * 3600000);
}

export function normalisePhone(raw) {
  let p = String(raw || '').replace(/[\s().-]/g, '');
  if (/^0\d{8,9}$/.test(p)) p = '+855' + p.slice(1);
  else if (/^[1-9]\d{7,8}$/.test(p)) p = '+855' + p;          // local number typed without the leading 0
  if (/^855\d{8,9}$/.test(p)) p = '+' + p;
  return /^\+\d{8,15}$/.test(p) ? p : null;
}
async function readJson(request) { try { return await request.json(); } catch { return null; } }

// ---------- order access tokens ----------
// A customer reads an order only with the token handed out when the order was placed (it never travels with the phone number).
// token = HMAC-SHA256(ORDER_TOKEN_SECRET, order id), 32 url-safe characters. Nothing to store; the order id never reaches customers.
const tokenKeys = new Map();
async function orderToken(env, orderId) {
  if (!env.ORDER_TOKEN_SECRET) throw new RuleError('server_error');
  let key = tokenKeys.get(env.ORDER_TOKEN_SECRET);
  if (!key) { key = await crypto.subtle.importKey('raw', new TextEncoder().encode(env.ORDER_TOKEN_SECRET), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']); tokenKeys.set(env.ORDER_TOKEN_SECRET, key); }
  const sig = new Uint8Array(await crypto.subtle.sign('HMAC', key, new TextEncoder().encode('order:' + orderId)));
  return btoa(String.fromCharCode(...sig)).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '').slice(0, 32);
}
function sameText(a, b) {                       // constant time for equal lengths
  if (typeof a !== 'string' || typeof b !== 'string' || a.length !== b.length) return false;
  let d = 0; for (let i = 0; i < a.length; i++) d |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return d === 0;
}
// Same answer for "no such order" and "wrong token", so codes cannot be probed.
async function orderByToken(env, code, token) {
  if (!/^AC\d{6}$/.test(String(code || '')) || !/^[A-Za-z0-9_-]{32}$/.test(String(token || ''))) return null;
  const o = await one(env, `select * from orders where code = ?`, code);
  if (!o) return null;
  return sameText(await orderToken(env, o.id), token) ? o : null;
}

// ---------- rate limits (Workers rate limiting bindings; counted per IP, per Cloudflare location) ----------
const clientIp = (request) => request.headers.get('CF-Connecting-IP') || 'unknown';
async function limited(binding, key) {
  if (!binding) return false;                   // binding missing (local tests): no limit
  try { const { success } = await binding.limit({ key }); return !success; } catch { return false; }
}
const slowDown = () => json({ error: 'rate_limited' }, 429);

async function merchantBySlug(env, slug) {
  return one(env, `select * from merchants where slug = ? and status = 'active'`, slug);
}

async function verifyTurnstile(env, token, ip) {
  if (!token || !env.TURNSTILE_SECRET) return false;
  const form = new FormData();
  form.append('secret', env.TURNSTILE_SECRET); form.append('response', token);
  if (ip) form.append('remoteip', ip);
  const res = await fetch('https://challenges.cloudflare.com/turnstile/v0/siteverify', { method: 'POST', body: form });
  return (await res.json()).success === true;
}

// ---------- Cloudflare Access (staff) ----------
let certCache = { at: 0, keys: null };
function b64url(s) {
  s = s.replace(/-/g, '+').replace(/_/g, '/'); while (s.length % 4) s += '=';
  return Uint8Array.from(atob(s), (c) => c.charCodeAt(0));
}
async function accessCerts(env) {
  // staging only: lets end-to-end tests sign their own tokens. Never set ACCESS_TEST_JWKS in production.
  if (env.ENVIRONMENT === 'staging' && env.ACCESS_TEST_JWKS) return JSON.parse(env.ACCESS_TEST_JWKS).keys;
  if (certCache.keys && Date.now() - certCache.at < 3600_000) return certCache.keys;
  const res = await fetch('https://' + env.ACCESS_TEAM_DOMAIN + '/cdn-cgi/access/certs');
  const { keys } = await res.json();
  certCache = { at: Date.now(), keys };
  return keys;
}
// Verifies the Access JWT (RS256), expiry and audience. Returns the lower-case email or null.
export async function accessEmail(request, env) {
  if (!env.ACCESS_TEAM_DOMAIN || !env.ACCESS_AUD) return null;
  const token = request.headers.get('Cf-Access-Jwt-Assertion');
  if (!token) return null;
  const parts = token.split('.'); if (parts.length !== 3) return null;
  const dec = (s) => JSON.parse(new TextDecoder().decode(b64url(s)));
  const header = dec(parts[0]), payload = dec(parts[1]);
  const jwk = (await accessCerts(env)).find((k) => k.kid === header.kid);
  if (!jwk) return null;
  const key = await crypto.subtle.importKey('jwk', { kty: 'RSA', n: jwk.n, e: jwk.e, alg: 'RS256', ext: true },
    { name: 'RSASSA-PKCS1-v1_5', hash: 'SHA-256' }, false, ['verify']);
  const ok = await crypto.subtle.verify('RSASSA-PKCS1-v1_5', key, b64url(parts[2]), new TextEncoder().encode(parts[0] + '.' + parts[1]));
  if (!ok || payload.exp * 1000 < Date.now()) return null;
  const auds = String(env.ACCESS_AUD).split(',').map((x) => x.trim()).filter(Boolean);
  if (![].concat(payload.aud || []).some((a) => auds.includes(a))) return null;
  return String(payload.email || '').toLowerCase() || null;
}
// Staff are recognised by the app's own sign-in (cookie ancha_s) or, during the switch-over, by Cloudflare Access.
const STAFF_COOKIE = 'ancha_s', STAFF_DAYS = 30, STAFF_MAX_TRIES = 10;
async function staffBySession(request, env) {
  const token = cookieValue(request, STAFF_COOKIE);
  if (!token || !/^[0-9a-f]{64}$/.test(token)) return null;
  return one(env, `select st.* from staff_sessions ss join staff st on st.id = ss.staff_id where ss.token_hash = ? and ss.expires_at > ? and st.is_active = 1`,
    await sha256Hex(token), now());
}
async function staffAuth(request, env) {
  const bySession = await staffBySession(request, env);
  if (bySession) return { staff: bySession, via: 'password' };
  const email = await accessEmail(request, env);
  return { staff: await staffFor(env, email), via: 'access', email };
}
async function staffFor(env, email) {
  if (!email) return null;
  return one(env, `select * from staff where email = ? and is_active = 1`, email);
}

// ---------- menu ----------
// Reads several statements in one round trip to the database (the database can be far from the shop).
const readAll = async (env, stmts) => (await env.DB.batch(stmts.map(([sql, ...a]) => env.DB.prepare(sql).bind(...a)))).map((r) => r.results || []);

async function getMenu(env, url) {
  const m = await merchantBySlug(env, url.searchParams.get('slug') || env.MERCHANT_SLUG);
  if (!m) return fail(404, 'shop_not_found');
  const [brs, shiftRows_, cats, prods, pog, opts, soldOut, tgRows, brandRows] = await readAll(env, [
    [`select * from branches where merchant_id = ? order by name`, m.id],
    [`select s.branch_id, count(*) n from rider_shifts s join riders r on r.id = s.rider_id where s.ended_at is null and r.is_active = 1 and r.merchant_id = ? group by s.branch_id`, m.id],
    [`select * from categories where merchant_id = ? and is_active = 1 order by sort`, m.id],
    [`select * from products where merchant_id = ? and is_active = 1 order by sort`, m.id],
    [`select pog.product_id, pog.sort, g.id, g.name, g.kind, g.required, g.max_select
      from product_option_groups pog join option_groups g on g.id = pog.group_id where g.merchant_id = ? order by pog.sort`, m.id],
    [`select o.id, o.group_id, o.name, o.price_delta_cents, o.sort, o.image_key from options o
      join option_groups g on g.id = o.group_id where g.merchant_id = ? and o.is_active = 1 order by o.sort`, m.id],
    [`select s.branch_id, s.product_id, s.option_id from branch_sold_out s join branches b on b.id = s.branch_id where b.merchant_id = ?`, m.id],
    [`select value from settings where key = 'tg_bot_username'`],
    [`select * from brands where merchant_id = ? and is_active = 1 order by sort`, m.id]
  ]);
  const brands = brandRows.map(brandOut);
  const liveBrand = new Set(brands.map((b) => b.id));
  const onShift = Object.fromEntries(shiftRows_.map((r) => [r.branch_id, r.n]));
  const branches = brs.map((b) => ({ id: b.id, name: b.name, address: b.address, phone: b.phone, is_open: !!b.is_open, accepts_pickup: !!b.accepts_pickup,
    open_hours: J(b.open_hours) || {}, delivery: deliveryInfoFrom(b, onShift[b.id] || 0) }));
  const categories = cats.filter((c) => !c.brand_id || liveBrand.has(c.brand_id)).map((c) => ({ ...c, name: J(c.name) }));
  const liveCat = new Set(categories.map((c) => c.id));
  const products = prods.filter((p) => liveCat.has(p.category_id)).map((p) => ({ ...p, name: J(p.name), is_best: !!p.is_best, image: p.image_key ? '/media/' + p.image_key : null }));
  const byGroup = {};
  for (const o of opts) (byGroup[o.group_id] = byGroup[o.group_id] || []).push({ ...o, name: J(o.name), is_active: true, image: o.image_key ? '/media/' + o.image_key : null });
  const groupsByProduct = {};
  for (const r of pog) {
    (groupsByProduct[r.product_id] = groupsByProduct[r.product_id] || []).push({
      id: r.id, name: J(r.name), kind: r.kind, required: !!r.required, max_select: r.max_select, options: byGroup[r.id] || []
    });
  }
  return json({ merchant: { id: m.id, slug: m.slug, name: m.name }, brands, branches, categories, products, groupsByProduct, soldOut,
    telegram: env.TELEGRAM_BOT_TOKEN && tgRows[0] ? tgRows[0].value : null });
}

// A brand of the shop (An cha, An Tian, ...). open_hours null = the branch's hours.
function brandOut(b) {
  const hours = J(b.open_hours);
  return { id: b.id, slug: b.slug, name: J(b.name), tagline: J(b.tagline), color: b.color, sort: b.sort, is_active: !!b.is_active,
    open_hours: hours, open_now: hours ? openAt(hours) : null };
}

// ---------- ordering ----------
// Prices come from the database only. Returns lines and the subtotal, or throws a RuleError.
async function priceItems(env, merchantId, branchId, items, when = new Date()) {
  if (!Array.isArray(items) || items.length === 0) rule('empty_cart');
  const pids = [...new Set(items.map((it) => String(it.product_id || '')))];
  const ph = pids.map(() => '?').join(',');
  const [prods, groups, opts, sold] = await readAll(env, [
    [`select p.*, c.brand_id, b.is_active brand_active, b.open_hours brand_hours from products p
      left join categories c on c.id = p.category_id left join brands b on b.id = c.brand_id
      where p.merchant_id = ? and p.is_active = 1 and p.id in (${ph})`, merchantId, ...pids],
    [`select pog.product_id, g.id, g.name, g.kind, g.required, g.max_select from product_option_groups pog join option_groups g on g.id = pog.group_id
      where pog.product_id in (${ph})`, ...pids],
    [`select o.*, g.name as gname from options o join option_groups g on g.id = o.group_id
      where o.is_active = 1 and o.group_id in (select group_id from product_option_groups where product_id in (${ph}))`, ...pids],
    [`select product_id, option_id from branch_sold_out where branch_id = ?`, branchId]
  ]);
  const soldP = new Set(sold.map((r) => r.product_id).filter(Boolean)), soldO = new Set(sold.map((r) => r.option_id).filter(Boolean));
  const lines = []; let sub = 0;
  for (const it of items) {
    const qty = Number(it.qty);
    if (!Number.isInteger(qty) || qty < 1 || qty > 50) rule('bad_qty');
    const p = prods.find((x) => x.id === String(it.product_id || ''));
    if (!p || p.brand_active === 0) rule('product_unavailable');
    if (p.brand_hours && !openAt(J(p.brand_hours) || {}, when)) rule('brand_closed');
    if (soldP.has(p.id)) rule('sold_out');
    const chosen = Array.isArray(it.option_ids) ? [...new Set(it.option_ids.map(String))] : [];
    const pg = groups.filter((g) => g.product_id === p.id);
    const picked = [];
    for (const oid of chosen) {
      const o = opts.find((x) => x.id === oid && pg.some((g) => g.id === x.group_id));
      if (!o) rule('bad_option');
      if (soldO.has(o.id)) rule('sold_out');
      picked.push({ ...o, gid: o.group_id });
    }
    for (const g of pg) {
      const n = picked.filter((o) => o.gid === g.id).length;
      if (g.required && n === 0) rule('option_required');
      if (n > (g.kind === 'single' ? 1 : g.max_select)) rule('too_many_options');
    }
    const unit = p.base_price_cents + picked.reduce((a, o) => a + o.price_delta_cents, 0);
    sub += unit * qty;
    lines.push({
      product_id: p.id, brand_id: p.brand_id || null, name: J(p.name), unit, qty, note: it.note ? String(it.note).slice(0, 200) : null,   // parsed, so it is stored as JSON once
      opts: picked.map((o) => ({ option_id: o.id, group_id: o.gid, group: J(o.gname), option: J(o.name), delta: o.price_delta_cents }))
    });
  }
  return { lines, sub };
}

// Promo rules, read-only. Returns the discount in cents or throws.
async function promoDiscount(env, merchantId, customerId, code, sub) {
  const pr = await one(env,
    `select * from promo_codes where merchant_id = ? and upper(code) = upper(?) and is_active = 1
       and starts_at <= ? and (ends_at is null or ends_at > ?)`, merchantId, code, now(), now());
  if (!pr) rule('promo_invalid');
  if (sub < pr.min_order_cents) rule('promo_min:' + pr.min_order_cents);
  if (pr.max_uses !== null && pr.used_count >= pr.max_uses) rule('promo_used_up');
  if (await one(env, `select 1 x from promo_uses where promo_id = ? and customer_id = ?`, pr.id, customerId)) rule('promo_already_used');
  let disc = pr.kind === 'percent' ? Math.floor(sub * pr.value / 100) : pr.value;
  if (pr.kind === 'percent' && pr.max_discount_cents !== null) disc = Math.min(disc, pr.max_discount_cents);
  return { promo: pr, disc: Math.min(disc, sub) };
}

async function nextOrderCode(env) {
  const r = await one(env, `update counters set value = value + 1 where name = 'order_code' returning value`);
  return 'AC' + String(r.value).padStart(6, '0');
}

async function placeOrder(request, env, ctx) {
  if (!env.ORDER_TOKEN_SECRET) return fail(500, 'server_error');    // never take an order the customer could not follow
  const body = await readJson(request);
  if (!body) return fail(400, 'bad_json');
  if (!(await verifyTurnstile(env, body.turnstile, request.headers.get('CF-Connecting-IP')))) return fail(403, 'turnstile_failed');
  // a customer verified with Telegram always orders with their verified number
  const sess = env.TELEGRAM_BOT_TOKEN ? await customerFor(request, env) : null;
  const phone = sess ? sess.phone : normalisePhone(body.phone);
  if (!phone) return fail(400, 'bad_phone');
  const name = String(body.name || '').trim().slice(0, 60);
  if (!name) return fail(400, 'name_required');
  if (body.payment_method && body.payment_method !== 'cash') return fail(400, 'payment_not_supported');
  let scheduledAt = null;
  if (body.scheduled_at) {
    const t = Date.parse(body.scheduled_at);
    if (Number.isNaN(t)) return fail(400, 'bad_time');
    if (t < Date.now() + 15 * 60000) return fail(400, 'schedule_too_soon');
    scheduledAt = new Date(t).toISOString();
  }
  const reqId = body.client_request_id ? String(body.client_request_id).slice(0, 64) : null;
  const promoCode = body.promo_code ? String(body.promo_code).trim() : null;
  if (promoCode && !/^[A-Za-z0-9_-]{1,32}$/.test(promoCode)) return fail(400, 'promo_invalid');
  const mode = body.mode === 'delivery' ? 'delivery' : 'pickup';
  let address = null, dnote = null;
  if (mode === 'delivery') {
    if (scheduledAt) return fail(400, 'delivery_asap_only');
    if (!okCoord(body.lat, body.lng)) return fail(400, 'bad_location');
    address = String(body.address || '').trim().slice(0, 200);
    if (address.length < 3) return fail(400, 'address_required');
    dnote = body.delivery_note ? String(body.delivery_note).trim().slice(0, 200) : null;
  }

  try {
    const [[branch], [merchant], [riders]] = await readAll(env, [
      [`select * from branches where id = ?`, String(body.branch_id || '')],
      [`select m.* from merchants m join branches b on b.merchant_id = m.id where b.id = ?`, String(body.branch_id || '')],
      [`select count(*) n from rider_shifts s join riders r on r.id = s.rider_id where s.branch_id = ? and s.ended_at is null and r.is_active = 1`, String(body.branch_id || '')]
    ]);
    if (!branch || !branch.is_open || (mode === 'pickup' && !branch.accepts_pickup)) rule('branch_closed');
    let quote = null;
    if (mode === 'delivery') {
      if (!branch.accepts_delivery) rule('delivery_unavailable');
      if (!deliveryOpen(branch)) rule('delivery_closed');
      if (!riders || !riders.n) rule('no_riders');
      quote = deliveryQuote(branch, body.lat, body.lng);
      if (!quote.ok) rule(quote.reason);
      if (await isBlocked(env, branch.merchant_id, phone)) rule('phone_blocked');
    }
    const hours = J(branch.open_hours) || {};
    // a scheduled pickup must fall inside opening hours; an ASAP order must be placed inside them
    if (!openAt(hours, scheduledAt ? new Date(scheduledAt) : new Date())) rule('branch_closed');
    if (!merchant || merchant.status !== 'active') rule('merchant_unavailable');

    const customer = await one(env, `insert into customers (id, phone, full_name) values (?, ?, ?)
                     on conflict(phone) do update set full_name = excluded.full_name returning *`, crypto.randomUUID(), phone, name);
    const [[again], [open]] = await readAll(env, [
      [`select id from orders where client_request_id = ? and customer_id = ?`, reqId || '', customer.id],
      [`select count(*) n from orders where customer_id = ? and status in ${OPEN_STATUSES}`, customer.id]
    ]);
    if (reqId && again) return json(await orderSummary(env, again.id), 201);
    if (open.n >= MAX_OPEN_ORDERS_PER_PHONE) return fail(429, 'too_many_open_orders');

    const { lines, sub } = await priceItems(env, merchant.id, branch.id, body.items, scheduledAt ? new Date(scheduledAt) : new Date());
    let disc = 0, promo = null;
    if (promoCode) { const r = await promoDiscount(env, merchant.id, customer.id, promoCode, sub); disc = r.disc; promo = r.promo; }
    const fee = quote ? quote.fee_cents : 0;
    if (quote && sub - disc < quote.min_cents) rule('delivery_min:' + quote.min_cents);
    const dcode = quote ? String(crypto.getRandomValues(new Uint32Array(1))[0] % 10000).padStart(4, '0') : null;

    const orderId = crypto.randomUUID();
    const code = await nextOrderCode(env);
    const pickup = String(Math.floor(Math.random() * 10000)).padStart(4, '0');
    const ts = now();
    const stmts = [
      env.DB.prepare(`insert into orders (id, code, client_request_id, merchant_id, branch_id, customer_id, mode, status, scheduled_at,
          contact_name, contact_phone, pickup_code, subtotal_cents, discount_cents, delivery_fee_cents, total_cents, note, promo_code,
          commission_bps, payment_method, payment_status, delivery_address, delivery_note, delivery_lat, delivery_lng, delivery_km, delivery_code,
          created_at, updated_at)
        values (?, ?, ?, ?, ?, ?, ?, 'placed', ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'cash', 'none', ?, ?, ?, ?, ?, ?, ?, ?)`)
        .bind(orderId, code, reqId, merchant.id, branch.id, customer.id, mode, scheduledAt, customer.full_name || name, phone,
          pickup, sub, disc, fee, sub - disc + fee, body.note ? String(body.note).slice(0, 300) : null, promo ? promo.code : null,
          merchant.commission_bps, address, dnote, quote ? body.lat : null, quote ? body.lng : null, quote ? quote.km : null, dcode, ts, ts)
    ];
    for (const l of lines) {
      stmts.push(env.DB.prepare(`insert into order_items (id, order_id, product_id, brand_id, name_snapshot, unit_price_cents, qty, options_snapshot, note)
        values (?, ?, ?, ?, ?, ?, ?, ?, ?)`).bind(crypto.randomUUID(), orderId, l.product_id, l.brand_id, JSON.stringify(l.name), l.unit, l.qty, JSON.stringify(l.opts), l.note));
    }
    stmts.push(env.DB.prepare(`insert into order_events (order_id, status, actor, created_at) values (?, 'placed', 'customer', ?)`).bind(orderId, ts));
    if (promo) {
      stmts.push(env.DB.prepare(`insert into promo_uses (promo_id, customer_id, order_id, created_at) values (?, ?, ?, ?)`).bind(promo.id, customer.id, orderId, ts));
      stmts.push(env.DB.prepare(`update promo_codes set used_count = used_count + 1 where id = ?`).bind(promo.id));
    }
    await env.DB.batch(stmts);   // one transaction: order, items, event, promo use
    if (env.TELEGRAM_BOT_TOKEN) {
      const n = lines.reduce((a, l) => a + l.qty, 0);
      await bg(ctx, notify(env, 'counter', `🧋 <b>New order ${code}</b>\n${mode === 'delivery' ? `Delivery ${quote.km} km` : scheduledAt ? 'Pick up at ' + new Date(Date.parse(scheduledAt) + 7 * 3600000).toISOString().slice(11, 16) : 'Pick up now'} · ${n} drink${n > 1 ? 's' : ''} · ${usd(sub - disc + fee)}\n${htmlEsc(customer.full_name || name)}${sess ? ' ✔︎' : ''}`));
    }
    return json(await orderSummary(env, orderId), 201);
  } catch (err) {
    if (err instanceof RuleError) return dbError(err);
    if (/UNIQUE/i.test(String(err && err.message)) && reqId) {   // same request sent twice at once
      const again = await one(env, `select id from orders where client_request_id = ?`, reqId);
      if (again) return json(await orderSummary(env, again.id), 201);
    }
    return dbError(err);
  }
}

async function orderSummary(env, id) {
  const o = await one(env, `select code, status, mode, pickup_code, subtotal_cents, discount_cents, delivery_fee_cents, total_cents, scheduled_at, delivery_code from orders where id = ?`, id);
  return { code: o.code, status: o.status, mode: o.mode, pickup_code: o.pickup_code, subtotal_cents: o.subtotal_cents,
    discount_cents: o.discount_cents, delivery_fee_cents: o.delivery_fee_cents, total_cents: o.total_cents, scheduled_at: o.scheduled_at,
    delivery_code: o.delivery_code, access_token: await orderToken(env, id) };
}

// ---------- customer-facing reads (order code + the order's secret token; never by phone number) ----------
async function trackOrder(env, code, url) {
  const o = await orderByToken(env, code, url.searchParams.get('t'));
  if (!o) return fail(404, 'not_found');
  const [items, events, ratingRows, tickets] = await readAll(env, [
    [`select name_snapshot, unit_price_cents, qty from order_items where order_id = ?`, o.id],
    [`select status, created_at from order_events where order_id = ? order by created_at`, o.id],
    [`select stars, rider_stars, comment from ratings where order_id = ?`, o.id],
    [`select kind, message, status, reply, refund_cents, created_at from tickets where order_id = ? order by created_at`, o.id]
  ]);
  let delivery = null;
  if (o.mode === 'delivery') {
    const [[b], [rider], [l]] = await readAll(env, [
      [`select lat, lng, phone from branches where id = ?`, o.branch_id],
      [`select name from riders where id = ?`, o.rider_id || ''],
      [`select lat, lng, accuracy_m, at from rider_locations where rider_id = ?`, o.rider_id || '']
    ]);
    // only a position taken after this order left the shop; never one from an earlier trip
    const location = o.status === 'out_for_delivery' && l && o.picked_up_at && l.at >= o.picked_up_at
      ? { ...l, age_s: Math.round((Date.now() - Date.parse(l.at)) / 1000) } : null;
    delivery = { address: o.delivery_address, note: o.delivery_note, km: o.delivery_km, fee_cents: o.delivery_fee_cents,
      code: ['completed', 'cancelled'].includes(o.status) ? null : o.delivery_code,
      // the rider's own phone number is not shown to customers; they call the shop
      rider: rider && ['ready', 'out_for_delivery', 'delivery_failed', 'completed'].includes(o.status) ? { name: rider.name } : null,
      picked_up_at: o.picked_up_at, delivered_at: o.delivered_at, fail_reason: o.fail_reason,
      store: b ? { lat: b.lat, lng: b.lng } : null, dest: { lat: o.delivery_lat, lng: o.delivery_lng }, location, shop_phone: b ? b.phone : null };
  }
  return json({ code: o.code, status: o.status, mode: o.mode, total_cents: o.total_cents, discount_cents: o.discount_cents,
    subtotal_cents: o.subtotal_cents, pickup_code: o.pickup_code, scheduled_at: o.scheduled_at, cancel_reason: o.cancel_reason,
    order_items: items.map((i) => ({ ...i, name_snapshot: J(i.name_snapshot) })), order_events: events, delivery,
    rating: ratingRows[0] || null, tickets, server_time: now() });
}
async function reorderItems(env, code, url) {
  const o = await orderByToken(env, code, url.searchParams.get('t'));
  if (!o) return fail(404, 'not_found');
  const items = await many(env, `select product_id, qty, note, options_snapshot from order_items where order_id = ?`, o.id);
  return json({ items: items.filter((i) => i.product_id).map((i) => ({
    product_id: i.product_id, qty: i.qty, note: i.note || null,
    option_ids: (J(i.options_snapshot) || []).map((x) => x.option_id).filter(Boolean)
  })) });
}
// The phone keeps the codes and tokens of orders placed on it; it sends them back to see their status.
async function myOrders(request, env) {
  const b = await readJson(request);
  const list = b && Array.isArray(b.orders) ? b.orders.slice(0, 30) : null;
  if (!list) return fail(400, 'bad_input');
  const found = [];
  for (const x of list) { const o = await orderByToken(env, x && x.code, x && x.t); if (o) found.push(o); }
  if (!found.length) return json([]);
  const items = await many(env, `select order_id, name_snapshot, qty from order_items where order_id in (${found.map(() => '?').join(',')})`, ...found.map((o) => o.id));
  return json(found.sort((a, c) => (a.created_at < c.created_at ? 1 : -1)).map((o) => ({ code: o.code, status: o.status, mode: o.mode, total_cents: o.total_cents,
    created_at: o.created_at, order_items: items.filter((i) => i.order_id === o.id).map((i) => ({ name_snapshot: J(i.name_snapshot), qty: i.qty })) })));
}
async function checkPromo(env, url) {
  const code = (url.searchParams.get('code') || '').trim();
  if (!/^[A-Za-z0-9_-]{1,32}$/.test(code)) return fail(400, 'promo_invalid');
  const m = await merchantBySlug(env, env.MERCHANT_SLUG);
  if (!m) return fail(404, 'shop_not_found');
  const p = await one(env, `select kind, value, min_order_cents, max_discount_cents, max_uses, used_count from promo_codes
    where merchant_id = ? and upper(code) = upper(?) and is_active = 1 and starts_at <= ? and (ends_at is null or ends_at > ?)`,
    m.id, code, now(), now());
  if (!p || (p.max_uses !== null && p.used_count >= p.max_uses)) return json({ valid: false });
  return json({ valid: true, kind: p.kind, value: p.value, min_order_cents: p.min_order_cents, max_discount_cents: p.max_discount_cents });
}
async function myPoints(env, url) {
  // proven by one of the customer's own orders; points are the ledger sum (one row per completed order)
  const o = await orderByToken(env, url.searchParams.get('code'), url.searchParams.get('t'));
  if (!o) return fail(404, 'not_found');
  const r = await one(env, `select coalesce(sum(points), 0) points from loyalty_ledger where customer_id = ?`, o.customer_id);
  return json({ points: r.points });
}

// ---------- delivery: distance, fee, opening ----------
const KM_FACTOR = 1.3;              // straight line to road distance, rough for Phnom Penh
const LOST_SIGNAL_S = 120;          // no rider position for this long while on the way = flag on the counter board
const FAIL_REASONS = ['not_answering', 'wrong_address', 'customer_cancelled', 'damaged', 'other'];
export function haversineKm(aLat, aLng, bLat, bLng) {
  const r = (d) => d * Math.PI / 180, R = 6371;
  const x = Math.sin(r(bLat - aLat) / 2) ** 2 + Math.cos(r(aLat)) * Math.cos(r(bLat)) * Math.sin(r(bLng - aLng) / 2) ** 2;
  return 2 * R * Math.asin(Math.sqrt(x));
}
export function deliverySettings(branch) {
  const d = J(branch && branch.delivery_settings) || {};
  const tiers = (Array.isArray(d.tiers) ? d.tiers : [[2, 50], [4, 100]])
    .filter((t) => Array.isArray(t) && t.length === 2).map(([k, c]) => [Number(k), Number(c)]).sort((a, b) => a[0] - b[0]);
  return { radius_km: Number(d.radius_km) || 4, tiers, min_cents: Number.isInteger(d.min_cents) ? d.min_cents : 500,
    cutoff_min: Number.isInteger(d.cutoff_min) ? d.cutoff_min : 30,
    rider_pay_cents: Number.isInteger(d.rider_pay_cents) ? d.rider_pay_cents : 0, rider_pay_per_km_cents: Number.isInteger(d.rider_pay_per_km_cents) ? d.rider_pay_per_km_cents : 0 };
}
const okCoord = (lat, lng) => typeof lat === 'number' && typeof lng === 'number' && Number.isFinite(lat) && Number.isFinite(lng)
  && lat >= -90 && lat <= 90 && lng >= -180 && lng <= 180;
export function deliveryQuote(branch, lat, lng) {
  if (!okCoord(lat, lng)) return { ok: false, reason: 'bad_location' };
  if (branch.lat == null || branch.lng == null) return { ok: false, reason: 'delivery_unavailable' };
  const s = deliverySettings(branch);
  const km = Math.round(haversineKm(branch.lat, branch.lng, lat, lng) * KM_FACTOR * 10) / 10;
  const tier = s.tiers.find(([max]) => km <= max);
  if (km > s.radius_km || !tier) return { ok: false, reason: 'outside_area', km, radius_km: s.radius_km };
  return { ok: true, km, fee_cents: tier[1], min_cents: s.min_cents };
}
// still taking delivery orders: open now and still open after the cut-off
function deliveryOpen(branch, when = new Date()) {
  const hours = J(branch.open_hours) || {};
  const s = deliverySettings(branch);
  return openAt(hours, when) && openAt(hours, new Date(when.getTime() + s.cutoff_min * 60000));
}
async function ridersOnShift(env, branchId) {
  const r = await one(env, `select count(*) n from rider_shifts s join riders r on r.id = s.rider_id
    where s.branch_id = ? and s.ended_at is null and r.is_active = 1`, branchId);
  return r.n;
}
function deliveryInfoFrom(b, riders) {
  const s = deliverySettings(b);
  return { enabled: !!b.accepts_delivery, available: !!b.accepts_delivery && !!b.is_open && riders > 0 && deliveryOpen(b) && b.lat != null,
    riders_on_shift: riders > 0, lat: b.lat, lng: b.lng, radius_km: s.radius_km, tiers: s.tiers, min_cents: s.min_cents, cutoff_min: s.cutoff_min };
}
async function quoteRoute(env, url) {
  const b = await one(env, `select * from branches where id = ?`, String(url.searchParams.get('branch_id') || ''));
  if (!b) return fail(404, 'not_found');
  const q = deliveryQuote(b, Number(url.searchParams.get('lat')), Number(url.searchParams.get('lng')));
  return json(q);
}

// Pin -> street name, via OpenStreetMap Nominatim (free, max ~1 request/s, results cached a week per ~10 m square).
// In Phnom Penh it usually knows the street and area, rarely the house number.
export function addressLabel(j) {
  const a = (j && j.address) || {};
  const road = a.road || a.pedestrian || a.footway || a.residential || a.path || null;
  const line1 = road ? (a.house_number ? a.house_number + ' ' + road : road) : null;
  const place = j && j.name && j.name !== road ? j.name : null;
  const area = a.quarter || a.suburb || a.neighbourhood || a.village || null;
  const district = a.city_district || a.district || a.county || null;
  const label = [place, line1, area, district].filter(Boolean).filter((v, i, x) => x.indexOf(v) === i).join(', ');
  return label || (j && j.display_name ? String(j.display_name).split(',').slice(0, 3).join(',').trim() : null);
}
async function reverseGeo(url) {
  const lat = Number(url.searchParams.get('lat')), lng = Number(url.searchParams.get('lng'));
  if (!okCoord(lat, lng)) return fail(400, 'bad_location');
  const la = lat.toFixed(4), ln = lng.toFixed(4);
  const cache = typeof caches !== 'undefined' ? caches.default : null;
  const key = new Request(`https://geo-cache.invalid/rev/${la}/${ln}`);
  if (cache) { const hit = await cache.match(key); if (hit) return hit; }
  let label = null;
  try {
    const r = await fetch(`https://nominatim.openstreetmap.org/reverse?format=jsonv2&lat=${la}&lon=${ln}&zoom=18&addressdetails=1&accept-language=en`,
      { headers: { 'User-Agent': 'AnchaOrdering/1.0 (+https://camnow.leanhdnvn84.workers.dev)', Accept: 'application/json' } });
    if (r.ok) label = addressLabel(await r.json());
  } catch (e) { /* no label; the customer types the address */ }
  const res = new Response(JSON.stringify({ label }), { headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'public, max-age=604800' } });
  if (cache && label) await cache.put(key, res.clone());
  return res;
}

// ---------- riders: phone + PIN sign-in, session cookie ----------
const RIDER_COOKIE = 'ancha_rider', SESSION_DAYS = 30, PIN_ITER = 100000, MAX_PIN_TRIES = 10, LOCK_MIN = 15;
const hex = (buf) => [...new Uint8Array(buf)].map((b) => b.toString(16).padStart(2, '0')).join('');
const randHex = (n) => hex(crypto.getRandomValues(new Uint8Array(n)));
const sha256Hex = async (s) => hex(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(s)));
export async function pinHash(pin, saltHex) {
  const key = await crypto.subtle.importKey('raw', new TextEncoder().encode(String(pin)), 'PBKDF2', false, ['deriveBits']);
  const salt = Uint8Array.from(saltHex.match(/../g).map((h) => parseInt(h, 16)));
  return hex(await crypto.subtle.deriveBits({ name: 'PBKDF2', hash: 'SHA-256', salt, iterations: PIN_ITER }, key, 256));
}
export function newPin() { const v = crypto.getRandomValues(new Uint32Array(1))[0] % 1000000; return String(v).padStart(6, '0'); }
function cookieValue(request, name) {
  const c = request.headers.get('Cookie') || '';
  for (const part of c.split(';')) { const [k, ...v] = part.trim().split('='); if (k === name) return v.join('='); }
  return null;
}
async function riderFor(request, env) {
  const token = cookieValue(request, RIDER_COOKIE);
  if (!token || !/^[0-9a-f]{64}$/.test(token)) return null;
  return one(env, `select r.* from rider_sessions s join riders r on r.id = s.rider_id
    where s.token_hash = ? and s.expires_at > ? and r.is_active = 1`, await sha256Hex(token), now());
}
const sessionCookie = (token, maxAge) => `${RIDER_COOKIE}=${token}; Path=/api/rider; HttpOnly; Secure; SameSite=Strict; Max-Age=${maxAge}`;

async function riderLogin(request, env) {
  // guessing is slowed per IP first, so a stranger cannot easily lock a rider out; a locked rider's signed-in phone keeps working
  if (await limited(env.RL_LOGIN, 'login:' + clientIp(request))) return slowDown();
  const b = await readJson(request); if (!b) return fail(400, 'bad_json');
  const phone = normalisePhone(b.phone), pin = String(b.pin || '');
  const r = phone && await one(env, `select * from riders where phone = ?`, phone);
  if (!r || !r.is_active) { await pinHash(pin || '000000', '00'.repeat(16)); return fail(401, 'bad_login'); }   // same work either way
  if (r.locked_until && r.locked_until > now()) return json({ error: 'locked', until: r.locked_until }, 429);
  if (!/^\d{6}$/.test(pin) || (await pinHash(pin, r.pin_salt)) !== r.pin_hash) {
    const tries = r.failed_attempts + 1;
    if (tries >= MAX_PIN_TRIES) await exec(env, `update riders set failed_attempts = 0, locked_until = ? where id = ?`, new Date(Date.now() + LOCK_MIN * 60000).toISOString(), r.id);
    else await exec(env, `update riders set failed_attempts = ? where id = ?`, tries, r.id);
    return json({ error: 'bad_login', tries_left: Math.max(0, MAX_PIN_TRIES - tries) }, 401);
  }
  const token = randHex(32);
  await env.DB.batch([
    env.DB.prepare(`update riders set failed_attempts = 0, locked_until = null where id = ?`).bind(r.id),
    env.DB.prepare(`delete from rider_sessions where rider_id = ? and expires_at <= ?`).bind(r.id, now()),
    env.DB.prepare(`insert into rider_sessions (token_hash, rider_id, expires_at) values (?, ?, ?)`)
      .bind(await sha256Hex(token), r.id, new Date(Date.now() + SESSION_DAYS * 86400000).toISOString())
  ]);
  return new Response(JSON.stringify({ id: r.id, name: r.name }), { status: 200,
    headers: { ...JSON_HEADERS, 'set-cookie': sessionCookie(token, SESSION_DAYS * 86400) } });
}

async function openShift(env, riderId) { return one(env, `select * from rider_shifts where rider_id = ? and ended_at is null`, riderId); }
const itemsBrief = async (env, orderId) => (await many(env, `select name_snapshot, options_snapshot, qty, note from order_items where order_id = ?`, orderId))
  .map((i) => ({ name: J(i.name_snapshot), qty: i.qty, note: i.note, options: (J(i.options_snapshot) || []).map((o) => o.option) }));
const RIDER_ORDER_COLS = `id, code, status, rider_seen_at, contact_name, contact_phone, total_cents, payment_method, delivery_address, delivery_note,
  delivery_lat, delivery_lng, delivery_km, delivery_fee_cents, assigned_at, picked_up_at, delivered_at, fail_reason, cash_collected_cents, delivery_code_attempts`;

// one transition for rider and counter: guarded on the current status, event and ledger only if the row changed
async function moveOrder(env, o, next, actor, note, extraSql = '', extraArgs = [], ctx = null) {
  const ts = now();
  const commission = next === 'completed' ? Math.floor(o.subtotal_cents * o.commission_bps / 10000) : o.commission_cents;
  const stmts = [
    env.DB.prepare(`update orders set status = ?, commission_cents = ?, updated_at = ?${extraSql} where id = ? and status = ?`)
      .bind(next, commission, ts, ...extraArgs, o.id, o.status),
    env.DB.prepare(`insert into order_events (order_id, status, actor, note, created_at) select ?, ?, ?, ?, ? where changes() = 1`)
      .bind(o.id, next, actor, note, ts)
  ];
  if (next === 'completed') {
    stmts.push(env.DB.prepare(`insert or ignore into loyalty_ledger (customer_id, order_id, points, created_at) select ?, ?, ?, ? where changes() = 1`)
      .bind(o.customer_id, o.id, Math.floor(o.total_cents / 100), ts));
  }
  const res = await env.DB.batch(stmts);
  if (res[0].meta && res[0].meta.changes === 0) rule('bad_transition:concurrent');
  if (env.TELEGRAM_BOT_TOKEN && actor !== 'customer') await bg(ctx, tellCustomer(env, o, next));
  return ts;
}

async function riderRoute(request, env, url, parts, ctx) {
  const m = request.method, what = parts[1];
  if (m === 'POST' && what === 'login') return riderLogin(request, env);
  const r = await riderFor(request, env);
  if (!r) return fail(401, 'not_signed_in');
  const actor = 'rider:' + r.name;
  try {
    if (m === 'POST' && what === 'logout') {
      const token = cookieValue(request, RIDER_COOKIE);
      if (token) await exec(env, `delete from rider_sessions where token_hash = ?`, await sha256Hex(token));
      return new Response('{"ok":true}', { headers: { ...JSON_HEADERS, 'set-cookie': sessionCookie('', 0) } });
    }
    if (m === 'GET' && what === 'me') {
      const shift = await openShift(env, r.id);
      const branch = await one(env, `select id, name, phone, lat, lng from branches where id = coalesce(?, (select id from branches where merchant_id = ? order by name limit 1))`, r.branch_id, r.merchant_id);
      const active = await many(env, `select ${RIDER_ORDER_COLS} from orders where rider_id = ? and status in ('accepted','preparing','ready','out_for_delivery') order by assigned_at`, r.id);
      for (const o of active) o.items = await itemsBrief(env, o.id);
      const since = dayStartUtc(Date.now()).toISOString();
      const done = await many(env, `select id, code, status, total_cents, cash_collected_cents, delivered_at, fail_reason, updated_at from orders
        where rider_id = ? and status in ('completed','delivery_failed','cancelled') and updated_at >= ? order by updated_at desc limit 30`, r.id, since);
      const held = shift ? (await one(env, `select coalesce(sum(cash_collected_cents), 0) c, count(*) n from orders where shift_id = ? and status = 'completed'`, shift.id)) : { c: 0, n: 0 };
      const pending = await one(env, `select id, started_at, ended_at, cash_expected_cents from rider_shifts where rider_id = ? and ended_at is not null and confirmed_at is null order by ended_at desc limit 1`, r.id);
      const pay = await one(env, `select coalesce(sum(case when delivered_at >= ? then rider_pay_cents else 0 end), 0) today,
          coalesce(sum(case when shift_id = ? then rider_pay_cents else 0 end), 0) shift from orders where rider_id = ? and status = 'completed'`, since, shift ? shift.id : '', r.id);
      return json({ rider: { id: r.id, name: r.name, phone: r.phone }, branch, shift, cash_held_cents: held.c, delivered_in_shift: held.n,
        earnings_today_cents: pay.today, earnings_shift_cents: pay.shift,
        pending_handover: pending || null, orders: active, done_today: done, server_time: now() });
    }
    if (m === 'POST' && what === 'shift' && parts[2] === 'start') {
      const cur = await openShift(env, r.id);
      if (cur) return json(cur);
      const branchId = r.branch_id || (await one(env, `select id from branches where merchant_id = ? order by name limit 1`, r.merchant_id)).id;
      const sid = crypto.randomUUID();
      await exec(env, `insert into rider_shifts (id, rider_id, branch_id, started_at) values (?, ?, ?, ?)`, sid, r.id, branchId, now());
      return json(await one(env, `select * from rider_shifts where id = ?`, sid), 201);
    }
    if (m === 'POST' && what === 'shift' && parts[2] === 'end') {
      const cur = await openShift(env, r.id);
      if (!cur) rule('no_shift');
      const busy = await one(env, `select count(*) n from orders where rider_id = ? and status = 'out_for_delivery'`, r.id);
      if (busy.n) rule('active_orders');
      const exp = await one(env, `select coalesce(sum(cash_collected_cents), 0) c from orders where shift_id = ? and status = 'completed'`, cur.id);
      await env.DB.batch([
        env.DB.prepare(`update rider_shifts set ended_at = ?, cash_expected_cents = ? where id = ? and ended_at is null`).bind(now(), exp.c, cur.id),
        // orders given to this rider but not picked up go back to the counter
        env.DB.prepare(`update orders set rider_id = null, assigned_at = null where rider_id = ? and status in ('accepted','preparing','ready')`).bind(r.id)
      ]);
      return json(await one(env, `select * from rider_shifts where id = ?`, cur.id));
    }
    if (m === 'POST' && what === 'location') {
      const b = await readJson(request); if (!b) return fail(400, 'bad_json');
      if (!okCoord(b.lat, b.lng)) return fail(400, 'bad_location');
      const active = await one(env, `select min(picked_up_at) t from orders where rider_id = ? and status = 'out_for_delivery'`, r.id);
      if (!active.t) return json({ tracking: false });      // share position only while carrying an order
      const prev = await one(env, `select at from rider_locations where rider_id = ?`, r.id);
      const nowMs = Date.now(), ts = new Date(nowMs).toISOString();
      if (prev && nowMs - Date.parse(prev.at) < 4000) return json({ tracking: true, throttled: true });
      const stmts = [];
      const since = prev && prev.at > active.t ? Date.parse(prev.at) : Date.parse(active.t);
      const gap = Math.round((nowMs - since) / 1000);
      if (gap > 60) stmts.push(env.DB.prepare(`update orders set signal_gaps = signal_gaps + 1, signal_lost_seconds = signal_lost_seconds + ?
        where rider_id = ? and status = 'out_for_delivery'`).bind(gap, r.id));
      const acc = typeof b.accuracy === 'number' && Number.isFinite(b.accuracy) ? Math.round(b.accuracy) : null;
      stmts.push(env.DB.prepare(`insert into rider_locations (rider_id, lat, lng, accuracy_m, at) values (?, ?, ?, ?, ?)
        on conflict(rider_id) do update set lat = excluded.lat, lng = excluded.lng, accuracy_m = excluded.accuracy_m, at = excluded.at`).bind(r.id, b.lat, b.lng, acc, ts));
      stmts.push(env.DB.prepare(`delete from rider_locations where at < ?`).bind(new Date(nowMs - 7 * 86400000).toISOString()));
      await env.DB.batch(stmts);
      return json({ tracking: true });
    }
    if (m === 'POST' && what === 'orders' && parts.length === 4) {
      const o = await one(env, `select * from orders where id = ?`, parts[2]);
      if (!o || o.rider_id !== r.id || o.mode !== 'delivery') return fail(404, 'not_found');
      const b = (await readJson(request)) || {};
      const act = parts[3];
      if (act === 'seen') {
        if (o.rider_seen_at) return json({ id: o.id, seen: true });
        const ts = now();
        await env.DB.batch([
          env.DB.prepare(`update orders set rider_seen_at = ? where id = ? and rider_id = ? and rider_seen_at is null`).bind(ts, o.id, r.id),
          env.DB.prepare(`insert into order_events (order_id, status, actor, created_at) select ?, 'seen', ?, ? where changes() = 1`).bind(o.id, actor, ts)
        ]);
        return json({ id: o.id, seen: true });
      }
      if (act === 'pickup') {
        if (o.status !== 'ready') rule('not_ready');
        const shift = await openShift(env, r.id);
        if (!shift) rule('no_shift');
        const ts = now();
        await moveOrder(env, o, 'out_for_delivery', actor, null, ', picked_up_at = ?, shift_id = ?', [ts, shift.id], ctx);
        if (okCoord(b.lat, b.lng)) await exec(env, `insert into rider_locations (rider_id, lat, lng, at) values (?, ?, ?, ?)
          on conflict(rider_id) do update set lat = excluded.lat, lng = excluded.lng, at = excluded.at`, r.id, b.lat, b.lng, ts);
        return json({ id: o.id, status: 'out_for_delivery' });
      }
      if (act === 'deliver') {
        if (o.status !== 'out_for_delivery') rule('not_on_the_way');
        if (o.delivery_code_attempts >= 5) rule('code_locked');
        if (String(b.code || '') !== o.delivery_code) {
          await exec(env, `update orders set delivery_code_attempts = delivery_code_attempts + 1 where id = ?`, o.id);
          return json({ error: 'bad_code', tries_left: Math.max(0, 4 - o.delivery_code_attempts) }, 400);
        }
        const cash = o.payment_method === 'cash' ? o.total_cents : 0;
        const where = okCoord(b.lat, b.lng) ? `at ${b.lat.toFixed(5)},${b.lng.toFixed(5)}` : null;
        const br = await one(env, `select * from branches where id = ?`, o.branch_id);
        await moveOrder(env, o, 'completed', actor, where, ', delivered_at = ?, cash_collected_cents = ?, rider_pay_cents = ?', [now(), cash, riderPay(br, o)], ctx);
        return json({ id: o.id, status: 'completed', cash_collected_cents: cash });
      }
      if (act === 'fail') {
        if (o.status !== 'out_for_delivery') rule('not_on_the_way');
        const reason = FAIL_REASONS.includes(b.reason) ? b.reason : null;
        if (!reason) return fail(400, 'bad_input');
        const note = b.note ? String(b.note).slice(0, 200) : null;
        await moveOrder(env, o, 'delivery_failed', actor, reason + (note ? ': ' + note : ''), ', fail_reason = ?', [reason], ctx);
        if (reason === 'not_answering') await autoBlock(env, o);
        if (env.TELEGRAM_BOT_TOKEN) await bg(ctx, notify(env, 'counter', `⚠️ <b>${o.code} not delivered</b>: ${htmlEsc(reason.replace(/_/g, ' '))} · ${htmlEsc(r.name)}\nCall the customer: ${htmlEsc(o.contact_phone)}`));
        return json({ id: o.id, status: 'delivery_failed' });
      }
    }
    return fail(404, 'no_route');
  } catch (err) { return dbError(err); }
}

// ---------- counter: riders, assigning, override, cash hand-over ----------
async function storeRiders(env, merchantId, branchId) {
  const rows = await many(env, `select r.id, r.name, r.phone, r.branch_id, s.id shift_id, s.started_at, l.lat, l.lng, l.at seen_at,
      (select count(*) from orders o where o.rider_id = r.id and o.status in ('accepted','preparing','ready','out_for_delivery')) active,
      (select coalesce(sum(o.cash_collected_cents), 0) from orders o where s.id is not null and o.shift_id = s.id and o.status = 'completed') cash_held_cents
    from riders r left join rider_shifts s on s.rider_id = r.id and s.ended_at is null left join rider_locations l on l.rider_id = r.id
    where r.merchant_id = ? and r.is_active = 1 and (r.branch_id is null or r.branch_id = ?) order by s.id is null, r.name`, merchantId, branchId);
  return rows.map((x) => ({ ...x, on_shift: !!x.shift_id }));
}
async function shiftRows(env, where, ...args) {
  return many(env, `select s.*, r.name rider_name, r.phone rider_phone,
      (select count(*) from orders o where o.shift_id = s.id and o.status = 'completed') delivered,
      (select count(*) from orders o where o.shift_id = s.id and o.status in ('delivery_failed','cancelled')) failed
    from rider_shifts s join riders r on r.id = s.rider_id where ${where} order by s.started_at desc limit 200`, ...args);
}

// ---------- staff (Cloudflare Access + staff row) ----------
async function storeRoute(request, env, url, parts, ctx) {
  const auth = await staffAuth(request, env);
  const staff = auth.staff;
  if (!staff) return auth.email ? fail(403, 'not_staff') : fail(401, 'staff_login_required');
  const email = staff.email;

  if (request.method === 'GET' && parts.length === 2 && parts[1] === 'me') {
    const all = await many(env, `select id, name, address from branches where merchant_id = ? order by name`, staff.merchant_id);
    const branches = staff.branch_id ? all.filter((b) => b.id === staff.branch_id) : all;
    return json({ email: staff.email, role: staff.role, name: staff.display_name, branches });
  }

  if (request.method === 'GET' && parts.length === 2 && parts[1] === 'orders') {
    const branch = staff.branch_id || url.searchParams.get('branch_id');
    if (!branch) return json([]);
    const b = await one(env, `select merchant_id from branches where id = ?`, branch);
    if (!b || b.merchant_id !== staff.merchant_id) return fail(403, 'forbidden');
    const orders = await many(env,
      `select o.id, o.code, o.status, o.mode, o.payment_method, o.pickup_code, o.total_cents, o.delivery_fee_cents, o.note, o.created_at, o.scheduled_at,
         o.branch_id, o.contact_name, o.contact_phone, o.delivery_address, o.delivery_note, o.delivery_km, o.rider_id, o.assigned_at, o.picked_up_at,
         o.fail_reason, o.delivery_code_attempts, o.rider_seen_at, r.name rider_name, r.phone rider_phone, l.at loc_at
       from orders o left join riders r on r.id = o.rider_id left join rider_locations l on l.rider_id = o.rider_id
       where o.branch_id = ? and o.status in ('placed','accepted','preparing','ready','out_for_delivery','delivery_failed') order by o.created_at`, branch);
    const nowMs = Date.now();
    const allItems = orders.length ? await many(env, `select i.order_id, i.name_snapshot, i.options_snapshot, i.qty, i.note, (select b.name from brands b where b.id = i.brand_id) brand from order_items i where i.order_id in (${orders.map(() => '?').join(',')})`, ...orders.map((o) => o.id)) : [];
    for (const o of orders) {
      o.order_items = allItems.filter((i) => i.order_id === o.id)
        .map((i) => ({ name_snapshot: J(i.name_snapshot), options_snapshot: J(i.options_snapshot) || [], qty: i.qty, note: i.note, brand: J(i.brand) }));
      if (o.status === 'out_for_delivery') {
        const last = Math.max(o.loc_at ? Date.parse(o.loc_at) : 0, Date.parse(o.picked_up_at));
        const s = Math.round((nowMs - last) / 1000);
        o.signal_lost_s = s > LOST_SIGNAL_S ? s : 0;
      }
      delete o.loc_at;
    }
    return json(orders);
  }

  if (request.method === 'GET' && parts.length === 2 && parts[1] === 'stats') {
    const branch = staff.branch_id || url.searchParams.get('branch_id');
    const b = branch && await one(env, `select id, merchant_id, is_open from branches where id = ?`, branch);
    if (!b || b.merchant_id !== staff.merchant_id) return fail(403, 'forbidden');
    const since = dayStartUtc(Date.now()).toISOString();
    const counts = await one(env, `select
        sum(case when status = 'placed' then 1 else 0 end) waiting,
        sum(case when status in ('placed','accepted','preparing','ready','out_for_delivery','delivery_failed') then 1 else 0 end) open,
        sum(case when status = 'out_for_delivery' then 1 else 0 end) on_the_way,
        sum(case when created_at >= ? and status <> 'cancelled' then 1 else 0 end) today
      from orders where branch_id = ?`, since, branch);
    const avg = await one(env, `select avg((julianday(r.created_at) - julianday(o.created_at)) * 1440) m
      from orders o join order_events r on r.order_id = o.id and r.status = 'ready'
      where o.branch_id = ? and o.created_at >= ?`, branch, since);
    const rs = await storeRiders(env, staff.merchant_id, branch);
    const onShift = rs.filter((x) => x.on_shift);
    return json({ waiting: counts.waiting || 0, open: counts.open || 0, today: counts.today || 0, on_the_way: counts.on_the_way || 0,
      avg_ready_minutes: avg.m === null ? null : Math.round(avg.m * 10) / 10, accepting: !!b.is_open,
      riders_on_shift: onShift.length, riders_total: rs.length, cash_with_riders_cents: onShift.reduce((a, x) => a + x.cash_held_cents, 0) });
  }

  if (request.method === 'POST' && parts.length === 2 && parts[1] === 'pause') {
    const body = await readJson(request);
    if (!body || typeof body.accepting !== 'boolean') return fail(400, 'bad_input');
    const branch = staff.branch_id || body.branch_id;
    const b = branch && await one(env, `select merchant_id from branches where id = ?`, String(branch));
    if (!b || b.merchant_id !== staff.merchant_id) return fail(403, 'forbidden');
    await exec(env, `update branches set is_open = ? where id = ?`, body.accepting ? 1 : 0, String(branch));
    return json({ accepting: body.accepting });
  }

  if (request.method === 'POST' && parts.length === 2 && parts[1] === 'sold-out') {
    const body = await readJson(request);
    if (!body || typeof body.sold_out !== 'boolean') return fail(400, 'bad_input');
    const hasP = !!body.product_id, hasO = !!body.option_id;
    if (hasP === hasO) return fail(400, 'bad_input');
    const branchId = staff.branch_id || body.branch_id;
    if (!branchId) return fail(400, 'branch_required');
    const b = await one(env, `select merchant_id from branches where id = ?`, String(branchId));
    if (!b || b.merchant_id !== staff.merchant_id) return fail(403, 'forbidden');
    const col = hasP ? 'product_id' : 'option_id';
    const val = String(hasP ? body.product_id : body.option_id);
    const existing = await one(env, `select id from branch_sold_out where branch_id = ? and ${col} = ?`, branchId, val);
    if (body.sold_out && !existing) await exec(env, `insert into branch_sold_out (branch_id, ${col}) values (?, ?)`, branchId, val);
    if (!body.sold_out && existing) await exec(env, `delete from branch_sold_out where branch_id = ? and ${col} = ?`, branchId, val);
    return json({ branch_id: branchId, [col]: val, sold_out: body.sold_out });
  }

  if (request.method === 'POST' && parts.length === 4 && parts[1] === 'orders' && parts[3] === 'status') {
    const body = await readJson(request);
    if (!body || !body.status) return fail(400, 'bad_status');
    const o = await one(env, `select * from orders where id = ?`, parts[2]);
    if (!o || o.merchant_id !== staff.merchant_id) return fail(404, 'not_found');
    if (staff.branch_id && staff.branch_id !== o.branch_id) return fail(403, 'forbidden');
    try {
      const next = String(body.status);
      const allowed = next === 'cancelled' ? ['placed', 'accepted', 'delivery_failed'].includes(o.status) : (CAN_MOVE[o.status] || []).includes(next);
      if (!allowed) rule(`bad_transition:${o.status}->${next}`);
      if (o.mode === 'delivery' && next === 'completed') rule('delivery_needs_rider');   // the rider closes it with the customer's code
      if (o.status === 'delivery_failed' && next === 'ready') {
        await moveOrder(env, o, 'ready', email, body.note ? String(body.note).slice(0, 200) : 'sent again',
          ', rider_id = null, assigned_at = null, picked_up_at = null, shift_id = null, delivery_code_attempts = 0, fail_reason = null', []);
        return json(await one(env, `select id, code, status from orders where id = ?`, o.id));
      }
      const ts = now();
      const note = body.note ? String(body.note).slice(0, 200) : null;
      const commission = next === 'completed' ? Math.floor(o.subtotal_cents * o.commission_bps / 10000) : o.commission_cents;
      const stmts = [
        // the WHERE on status makes the change atomic: only one caller can move the order from its current state
        env.DB.prepare(`update orders set status = ?, cancel_reason = ?, commission_cents = ?, updated_at = ?
                        where id = ? and status = ?`).bind(next, next === 'cancelled' ? note : o.cancel_reason, commission, ts, o.id, o.status),
        // event and points only when the update above changed the row (changes() = 1)
        env.DB.prepare(`insert into order_events (order_id, status, actor, note, created_at) select ?, ?, ?, ?, ? where changes() = 1`).bind(o.id, next, email, note, ts)
      ];
      if (next === 'completed') {
        const pts = Math.floor(o.total_cents / 100);      // 1 point per $1 paid, this shop only
        stmts.push(env.DB.prepare(`insert or ignore into loyalty_ledger (customer_id, order_id, points, created_at) select ?, ?, ?, ? where changes() = 1`)
          .bind(o.customer_id, o.id, pts, ts));
      }
      const res = await env.DB.batch(stmts);
      if (res[0].meta && res[0].meta.changes === 0) rule('bad_transition:concurrent');
      if (next === 'cancelled') { await exec(env, `update orders set cancelled_by = 'shop' where id = ?`, o.id); await releasePromo(env, o); }
      if (env.TELEGRAM_BOT_TOKEN) await bg(ctx, tellCustomer(env, o, next));
      return json(await one(env, `select id, code, status from orders where id = ?`, o.id));
    } catch (err) { return dbError(err); }
  }

  const branchOk = async (id) => { const b = id && await one(env, `select merchant_id from branches where id = ?`, String(id)); return b && b.merchant_id === staff.merchant_id; };
  try {
    if (parts[1] === 'day-close') {
      const branch = staff.branch_id || url.searchParams.get('branch_id');
      if (!(await branchOk(branch))) return fail(403, 'forbidden');
      if (request.method === 'GET') return json(await daySummary(env, branch));
      if (request.method === 'POST') {
        const b = await readJson(request);
        if (!b || cents(b.counted_cents) === null) return fail(400, 'bad_input');
        const s = await daySummary(env, branch);
        if (s.closed) rule('already_closed');
        await exec(env, `insert into cash_closes (id, branch_id, day, pickup_cash_cents, rider_cash_cents, refunds_cents, expected_cents, counted_cents, note, closed_by, closed_at)
          values (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`, crypto.randomUUID(), branch, s.day, s.pickup_cash_cents, s.rider_cash_cents, s.refunds_cents, s.expected_cents,
          b.counted_cents, b.note ? String(b.note).slice(0, 200) : null, email, now());
        await audit(env, staff.merchant_id, email, 'close day', s.day, JSON.stringify({ expected: s.expected_cents, counted: b.counted_cents }));
        if (env.TELEGRAM_BOT_TOKEN && b.counted_cents !== s.expected_cents) await bg(ctx, notify(env, 'owner', `💵 Day ${s.day} closed by ${htmlEsc(email)}: expected ${usd(s.expected_cents)}, counted ${usd(b.counted_cents)} (${b.counted_cents > s.expected_cents ? '+' : '−'}${usd(Math.abs(b.counted_cents - s.expected_cents))})${b.note ? '\n“' + htmlEsc(b.note) + '”' : ''}`));
        return json({ day: s.day, difference_cents: b.counted_cents - s.expected_cents });
      }
    }
    if (request.method === 'GET' && parts[1] === 'riders') {
      const branch = staff.branch_id || url.searchParams.get('branch_id');
      if (!(await branchOk(branch))) return fail(403, 'forbidden');
      return json(await storeRiders(env, staff.merchant_id, branch));
    }
    if (request.method === 'POST' && parts.length === 4 && parts[1] === 'orders' && ['assign', 'confirm-delivered'].includes(parts[3])) {
      const body = (await readJson(request)) || {};
      const o = await one(env, `select * from orders where id = ?`, parts[2]);
      if (!o || o.merchant_id !== staff.merchant_id || o.mode !== 'delivery') return fail(404, 'not_found');
      if (staff.branch_id && staff.branch_id !== o.branch_id) return fail(403, 'forbidden');
      if (parts[3] === 'assign') {
        if (!['accepted', 'preparing', 'ready'].includes(o.status)) rule('cannot_assign');
        const r = await one(env, `select r.id, r.name from riders r join rider_shifts s on s.rider_id = r.id and s.ended_at is null
          where r.id = ? and r.merchant_id = ? and r.is_active = 1`, String(body.rider_id || ''), staff.merchant_id);
        if (!r) rule('rider_not_on_shift');
        const ts = now();
        const res = await env.DB.batch([
          env.DB.prepare(`update orders set rider_id = ?, assigned_at = ?, rider_seen_at = null, updated_at = ? where id = ? and status = ?`).bind(r.id, ts, ts, o.id, o.status),
          env.DB.prepare(`insert into order_events (order_id, status, actor, note, created_at) select ?, 'assigned', ?, ?, ? where changes() = 1`).bind(o.id, email, r.name, ts)
        ]);
        if (res[0].meta && res[0].meta.changes === 0) rule('bad_transition:concurrent');
        return json({ id: o.id, rider_id: r.id, rider_name: r.name });
      }
      // the rider's phone died or the customer cannot show the code: the counter closes it and is named in the history
      if (o.status !== 'out_for_delivery') rule('not_on_the_way');
      const cash = o.payment_method === 'cash' ? o.total_cents : 0;
      await moveOrder(env, o, 'completed', email, 'confirmed by counter without code' + (body.note ? ': ' + String(body.note).slice(0, 160) : ''),
        ', delivered_at = ?, cash_collected_cents = ?', [now(), cash]);
      return json({ id: o.id, status: 'completed' });
    }
    if (request.method === 'GET' && parts[1] === 'shifts') {
      const branch = staff.branch_id || url.searchParams.get('branch_id');
      if (!(await branchOk(branch))) return fail(403, 'forbidden');
      const since = dayStartUtc(Date.now()).toISOString();
      return json(await shiftRows(env, `s.branch_id = ? and s.ended_at is not null and (s.confirmed_at is null or s.confirmed_at >= ?)`, branch, since));
    }
    if (request.method === 'POST' && parts.length === 4 && parts[1] === 'shifts' && parts[3] === 'confirm') {
      const b = await readJson(request);
      if (!b || cents(b.received_cents) === null) return fail(400, 'bad_input');
      const s = await one(env, `select s.* from rider_shifts s join riders r on r.id = s.rider_id where s.id = ? and r.merchant_id = ?`, parts[2], staff.merchant_id);
      if (!s) return fail(404, 'not_found');
      if (staff.branch_id && staff.branch_id !== s.branch_id) return fail(403, 'forbidden');
      if (!s.ended_at) rule('shift_open');
      const res = await exec(env, `update rider_shifts set cash_received_cents = ?, confirmed_by = ?, confirmed_at = ?, note = ? where id = ? and confirmed_at is null`,
        b.received_cents, email, now(), b.note ? String(b.note).slice(0, 200) : null, s.id);
      if (res.meta && res.meta.changes === 0) rule('already_confirmed');
      return json({ id: s.id, difference_cents: b.received_cents - (s.cash_expected_cents || 0) });
    }
  } catch (err) { return dbError(err); }
  return fail(404, 'no_route');
}

// ---------- admin (owner and manager, behind Cloudflare Access) ----------
const ADMIN_ROLES = ['owner', 'manager'];
const isUuidish = (s) => typeof s === 'string' && /^[0-9a-f-]{36}$/i.test(s);
const cents = (v) => (Number.isInteger(v) && v >= 0 && v <= 100000 ? v : null);
const HHMM = /^([01]\d|2[0-3]):[0-5]\d$|^24:00$/;

async function adminMenu(env, merchantId) {
  const categories = (await many(env, `select * from categories where merchant_id = ? order by sort`, merchantId)).map((c) => ({ ...c, name: J(c.name) }));
  const products = (await many(env, `select * from products where merchant_id = ? order by sort`, merchantId))
    .map((p) => ({ ...p, name: J(p.name), is_active: !!p.is_active, is_best: !!p.is_best, image: p.image_key ? '/media/' + p.image_key : null }));
  const groups = (await many(env, `select * from option_groups where merchant_id = ?`, merchantId)).map((g) => ({ ...g, name: J(g.name), required: !!g.required }));
  const options = await many(env, `select o.* from options o join option_groups g on g.id = o.group_id where g.merchant_id = ? order by o.sort`, merchantId);
  for (const g of groups) g.options = options.filter((o) => o.group_id === g.id).map((o) => ({ ...o, name: J(o.name), is_active: !!o.is_active, image: o.image_key ? '/media/' + o.image_key : null }));
  const pog = await many(env, `select pog.product_id, pog.group_id from product_option_groups pog join products p on p.id = pog.product_id where p.merchant_id = ?`, merchantId);
  const productGroups = {};
  for (const r of pog) (productGroups[r.product_id] = productGroups[r.product_id] || []).push(r.group_id);
  const brands = (await many(env, `select * from brands where merchant_id = ? order by sort`, merchantId)).map(brandOut);
  return { brands, categories, products, groups, productGroups };
}

// Validates a product body. Returns cleaned fields or throws RuleError('bad_input').
async function productFields(env, merchantId, body, partial) {
  const out = {};
  if (!partial || body.name !== undefined) {
    const en = String(body.name || '').trim().slice(0, 80);
    if (!en) rule('bad_input');
    const name = { en };
    const km = String(body.name_km || '').trim().slice(0, 80);
    if (km) name.km = km;
    out.name = JSON.stringify(name);
  }
  if (!partial || body.base_price_cents !== undefined) {
    if (cents(body.base_price_cents) === null) rule('bad_input');
    out.base_price_cents = body.base_price_cents;
  }
  if (!partial || body.category_id !== undefined) {
    const c = await one(env, `select id from categories where id = ? and merchant_id = ?`, String(body.category_id || ''), merchantId);
    if (!c) rule('bad_input');
    out.category_id = c.id;
  }
  if (body.is_active !== undefined) out.is_active = body.is_active ? 1 : 0;
  if (body.is_best !== undefined) out.is_best = body.is_best ? 1 : 0;
  if (body.description !== undefined) out.description = body.description ? String(body.description).slice(0, 300) : null;
  if (body.image_key !== undefined) {
    if (body.image_key !== null && !/^(menu|uploads)\/[A-Za-z0-9._-]+$/.test(String(body.image_key))) rule('bad_input');
    out.image_key = body.image_key;
  }
  if (body.sort !== undefined) { if (!Number.isInteger(body.sort)) rule('bad_input'); out.sort = body.sort; }
  return out;
}
async function groupIds(env, merchantId, ids) {
  if (!Array.isArray(ids)) rule('bad_input');
  const clean = [...new Set(ids.map(String))];
  for (const g of clean) if (!(await one(env, `select id from option_groups where id = ? and merchant_id = ?`, g, merchantId))) rule('bad_input');
  return clean;
}

async function report(env, merchantId, range) {
  const days = range === 'month' ? 30 : range === 'week' ? 7 : 1;
  const start = dayStartUtc(Date.now()).getTime() - (days - 1) * 86400000;
  const prevStart = start - days * 86400000;
  const iso = (ms) => new Date(ms).toISOString();
  const rows = await many(env, `select id, status, total_cents, created_at, customer_id from orders
    where merchant_id = ? and created_at >= ? order by created_at`, merchantId, iso(prevStart));
  const cur = rows.filter((o) => o.created_at >= iso(start)), prev = rows.filter((o) => o.created_at < iso(start));
  const sum = (list) => {
    const done = list.filter((o) => o.status === 'completed');
    const revenue = done.reduce((a, o) => a + o.total_cents, 0);
    return { revenue, orders: list.filter((o) => o.status !== 'cancelled').length, completed: done.length,
      avg: done.length ? Math.round(revenue / done.length) : 0, cancelled: list.filter((o) => o.status === 'cancelled').length };
  };
  const pts = await one(env, `select coalesce(sum(l.points), 0) points, count(distinct l.customer_id) customers from loyalty_ledger l
    join orders o on o.id = l.order_id where o.merchant_id = ? and l.created_at >= ?`, merchantId, iso(start));
  // series: hours of today, or days of the range, in Phnom Penh time
  const buckets = days === 1 ? Array.from({ length: 24 }, (_, h) => ({ label: String(h), orders: 0, revenue: 0 }))
    : Array.from({ length: days }, (_, i) => { const d = new Date(start + i * 86400000 + 7 * 3600000); return { label: `${d.getUTCDate()}/${d.getUTCMonth() + 1}`, orders: 0, revenue: 0 }; });
  for (const o of cur) {
    if (o.status === 'cancelled') continue;
    const t = new Date(o.created_at).getTime();
    const i = days === 1 ? new Date(t + 7 * 3600000).getUTCHours() : Math.floor((t - start) / 86400000);
    if (buckets[i]) { buckets[i].orders++; if (o.status === 'completed') buckets[i].revenue += o.total_cents; }
  }
  const top = (await many(env, `select i.product_id, i.name_snapshot, sum(i.qty) qty, sum(i.qty * i.unit_price_cents) sales
    from order_items i join orders o on o.id = i.order_id
    where o.merchant_id = ? and o.created_at >= ? and o.status <> 'cancelled'
    group by i.product_id, i.name_snapshot order by qty desc limit 5`, merchantId, iso(start)));
  for (const t of top) {
    t.name = J(t.name_snapshot); delete t.name_snapshot;
    const p = t.product_id && await one(env, `select image_key from products where id = ?`, t.product_id);
    t.image = p && p.image_key ? '/media/' + p.image_key : null;
  }
  const byBrand = (await many(env, `select b.id, b.name, coalesce(sum(i.qty), 0) qty, coalesce(sum(i.qty * i.unit_price_cents), 0) sales, count(distinct o.id) orders
    from order_items i join orders o on o.id = i.order_id left join brands b on b.id = i.brand_id
    where o.merchant_id = ? and o.created_at >= ? and o.status <> 'cancelled'
    group by b.id order by sales desc`, merchantId, iso(start))).map((r) => ({ ...r, name: J(r.name) }));
  const [[ref], [rat]] = await readAll(env, [
    [`select coalesce(sum(t.refund_cents), 0) c, count(*) n from tickets t join orders o on o.id = t.order_id where o.merchant_id = ? and t.status = 'resolved' and t.resolved_at >= ?`, merchantId, iso(start)],
    [`select count(*) n, round(avg(g.stars), 2) avg from ratings g join orders o on o.id = g.order_id where o.merchant_id = ? and g.created_at >= ?`, merchantId, iso(start)]
  ]);
  return { range, from: iso(start), current: sum(cur), previous: sum(prev), points: pts.points, points_customers: pts.customers, series: buckets, top, by_brand: byBrand,
    refunds_cents: ref.c, refunds: ref.n, rating: rat };
}

// Every change made in admin is written to the audit log (who, what, the request body).
async function adminRoute(request, env, url, parts) {
  const auth = await staffAuth(request, env);
  const staff = auth.staff;
  if (!staff) return auth.email ? fail(403, 'not_staff') : fail(401, 'staff_login_required');
  const email = staff.email;
  if (!ADMIN_ROLES.includes(staff.role)) return fail(403, 'forbidden');
  const change = request.method !== 'GET';
  const detail = change && parts[1] !== 'upload' ? await request.clone().text().catch(() => '') : null;
  const res = await adminInner(request, env, url, parts, staff);
  if (change && res.status < 300) await audit(env, staff.merchant_id, staff.email, request.method + ' ' + parts.slice(1, 2).join('/'), parts[2] ? decodeURIComponent(parts[2]) : null, detail);
  return res;
}
async function adminInner(request, env, url, parts, staff) {
  const mid = staff.merchant_id;
  const m = request.method, what = parts[1], id = parts[2];
  try {
    if (m === 'GET' && what === 'me') return json({ email: staff.email, role: staff.role, name: staff.display_name });
    if (m === 'GET' && what === 'menu') return json(await adminMenu(env, mid));

    if (what === 'products') {
      if (m === 'POST' && !id) {
        const body = await readJson(request); if (!body) return fail(400, 'bad_json');
        const f = await productFields(env, mid, body, false);
        const gids = await groupIds(env, mid, body.group_ids || []);
        const pid = crypto.randomUUID();
        const max = await one(env, `select coalesce(max(sort), 0) + 1 s from products where merchant_id = ?`, mid);
        const stmts = [env.DB.prepare(`insert into products (id, merchant_id, category_id, name, base_price_cents, is_active, is_best, description, image_key, sort)
          values (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`).bind(pid, mid, f.category_id, f.name, f.base_price_cents, f.is_active ?? 1, f.is_best ?? 0, f.description ?? null, f.image_key ?? null, f.sort ?? max.s)];
        gids.forEach((g, i) => stmts.push(env.DB.prepare(`insert into product_option_groups (product_id, group_id, sort) values (?, ?, ?)`).bind(pid, g, i + 1)));
        await env.DB.batch(stmts);
        return json({ id: pid }, 201);
      }
      if (!isUuidish(id)) return fail(400, 'bad_input');
      const own = await one(env, `select id from products where id = ? and merchant_id = ?`, id, mid);
      if (!own) return fail(404, 'not_found');
      if (m === 'PATCH') {
        const body = await readJson(request); if (!body) return fail(400, 'bad_json');
        const f = await productFields(env, mid, body, true);
        const stmts = [];
        const cols = Object.keys(f);
        if (cols.length) stmts.push(env.DB.prepare(`update products set ${cols.map((c) => c + ' = ?').join(', ')} where id = ?`).bind(...cols.map((c) => f[c]), id));
        if (body.group_ids !== undefined) {
          const gids = await groupIds(env, mid, body.group_ids);
          stmts.push(env.DB.prepare(`delete from product_option_groups where product_id = ?`).bind(id));
          gids.forEach((g, i) => stmts.push(env.DB.prepare(`insert into product_option_groups (product_id, group_id, sort) values (?, ?, ?)`).bind(id, g, i + 1)));
        }
        if (stmts.length) await env.DB.batch(stmts);
        return json({ id });
      }
      if (m === 'DELETE') {   // past orders keep their own copy of the name and price
        await exec(env, `delete from products where id = ?`, id);
        return json({ id, deleted: true });
      }
    }

    if (what === 'brands' && m === 'PATCH') {
      if (!isUuidish(id)) return fail(400, 'bad_input');
      const own = await one(env, `select id from brands where id = ? and merchant_id = ?`, id, mid);
      if (!own) return fail(404, 'not_found');
      const body = await readJson(request); if (!body) return fail(400, 'bad_json');
      const f = {};
      if (body.is_active !== undefined) f.is_active = body.is_active ? 1 : 0;
      if (body.name !== undefined) { const en = String(body.name).trim().slice(0, 40); if (!en) return fail(400, 'bad_input'); f.name = JSON.stringify({ en }); }
      if (body.tagline !== undefined) f.tagline = body.tagline ? JSON.stringify({ en: String(body.tagline).trim().slice(0, 80) }) : null;
      if (body.color !== undefined) { if (!/^#[0-9a-fA-F]{6}$/.test(String(body.color))) return fail(400, 'bad_input'); f.color = body.color; }
      if (body.sort !== undefined) { if (!Number.isInteger(body.sort)) return fail(400, 'bad_input'); f.sort = body.sort; }
      if (body.open_hours !== undefined) {
        if (body.open_hours === null) f.open_hours = null;
        else {
          const h = body.open_hours, days = ['mon', 'tue', 'wed', 'thu', 'fri', 'sat', 'sun'];
          if (typeof h !== 'object' || Object.keys(h).some((k) => !days.includes(k))) return fail(400, 'bad_input');
          for (const d of days) for (const r of h[d] || []) if (!Array.isArray(r) || r.length !== 2 || !HHMM.test(r[0]) || !HHMM.test(r[1]) || r[0] >= r[1]) return fail(400, 'bad_input');
          f.open_hours = JSON.stringify(h);
        }
      }
      const cols = Object.keys(f);
      if (cols.length) await exec(env, `update brands set ${cols.map((c) => c + ' = ?').join(', ')} where id = ?`, ...cols.map((c) => f[c]), id);
      return json({ id });
    }

    if (what === 'categories' && (m === 'POST' || m === 'PATCH')) {
      const body = await readJson(request); if (!body) return fail(400, 'bad_json');
      const f = {};
      if (m === 'POST' || body.name !== undefined) { const en = String(body.name || '').trim().slice(0, 40); if (!en) return fail(400, 'bad_input'); f.name = JSON.stringify({ en }); }
      if (m === 'POST' || body.brand_id !== undefined) {
        const b = await one(env, `select id from brands where id = ? and merchant_id = ?`, String(body.brand_id || ''), mid);
        if (!b) return fail(400, 'bad_input');
        f.brand_id = b.id;
      }
      if (body.is_active !== undefined) f.is_active = body.is_active ? 1 : 0;
      if (body.sort !== undefined) { if (!Number.isInteger(body.sort)) return fail(400, 'bad_input'); f.sort = body.sort; }
      if (m === 'POST') {
        const cid = crypto.randomUUID();
        const max = await one(env, `select coalesce(max(sort), 0) + 1 s from categories where merchant_id = ?`, mid);
        await exec(env, `insert into categories (id, merchant_id, name, brand_id, sort, is_active) values (?, ?, ?, ?, ?, ?)`, cid, mid, f.name, f.brand_id, f.sort ?? max.s, f.is_active ?? 1);
        return json({ id: cid }, 201);
      }
      if (!isUuidish(id)) return fail(400, 'bad_input');
      const own = await one(env, `select id from categories where id = ? and merchant_id = ?`, id, mid);
      if (!own) return fail(404, 'not_found');
      const cols = Object.keys(f);
      if (cols.length) await exec(env, `update categories set ${cols.map((c) => c + ' = ?').join(', ')} where id = ?`, ...cols.map((c) => f[c]), id);
      return json({ id });
    }

    if (what === 'options' && m === 'PATCH') {
      if (!isUuidish(id)) return fail(400, 'bad_input');
      const own = await one(env, `select o.id from options o join option_groups g on g.id = o.group_id where o.id = ? and g.merchant_id = ?`, id, mid);
      if (!own) return fail(404, 'not_found');
      const body = await readJson(request); if (!body) return fail(400, 'bad_json');
      const f = {};
      if (body.price_delta_cents !== undefined) { if (cents(body.price_delta_cents) === null) return fail(400, 'bad_input'); f.price_delta_cents = body.price_delta_cents; }
      if (body.is_active !== undefined) f.is_active = body.is_active ? 1 : 0;
      if (body.name !== undefined) { const en = String(body.name).trim().slice(0, 60); if (!en) return fail(400, 'bad_input'); f.name = JSON.stringify({ en }); }
      const cols = Object.keys(f);
      if (cols.length) await exec(env, `update options set ${cols.map((c) => c + ' = ?').join(', ')} where id = ?`, ...cols.map((c) => f[c]), id);
      return json({ id });
    }

    if (what === 'upload' && m === 'POST') {
      if (!env.MEDIA) return fail(500, 'server_error');
      const form = await request.formData().catch(() => null);
      const file = form && form.get('file');
      if (!file || typeof file === 'string') return fail(400, 'bad_input');
      const ext = { 'image/jpeg': 'jpg', 'image/png': 'png', 'image/webp': 'webp' }[file.type];
      if (!ext) return fail(400, 'bad_file_type');
      if (file.size > 2 * 1024 * 1024) return fail(400, 'file_too_large');
      const key = `uploads/${crypto.randomUUID()}.${ext}`;
      await env.MEDIA.put(key, await file.arrayBuffer(), { httpMetadata: { contentType: file.type } });
      return json({ key, url: '/media/' + key }, 201);
    }

    if (what === 'orders' && m === 'GET') {
      const iso = (ms) => new Date(ms).toISOString();
      if (id) {
        if (!isUuidish(id)) return fail(400, 'bad_input');
        const o = await one(env, `select o.*, r.name rider_name, r.phone rider_phone from orders o left join riders r on r.id = o.rider_id where o.id = ? and o.merchant_id = ?`, id, mid);
        if (!o) return fail(404, 'not_found');
        delete o.delivery_code;
        o.order_items = (await many(env, `select i.name_snapshot, i.options_snapshot, i.unit_price_cents, i.qty, i.note, (select b.name from brands b where b.id = i.brand_id) brand from order_items i where i.order_id = ?`, id))
          .map((i) => ({ ...i, name_snapshot: J(i.name_snapshot), options_snapshot: J(i.options_snapshot) || [], brand: J(i.brand) }));
        o.order_events = await many(env, `select status, actor, note, created_at from order_events where order_id = ? order by created_at, id`, id);
        return json(o);
      }
      const day = dayStartUtc(Date.now()).getTime(), range = url.searchParams.get('range') || 'today';
      const from = { yesterday: day - 86400000, week: day - 6 * 86400000, month: day - 29 * 86400000 }[range] ?? day;
      const conds = ['o.merchant_id = ?', 'o.created_at >= ?'], args = [mid, iso(from)];
      if (range === 'yesterday') { conds.push('o.created_at < ?'); args.push(iso(day)); }
      const mode = url.searchParams.get('mode');
      if (mode === 'pickup' || mode === 'delivery') { conds.push('o.mode = ?'); args.push(mode); }
      const st = { done: `('completed')`, failed: `('delivery_failed')`, cancelled: `('cancelled')`, open: OPEN_STATUSES }[url.searchParams.get('status')];
      if (st) conds.push('o.status in ' + st);
      const q = String(url.searchParams.get('q') || '').trim().slice(0, 30);
      if (q) {
        const digits = q.replace(/\D/g, '').replace(/^0+/, '').replace(/^855/, '');
        if (/^ac/i.test(q) || !digits) { conds.push('o.code like ?'); args.push('%' + q.toUpperCase() + '%'); }
        else { conds.push('(o.contact_phone like ? or o.code like ?)'); args.push('%' + digits + '%', '%' + digits + '%'); }
      }
      const rows = await many(env, `select o.id, o.code, o.created_at, o.status, o.mode, o.contact_name, o.contact_phone, o.total_cents, o.delivery_fee_cents,
          o.delivery_km, o.fail_reason, o.signal_lost_seconds, o.payment_method, r.name rider_name
        from orders o left join riders r on r.id = o.rider_id where ${conds.join(' and ')} order by o.created_at desc limit 300`, ...args);
      const done = rows.filter((o) => o.status === 'completed');
      return json({ orders: rows, totals: { count: rows.length, completed: done.length, revenue_cents: done.reduce((a, o) => a + o.total_cents, 0),
        delivery_fees_cents: done.reduce((a, o) => a + o.delivery_fee_cents, 0) } });
    }

    if (what === 'riders') {
      if (m === 'GET') {
        const since = dayStartUtc(Date.now()).toISOString();
        return json(await many(env, `select r.id, r.name, r.phone, r.branch_id, r.is_active, r.locked_until,
            (select started_at from rider_shifts s where s.rider_id = r.id and s.ended_at is null) shift_started_at,
            (select count(*) from orders o where o.rider_id = r.id and o.status = 'completed' and o.delivered_at >= ?) delivered_today,
            (select count(*) from orders o where o.rider_id = r.id and o.status = 'delivery_failed' and o.updated_at >= ?) failed_today,
            (select round(avg((julianday(o.delivered_at) - julianday(o.picked_up_at)) * 1440), 1) from orders o where o.rider_id = r.id and o.delivered_at >= ?) avg_trip_min,
            (select coalesce(sum(o.signal_lost_seconds), 0) from orders o where o.rider_id = r.id and o.picked_up_at >= ?) signal_lost_s_today
          from riders r where r.merchant_id = ? order by r.is_active desc, r.name`, since, since, since, since, mid));
      }
      if (m === 'POST' && !id) {
        const b = await readJson(request); if (!b) return fail(400, 'bad_json');
        const name = String(b.name || '').trim().slice(0, 40), phone = normalisePhone(b.phone);
        if (!name || !phone) return fail(400, 'bad_input');
        let branchId = null;
        if (b.branch_id) { const br = await one(env, `select id from branches where id = ? and merchant_id = ?`, String(b.branch_id), mid); if (!br) return fail(400, 'bad_input'); branchId = br.id; }
        if (await one(env, `select id from riders where phone = ?`, phone)) return fail(409, 'duplicate');
        const pin = newPin(), salt = randHex(16), rid = crypto.randomUUID();
        await exec(env, `insert into riders (id, merchant_id, branch_id, name, phone, pin_salt, pin_hash) values (?, ?, ?, ?, ?, ?, ?)`,
          rid, mid, branchId, name, phone, salt, await pinHash(pin, salt));
        return json({ id: rid, pin }, 201);          // shown once; only the hash is stored
      }
      if (m === 'PATCH' && isUuidish(id)) {
        const target = await one(env, `select * from riders where id = ? and merchant_id = ?`, id, mid);
        if (!target) return fail(404, 'not_found');
        const b = await readJson(request); if (!b) return fail(400, 'bad_json');
        const stmts = []; let pin = null;
        if (b.name !== undefined) { const n = String(b.name).trim().slice(0, 40); if (!n) return fail(400, 'bad_input'); stmts.push(env.DB.prepare(`update riders set name = ? where id = ?`).bind(n, id)); }
        if (b.is_active !== undefined) {
          stmts.push(env.DB.prepare(`update riders set is_active = ? where id = ?`).bind(b.is_active ? 1 : 0, id));
          if (!b.is_active) stmts.push(env.DB.prepare(`delete from rider_sessions where rider_id = ?`).bind(id));   // signed out at once
        }
        if (b.reset_pin) {
          pin = newPin(); const salt = randHex(16);
          stmts.push(env.DB.prepare(`update riders set pin_salt = ?, pin_hash = ?, failed_attempts = 0, locked_until = null where id = ?`).bind(salt, await pinHash(pin, salt), id));
          stmts.push(env.DB.prepare(`delete from rider_sessions where rider_id = ?`).bind(id));
        }
        if (stmts.length) await env.DB.batch(stmts);
        return json(pin ? { id, pin } : { id });
      }
    }

    if (what === 'customers' && m === 'GET') {
      if (id) {
        if (!isUuidish(id)) return fail(400, 'bad_input');
        const c = await one(env, `select id, phone, full_name, created_at from customers where id = ?`, id);
        const orders = c ? await many(env, `select id, code, status, mode, total_cents, created_at, delivery_address from orders where customer_id = ? and merchant_id = ? order by created_at desc limit 100`, id, mid) : [];
        if (!c || !orders.length) return fail(404, 'not_found');           // only customers who ordered from this shop
        const fav = (await many(env, `select i.name_snapshot, sum(i.qty) qty from order_items i join orders o on o.id = i.order_id
          where o.customer_id = ? and o.merchant_id = ? and o.status <> 'cancelled' group by i.name_snapshot order by qty desc limit 5`, id, mid))
          .map((x) => ({ name: J(x.name_snapshot), qty: x.qty }));
        const pts = await one(env, `select coalesce(sum(points), 0) p from loyalty_ledger where customer_id = ?`, id);
        return json({ ...c, orders, favourites: fav, points: pts.p });
      }
      const conds = ['o.merchant_id = ?'], args = [mid];
      const q = String(url.searchParams.get('q') || '').trim().slice(0, 40);
      if (q) {
        const digits = q.replace(/\D/g, '').replace(/^0+/, '').replace(/^855/, '');
        if (digits.length >= 3) { conds.push('c.phone like ?'); args.push('%' + digits + '%'); }
        else { conds.push('lower(c.full_name) like ?'); args.push('%' + q.toLowerCase() + '%'); }
      }
      const order = { spent: 'spent desc', orders: 'orders desc', recent: 'last_at desc' }[url.searchParams.get('sort')] || 'last_at desc';
      const rows = await many(env, `select c.id, c.phone, c.full_name, count(o.id) orders,
          sum(case when o.status = 'completed' then 1 else 0 end) completed,
          sum(case when o.status = 'completed' then o.total_cents else 0 end) spent,
          sum(case when o.mode = 'delivery' then 1 else 0 end) deliveries,
          min(o.created_at) first_at, max(o.created_at) last_at,
          (select coalesce(sum(l.points), 0) from loyalty_ledger l where l.customer_id = c.id) points
        from customers c join orders o on o.customer_id = c.id where ${conds.join(' and ')}
        group by c.id order by ${order} limit 500`, ...args);
      const monthAgo = new Date(Date.now() - 30 * 86400000).toISOString();
      return json({ customers: rows, totals: { customers: rows.length, repeat: rows.filter((r) => r.completed >= 2).length,
        new_30d: rows.filter((r) => r.first_at >= monthAgo).length, spent_cents: rows.reduce((s, r) => s + r.spent, 0) } });
    }

    if (what === 'shifts' && m === 'GET') {
      const days = url.searchParams.get('range') === 'month' ? 30 : 7;
      const from = new Date(dayStartUtc(Date.now()).getTime() - (days - 1) * 86400000).toISOString();
      return json(await shiftRows(env, `r.merchant_id = ? and s.started_at >= ?`, mid, from));
    }

    if (what === 'telegram') return await telegramAdmin(request, env, url, parts, staff);
    if (what === 'audit' && m === 'GET') {
      const days = Math.min(90, Math.max(1, Number(url.searchParams.get('days')) || 30));
      return json(await many(env, `select actor, action, target, detail, created_at from audit_log where merchant_id = ? and created_at >= ? order by id desc limit 300`,
        mid, isoAt(Date.now() - days * 86400000)));
    }
    if (what === 'backups' && m === 'GET') return json(await many(env, `select * from backups order by created_at desc limit 30`));
    if (what === 'backups' && m === 'POST') { if (staff.role !== 'owner') return fail(403, 'forbidden'); return json(await backupNow(env), 201); }
    if (what === 'blocked') {
      if (m === 'GET') return json(await many(env, `select phone, reason, created_by, created_at from blocked_phones where merchant_id = ? order by created_at desc`, mid));
      if (m === 'POST') {
        const b = await readJson(request); const phone = normalisePhone(b && b.phone);
        if (!phone) return fail(400, 'bad_phone');
        await exec(env, `insert or replace into blocked_phones (phone, merchant_id, reason, created_by) values (?, ?, ?, ?)`, phone, mid, String((b && b.reason) || 'blocked by the shop').slice(0, 200), staff.email);
        return json({ phone }, 201);
      }
      if (m === 'DELETE' && id) { await exec(env, `delete from blocked_phones where merchant_id = ? and phone = ?`, mid, decodeURIComponent(id)); return json({ ok: true }); }
    }
    if (what === 'tickets') {
      if (m === 'GET') {
        const st = url.searchParams.get('status');
        return json(await many(env, `select t.*, o.code, o.contact_name, o.contact_phone, o.total_cents, o.status order_status, o.mode, r.name rider_name
          from tickets t join orders o on o.id = t.order_id left join riders r on r.id = o.rider_id
          where o.merchant_id = ? ${st === 'open' ? "and t.status = 'open'" : ''} order by t.status = 'open' desc, t.created_at desc limit 200`, mid));
      }
      if (m === 'PATCH' && isUuidish(id)) {
        const t2 = await one(env, `select t.*, o.total_cents, o.status order_status from tickets t join orders o on o.id = t.order_id where t.id = ? and o.merchant_id = ?`, id, mid);
        if (!t2) return fail(404, 'not_found');
        if (t2.status !== 'open') rule('already_resolved');
        const b = await readJson(request); if (!b) return fail(400, 'bad_json');
        if (!['resolved', 'rejected'].includes(b.status)) return fail(400, 'bad_input');
        const refund = b.status === 'resolved' ? (b.refund_cents ?? 0) : 0;
        if (cents(refund) === null || refund > t2.total_cents || (refund > 0 && t2.order_status !== 'completed')) return fail(400, 'bad_input');
        await exec(env, `update tickets set status = ?, reply = ?, refund_cents = ?, resolved_by = ?, resolved_at = ? where id = ? and status = 'open'`,
          b.status, b.reply ? String(b.reply).slice(0, 500) : null, refund, staff.email, now(), id);
        return json({ id, status: b.status, refund_cents: refund });
      }
    }
    if (what === 'ratings' && m === 'GET') {
      const [[sum], recent] = await readAll(env, [
        [`select count(*) n, round(avg(g.stars), 2) avg, round(avg(g.rider_stars), 2) rider_avg from ratings g join orders o on o.id = g.order_id where o.merchant_id = ?`, mid],
        [`select g.*, o.code, o.mode, r.name rider_name from ratings g join orders o on o.id = g.order_id left join riders r on r.id = o.rider_id
          where o.merchant_id = ? order by g.created_at desc limit 50`, mid]
      ]);
      return json({ summary: sum, recent });
    }
    if (what === 'day-closes' && m === 'GET') {
      return json(await many(env, `select c.*, b.name branch_name from cash_closes c join branches b on b.id = c.branch_id where b.merchant_id = ? order by c.day desc limit 60`, mid));
    }
    if (what === 'channels') {
      if (m === 'GET') {
        const days = url.searchParams.get('range') === 'month' ? 30 : 7;
        const from = ppDay(Date.now() - (days - 1) * 86400000);
        const rows = await many(env, `select * from channel_days where merchant_id = ? and day >= ? order by day desc, channel`, mid, from);
        const own = await one(env, `select count(*) n, coalesce(sum(total_cents), 0) gross, coalesce(sum(delivery_fee_cents), 0) fees,
            coalesce(sum(rider_pay_cents), 0) rider_pay from orders where merchant_id = ? and status = 'completed' and created_at >= ?`,
          mid, dayStartUtc(Date.now() - (days - 1) * 86400000).toISOString());
        return json({ from, rows, own_app: own });
      }
      if (m === 'PUT') {
        const b = await readJson(request); if (!b) return fail(400, 'bad_json');
        if (!/^\d{4}-\d{2}-\d{2}$/.test(String(b.day)) || !['grab', 'foodpanda', 'walk_in', 'other'].includes(b.channel)) return fail(400, 'bad_input');
        if (!(Number.isInteger(b.orders) && b.orders >= 0) || cents(b.gross_cents) === null || cents(b.net_cents) === null) return fail(400, 'bad_input');
        await exec(env, `insert into channel_days (merchant_id, day, channel, orders, gross_cents, net_cents, updated_by) values (?, ?, ?, ?, ?, ?, ?)
          on conflict(merchant_id, day, channel) do update set orders = excluded.orders, gross_cents = excluded.gross_cents, net_cents = excluded.net_cents, updated_by = excluded.updated_by`,
          mid, b.day, b.channel, b.orders, b.gross_cents, b.net_cents, staff.email);
        return json({ ok: true });
      }
    }

    if (what === 'report' && m === 'GET') {
      const range = ['today', 'week', 'month'].includes(url.searchParams.get('range')) ? url.searchParams.get('range') : 'today';
      return json(await report(env, mid, range));
    }

    if (what === 'promos') {
      if (m === 'GET') return json(await many(env, `select * from promo_codes where merchant_id = ? order by code`, mid));
      if (m === 'POST' && !id) {
        const b = await readJson(request); if (!b) return fail(400, 'bad_json');
        const code = String(b.code || '').trim().toUpperCase();
        if (!/^[A-Z0-9_-]{3,32}$/.test(code)) return fail(400, 'bad_input');
        if (!['percent', 'amount'].includes(b.kind) || !Number.isInteger(b.value) || b.value < 1 || (b.kind === 'percent' && b.value > 100) || (b.kind === 'amount' && b.value > 100000)) return fail(400, 'bad_input');
        if (b.max_discount_cents != null && cents(b.max_discount_cents) === null) return fail(400, 'bad_input');
        if (b.min_order_cents != null && cents(b.min_order_cents) === null) return fail(400, 'bad_input');
        if (b.max_uses != null && !(Number.isInteger(b.max_uses) && b.max_uses > 0)) return fail(400, 'bad_input');
        const ends = b.ends_at ? new Date(b.ends_at) : null;
        if (ends && Number.isNaN(ends.getTime())) return fail(400, 'bad_input');
        if (await one(env, `select id from promo_codes where merchant_id = ? and upper(code) = ?`, mid, code)) return fail(409, 'duplicate');
        const pid = crypto.randomUUID();
        await exec(env, `insert into promo_codes (id, merchant_id, code, kind, value, max_discount_cents, min_order_cents, ends_at, max_uses)
          values (?, ?, ?, ?, ?, ?, ?, ?, ?)`, pid, mid, code, b.kind, b.value, b.max_discount_cents ?? null, b.min_order_cents ?? 0, ends ? ends.toISOString() : null, b.max_uses ?? null);
        return json({ id: pid, code }, 201);
      }
      if (m === 'PATCH' && isUuidish(id)) {
        const own = await one(env, `select id from promo_codes where id = ? and merchant_id = ?`, id, mid);
        if (!own) return fail(404, 'not_found');
        const b = await readJson(request); if (!b) return fail(400, 'bad_json');
        if (b.is_active !== undefined) await exec(env, `update promo_codes set is_active = ? where id = ?`, b.is_active ? 1 : 0, id);
        return json({ id });
      }
    }

    if (what === 'store') {
      const branch = await one(env, `select * from branches where merchant_id = ? order by name limit 1`, mid);
      if (!branch) return fail(404, 'not_found');
      if (m === 'GET') return json({ ...branch, open_hours: J(branch.open_hours) || {}, is_open: !!branch.is_open,
        accepts_delivery: !!branch.accepts_delivery, delivery_settings: deliverySettings(branch) });
      if (m === 'PATCH') {
        const b = await readJson(request); if (!b) return fail(400, 'bad_json');
        const f = {};
        for (const k of ['name', 'address', 'phone']) if (b[k] !== undefined) { const v = String(b[k]).trim().slice(0, 160); if (!v && k === 'name') return fail(400, 'bad_input'); f[k] = v || null; }
        if (b.is_open !== undefined) f.is_open = b.is_open ? 1 : 0;
        if (b.accepts_delivery !== undefined) f.accepts_delivery = b.accepts_delivery ? 1 : 0;
        if (b.lat !== undefined || b.lng !== undefined) {
          if (!okCoord(b.lat, b.lng)) return fail(400, 'bad_input');
          f.lat = b.lat; f.lng = b.lng;
        }
        if (b.delivery_settings !== undefined) {
          const d = b.delivery_settings || {};
          const radius = Number(d.radius_km);
          if (!(radius >= 0.5 && radius <= 15)) return fail(400, 'bad_input');
          if (!Array.isArray(d.tiers) || !d.tiers.length || d.tiers.length > 5) return fail(400, 'bad_input');
          let last = 0;
          for (const tr of d.tiers) {
            if (!Array.isArray(tr) || tr.length !== 2 || !(Number(tr[0]) > last) || cents(tr[1]) === null) return fail(400, 'bad_input');
            last = Number(tr[0]);
          }
          if (cents(d.min_cents) === null || !Number.isInteger(d.cutoff_min) || d.cutoff_min < 0 || d.cutoff_min > 120) return fail(400, 'bad_input');
          const pay = d.rider_pay_cents ?? 0, perKm = d.rider_pay_per_km_cents ?? 0;
          if (cents(pay) === null || cents(perKm) === null) return fail(400, 'bad_input');
          f.delivery_settings = JSON.stringify({ radius_km: radius, tiers: d.tiers.map(([k, c]) => [Number(k), c]), min_cents: d.min_cents, cutoff_min: d.cutoff_min,
            rider_pay_cents: pay, rider_pay_per_km_cents: perKm });
        }
        if (b.open_hours !== undefined) {
          const days = ['mon', 'tue', 'wed', 'thu', 'fri', 'sat', 'sun'];
          const h = b.open_hours;
          if (!h || typeof h !== 'object') return fail(400, 'bad_input');
          for (const d of Object.keys(h)) {
            if (!days.includes(d) || !Array.isArray(h[d])) return fail(400, 'bad_input');
            for (const r of h[d]) if (!Array.isArray(r) || r.length !== 2 || !HHMM.test(r[0]) || !HHMM.test(r[1]) || r[0] >= r[1]) return fail(400, 'bad_input');
          }
          f.open_hours = JSON.stringify(h);
        }
        const cols = Object.keys(f);
        if (cols.length) await exec(env, `update branches set ${cols.map((c) => c + ' = ?').join(', ')} where id = ?`, ...cols.map((c) => f[c]), branch.id);
        return json({ id: branch.id });
      }
    }

    if (what === 'staff') {
      if (m === 'GET') return json(await many(env, `select id, email, role, branch_id, display_name, is_active, password_set_at, locked_until from staff where merchant_id = ? order by role, email`, mid));
      if (staff.role !== 'owner') return fail(403, 'forbidden');   // only the owner changes who works here
      if (m === 'POST' && !id) {
        const b = await readJson(request); if (!b) return fail(400, 'bad_json');
        const em = String(b.email || '').trim().toLowerCase();
        if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(em) || !['owner', 'manager', 'barista'].includes(b.role)) return fail(400, 'bad_input');
        let branchId = null;
        if (b.branch_id) { const br = await one(env, `select id from branches where id = ? and merchant_id = ?`, String(b.branch_id), mid); if (!br) return fail(400, 'bad_input'); branchId = br.id; }
        if (await one(env, `select id from staff where email = ?`, em)) return fail(409, 'duplicate');
        const sid = crypto.randomUUID();
        await exec(env, `insert into staff (id, email, merchant_id, branch_id, role, display_name) values (?, ?, ?, ?, ?, ?)`, sid, em, mid, branchId, b.role, String(b.display_name || em.split('@')[0]).slice(0, 60));
        return json({ id: sid }, 201);
      }
      if (m === 'PATCH' && isUuidish(id)) {
        const target = await one(env, `select * from staff where id = ? and merchant_id = ?`, id, mid);
        if (!target) return fail(404, 'not_found');
        const b = await readJson(request); if (!b) return fail(400, 'bad_json');
        if (target.id === staff.id && (b.is_active === false || (b.role && b.role !== 'owner'))) return fail(400, 'cannot_change_self');
        if (b.role !== undefined && !['owner', 'manager', 'barista'].includes(b.role)) return fail(400, 'bad_input');
        if (b.role !== undefined) await exec(env, `update staff set role = ? where id = ?`, b.role, id);
        if (b.is_active !== undefined) {
          await exec(env, `update staff set is_active = ? where id = ?`, b.is_active ? 1 : 0, id);
          if (!b.is_active) await exec(env, `delete from staff_sessions where staff_id = ?`, id);      // signed out at once
        }
        if (b.reset_password) {
          if (target.id === staff.id) return fail(400, 'cannot_change_self');
          const pw = newStaffPassword(), salt = randHex(16);
          await env.DB.batch([
            env.DB.prepare(`update staff set pass_salt = ?, pass_hash = ?, password_set_at = ?, failed_attempts = 0, locked_until = null where id = ?`).bind(salt, await pinHash(pw, salt), now(), id),
            env.DB.prepare(`delete from staff_sessions where staff_id = ?`).bind(id)
          ]);
          return json({ id, password: pw });          // shown once to the owner; only the hash is kept
        }
        return json({ id });
      }
    }
    return fail(404, 'no_route');
  } catch (err) { return dbError(err); }
}

// ---------- operations: helpers ----------
const ppDay = (ms = Date.now()) => new Date(ms + 7 * 3600000).toISOString().slice(0, 10);   // Phnom Penh calendar day
const isoAt = (ms) => new Date(ms).toISOString();
const AUTO_CANCEL_MIN = 10;          // an order nobody accepted in 10 minutes is cancelled and the customer told
const TICKET_KINDS = ['wrong_item', 'missing_item', 'late', 'damaged', 'rider', 'other'];
async function audit(env, merchantId, actor, action, target, detail) {
  try {
    await exec(env, `insert into audit_log (merchant_id, actor, action, target, detail) values (?, ?, ?, ?, ?)`,
      merchantId, actor, action, target ?? null, detail ? String(detail).slice(0, 2000) : null);
  } catch (e) { console.error('audit failed', e && e.message); }
}
// A cancelled order gives its promo code back to the customer.
async function releasePromo(env, o) {
  if (!o.promo_code) return;
  await env.DB.batch([
    env.DB.prepare(`delete from promo_uses where order_id = ?`).bind(o.id),
    env.DB.prepare(`update promo_codes set used_count = max(used_count - 1, 0) where merchant_id = ? and upper(code) = upper(?) and changes() = 1`).bind(o.merchant_id, o.promo_code)
  ]);
}
async function isBlocked(env, merchantId, phone) {
  return !!(await one(env, `select 1 x from blocked_phones where merchant_id = ? and phone = ?`, merchantId, phone));
}
// Two "not answering" failed deliveries in 30 days block the number from delivery (the owner can unblock).
async function autoBlock(env, o) {
  const r = await one(env, `select count(*) n from order_events e join orders o on o.id = e.order_id
    where o.contact_phone = ? and o.merchant_id = ? and e.status = 'delivery_failed' and e.note like 'not_answering%' and e.created_at >= ?`,
    o.contact_phone, o.merchant_id, isoAt(Date.now() - 30 * 86400000));
  if (r.n >= 2) {
    await exec(env, `insert or ignore into blocked_phones (phone, merchant_id, reason, created_by) values (?, ?, ?, 'system')`,
      o.contact_phone, o.merchant_id, '2 failed deliveries (not answering) in 30 days');
    await audit(env, o.merchant_id, 'system', 'auto-block phone', o.contact_phone, 'after order ' + o.code);
  }
}
function riderPay(branch, o) {
  const s = deliverySettings(branch);
  return s.rider_pay_cents + Math.round((o.delivery_km || 0) * s.rider_pay_per_km_cents);
}

// ---------- customer actions on their own order (token) ----------
async function customerAction(request, env, url, code, act, ctx) {
  const o = await orderByToken(env, code, url.searchParams.get('t'));
  if (!o) return fail(404, 'not_found');
  const b = (await readJson(request)) || {};
  try {
    if (act === 'cancel') {
      if (o.status !== 'placed') rule('not_cancellable');
      const reason = b.reason ? String(b.reason).trim().slice(0, 200) : 'Cancelled by the customer';
      await moveOrder(env, o, 'cancelled', 'customer', reason, ', cancel_reason = ?, cancelled_by = ?', [reason, 'customer']);
      await releasePromo(env, o);
      return json({ status: 'cancelled' });
    }
    if (act === 'rating') {
      if (o.status !== 'completed') rule('not_completed');
      const stars = Number(b.stars), rs = b.rider_stars == null ? null : Number(b.rider_stars);
      if (!Number.isInteger(stars) || stars < 1 || stars > 5) return fail(400, 'bad_input');
      if (rs !== null && (o.mode !== 'delivery' || !Number.isInteger(rs) || rs < 1 || rs > 5)) return fail(400, 'bad_input');
      try {
        await exec(env, `insert into ratings (order_id, stars, rider_stars, comment) values (?, ?, ?, ?)`, o.id, stars, rs, b.comment ? String(b.comment).trim().slice(0, 300) : null);
      } catch (e) { if (/UNIQUE|PRIMARY/i.test(String(e && e.message))) rule('already_rated'); throw e; }
      return json({ ok: true }, 201);
    }
    if (act === 'ticket') {
      if (o.status === 'placed') rule('cancel_instead');
      const kind = TICKET_KINDS.includes(b.kind) ? b.kind : null, message = String(b.message || '').trim().slice(0, 500);
      if (!kind || message.length < 5) return fail(400, 'bad_input');
      const open = await one(env, `select count(*) n from tickets where order_id = ? and status = 'open'`, o.id);
      if (open.n >= 3) rule('too_many_tickets');
      const id = crypto.randomUUID();
      await exec(env, `insert into tickets (id, order_id, kind, message) values (?, ?, ?, ?)`, id, o.id, kind, message);
      if (env.TELEGRAM_BOT_TOKEN) await bg(ctx, notify(env, 'owner', `📝 <b>Complaint on ${o.code}</b> (${kind.replace(/_/g, ' ')})\n“${htmlEsc(message)}”\n${htmlEsc(o.contact_name)} · ${htmlEsc(o.contact_phone)}`));
      return json({ id }, 201);
    }
    return fail(404, 'no_route');
  } catch (err) { return dbError(err); }
}

// ---------- counter: end of day cash ----------
async function daySummary(env, branchId) {
  const start = dayStartUtc(Date.now()).toISOString();
  const [[pick], [rid], [ref], [close]] = await readAll(env, [
    [`select coalesce(sum(o.total_cents), 0) c, count(*) n from orders o join order_events e on e.order_id = o.id and e.status = 'completed'
      where o.branch_id = ? and o.mode = 'pickup' and o.payment_method = 'cash' and e.created_at >= ?`, branchId, start],
    [`select coalesce(sum(cash_received_cents), 0) c, count(*) n from rider_shifts where branch_id = ? and confirmed_at >= ?`, branchId, start],
    [`select coalesce(sum(t.refund_cents), 0) c from tickets t join orders o on o.id = t.order_id where o.branch_id = ? and t.status = 'resolved' and t.resolved_at >= ?`, branchId, start],
    [`select * from cash_closes where branch_id = ? and day = ?`, branchId, ppDay()]
  ]);
  const open = await one(env, `select count(*) n from rider_shifts where branch_id = ? and (ended_at is null or confirmed_at is null)`, branchId);
  return { day: ppDay(), pickup_cash_cents: pick.c, pickup_orders: pick.n, rider_cash_cents: rid.c, rider_shifts: rid.n, refunds_cents: ref.c,
    expected_cents: pick.c + rid.c - ref.c, riders_not_handed_in: open.n, closed: close || null };
}

// ---------- scheduled jobs (Cron Triggers) ----------
function closingMs(hours, nowMs) {
  const local = new Date(nowMs + 7 * 3600000);
  const day = ['sun', 'mon', 'tue', 'wed', 'thu', 'fri', 'sat'][local.getUTCDay()];
  const r = (hours && hours[day]) || [];
  if (!r.length) return null;
  const [h, m] = r[r.length - 1][1].split(':').map(Number);
  return dayStartUtc(nowMs).getTime() + (h * 60 + m) * 60000;
}
export async function runCron(env, cron) {
  const out = { cancelled: 0, shifts_closed: 0 };
  if (cron === '0 20 * * *') { out.backup = await backupNow(env); return out; }
  const nowMs = Date.now();
  // 1. orders nobody accepted
  const stale = await many(env, `select * from orders where status = 'placed' and
    ((scheduled_at is null and created_at < ?) or (scheduled_at is not null and scheduled_at < ?))`,
    isoAt(nowMs - AUTO_CANCEL_MIN * 60000), isoAt(nowMs + AUTO_CANCEL_MIN * 60000));
  for (const o of stale) {
    try {
      await moveOrder(env, o, 'cancelled', 'system', 'not accepted in time', ', cancel_reason = ?, cancelled_by = ?', ['The shop could not accept your order in time. Nothing to pay.', 'system']);
      await releasePromo(env, o);
      out.cancelled++;
      if (env.TELEGRAM_BOT_TOKEN) await notify(env, 'counter', `⏰ ${o.code} was cancelled automatically: nobody accepted it in ${AUTO_CANCEL_MIN} minutes.`);
    } catch (e) { /* someone accepted it meanwhile */ }
  }
  // 2. shifts left open an hour after closing (or from an earlier day), when the rider carries nothing
  const shifts = await many(env, `select s.*, b.open_hours from rider_shifts s join branches b on b.id = s.branch_id where s.ended_at is null`);
  for (const s of shifts) {
    const close = closingMs(J(s.open_hours) || {}, nowMs);
    const old = s.started_at < dayStartUtc(nowMs).toISOString();
    if (!old && !(close && nowMs > close + 3600000)) continue;
    const busy = await one(env, `select count(*) n from orders where rider_id = ? and status = 'out_for_delivery'`, s.rider_id);
    if (busy.n) continue;
    const exp = await one(env, `select coalesce(sum(cash_collected_cents), 0) c from orders where shift_id = ? and status = 'completed'`, s.id);
    await env.DB.batch([
      env.DB.prepare(`update rider_shifts set ended_at = ?, cash_expected_cents = ?, note = 'ended automatically after closing' where id = ? and ended_at is null`).bind(now(), exp.c, s.id),
      env.DB.prepare(`update orders set rider_id = null, assigned_at = null where rider_id = ? and status in ('accepted','preparing','ready')`).bind(s.rider_id)
    ]);
    out.shifts_closed++;
  }
  // 3. housekeeping
  await env.DB.batch([
    env.DB.prepare(`delete from rider_sessions where expires_at < ?`).bind(now()),
    env.DB.prepare(`delete from rider_locations where at < ?`).bind(isoAt(nowMs - 7 * 86400000))
  ]);
  return out;
}
// Daily copy of every table to R2 (private prefix backups/, never served), 30 kept.
const BACKUP_TABLES = ['merchants', 'brands', 'branches', 'staff', 'categories', 'products', 'option_groups', 'options', 'product_option_groups', 'branch_sold_out',
  'customers', 'counters', 'riders', 'rider_shifts', 'orders', 'order_items', 'order_events', 'promo_codes', 'promo_uses', 'loyalty_ledger',
  'ratings', 'tickets', 'cash_closes', 'audit_log', 'blocked_phones', 'channel_days'];
export async function backupNow(env) {
  if (!env.MEDIA) return { error: 'no_bucket' };
  const data = {}; let rows = 0;
  const res = await readAll(env, BACKUP_TABLES.map((t) => [`select * from ${t}`]));
  BACKUP_TABLES.forEach((t, i) => { data[t] = res[i]; rows += res[i].length; });
  const body = JSON.stringify({ version: 4, created_at: now(), tables: data });
  const key = `backups/ancha-${ppDay()}.json`;
  await env.MEDIA.put(key, body, { httpMetadata: { contentType: 'application/json' } });
  const list = await env.MEDIA.list({ prefix: 'backups/' });
  const old = list.objects.map((o) => o.key).sort().slice(0, -30);
  for (const k of old) await env.MEDIA.delete(k);
  await exec(env, `insert or replace into backups (key, created_at, bytes, rows_count) values (?, ?, ?, ?)`, key, now(), body.length, rows);
  return { key, bytes: body.length, rows };
}

// ---------- Telegram bot ----------
// Secrets: TELEGRAM_BOT_TOKEN (pasted by the owner in the Cloudflare dashboard, never in code or chat),
// TELEGRAM_WEBHOOK_SECRET (Telegram sends it back in a header, so only Telegram can call the webhook).
// Without the token every Telegram feature is simply off.
const CUSTOMER_COOKIE = 'ancha_c', CUSTOMER_DAYS = 180, LOGIN_MIN = 10;
async function tg(env, method, body) {
  if (!env.TELEGRAM_BOT_TOKEN) return null;
  try {
    const r = await fetch(`https://api.telegram.org/bot${env.TELEGRAM_BOT_TOKEN}/${method}`,
      { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(body || {}) });
    const j = await r.json();
    if (!j.ok) console.error('telegram', method, j.description);
    return j;
  } catch (e) { console.error('telegram', method, e && e.message); return null; }
}
const getSetting = async (env, k) => { const r = await one(env, `select value from settings where key = ?`, k); return r ? r.value : null; };
const setSetting = (env, k, v) => exec(env, `insert into settings (key, value, updated_at) values (?, ?, ?)
  on conflict(key) do update set value = excluded.value, updated_at = excluded.updated_at`, k, v, now());
const delSetting = (env, k) => exec(env, `delete from settings where key = ?`, k);
const htmlEsc = (s) => String(s ?? '').replace(/[&<>]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;' }[c]));
const usd = (c) => '$' + (Number(c || 0) / 100).toFixed(2);
// run after the response when the platform allows it; in tests (no ctx) run now
async function bg(ctx, p) { const q = Promise.resolve(p).catch((e) => console.error('background', e && e.message)); if (ctx && ctx.waitUntil) ctx.waitUntil(q); else await q; }
async function notify(env, who, text) {
  const chat = await getSetting(env, 'tg_chat_' + who);
  if (chat) await tg(env, 'sendMessage', { chat_id: chat, text, parse_mode: 'HTML', disable_web_page_preview: true });
}
// at most one error alert every 10 minutes, so a broken night does not flood the owner's phone
export async function alertOwner(env, text) {
  if (!env.TELEGRAM_BOT_TOKEN) return;
  const last = await getSetting(env, 'tg_alert_last');
  if (last && Date.now() - Date.parse(last) < 600000) return;
  await setSetting(env, 'tg_alert_last', now());
  await notify(env, 'owner', '🚨 ' + text);
}
// order updates to customers who verified with Telegram (they started the bot, so the bot may write to them)
const STATUS_MSG = { accepted: 'The shop accepted your order {c}.', ready: 'Your order {c} is ready at the counter.', out_for_delivery: 'Your order {c} is on the way.',
  completed: 'Order {c} done. Thank you! 🧋', cancelled: 'Order {c} was cancelled.', delivery_failed: 'We could not deliver {c}. The shop will call you.' };
async function tellCustomer(env, o, next) {
  if (!STATUS_MSG[next] || (next === 'ready' && o.mode === 'delivery')) return;
  const c = await one(env, `select telegram_chat_id from customers where id = ?`, o.customer_id);
  if (c && c.telegram_chat_id) await tg(env, 'sendMessage', { chat_id: c.telegram_chat_id, text: STATUS_MSG[next].replace('{c}', o.code) });
}

async function customerFor(request, env) {
  const token = cookieValue(request, CUSTOMER_COOKIE);
  if (!token || !/^[0-9a-f]{64}$/.test(token)) return null;
  return one(env, `select c.* from customer_sessions s join customers c on c.id = s.customer_id where s.token_hash = ? and s.expires_at > ?`, await sha256Hex(token), now());
}
const customerCookie = (token, maxAge) => `${CUSTOMER_COOKIE}=${token}; Path=/api; HttpOnly; Secure; SameSite=Lax; Max-Age=${maxAge}`;

async function telegramAuth(request, env, url, parts) {
  const m = request.method, step = parts[2];
  if (m === 'POST' && step === 'start') {
    const bot = env.TELEGRAM_BOT_TOKEN ? await getSetting(env, 'tg_bot_username') : null;
    if (!bot) return fail(503, 'telegram_unavailable');
    const nonce = randHex(16);
    await exec(env, `insert into tg_logins (nonce_hash, expires_at) values (?, ?)`, await sha256Hex(nonce), new Date(Date.now() + LOGIN_MIN * 60000).toISOString());
    return json({ nonce, url: `https://t.me/${bot}?start=${nonce}`, expires_in: LOGIN_MIN * 60 });
  }
  if (m === 'POST' && step === 'finish') {
    const b = await readJson(request);
    const nonce = String((b && b.nonce) || '');
    if (!/^[0-9a-f]{32}$/.test(nonce)) return fail(404, 'not_found');
    const h = await sha256Hex(nonce);
    const l = await one(env, `select * from tg_logins where nonce_hash = ? and expires_at > ?`, h, now());
    if (!l) return fail(404, 'not_found');
    if (l.status === 'pending') return json({ pending: true }, 202);
    if (l.status !== 'verified') return fail(404, 'not_found');
    const used = await exec(env, `update tg_logins set status = 'used' where nonce_hash = ? and status = 'verified'`, h);
    if (used.meta && used.meta.changes === 0) return fail(404, 'not_found');           // one session per verification
    const c = await one(env, `insert into customers (id, phone, full_name, verified_at, telegram_chat_id) values (?, ?, ?, ?, ?)
      on conflict(phone) do update set verified_at = excluded.verified_at, telegram_chat_id = excluded.telegram_chat_id,
        full_name = coalesce(customers.full_name, excluded.full_name) returning *`, crypto.randomUUID(), l.phone, l.name || null, now(), l.chat_id);
    const token = randHex(32);
    await exec(env, `insert into customer_sessions (token_hash, customer_id, expires_at) values (?, ?, ?)`,
      await sha256Hex(token), c.id, new Date(Date.now() + CUSTOMER_DAYS * 86400000).toISOString());
    return new Response(JSON.stringify({ phone: c.phone, name: c.full_name }), { status: 200,
      headers: { ...JSON_HEADERS, 'set-cookie': customerCookie(token, CUSTOMER_DAYS * 86400) } });
  }
  return fail(404, 'no_route');
}

async function meRoute(request, env, url, parts) {
  const c = await customerFor(request, env);
  if (request.method === 'POST' && parts[1] === 'orders') {
    if (c) {   // verified customer: every order of this phone, with the tokens to open them on this device
      const rows = await many(env, `select id, code, status, mode, total_cents, created_at from orders where customer_id = ? order by created_at desc limit 30`, c.id);
      const items = rows.length ? await many(env, `select order_id, name_snapshot, qty from order_items where order_id in (${rows.map(() => '?').join(',')})`, ...rows.map((o) => o.id)) : [];
      const out = [];
      for (const o of rows) out.push({ code: o.code, status: o.status, mode: o.mode, total_cents: o.total_cents, created_at: o.created_at, access_token: await orderToken(env, o.id),
        order_items: items.filter((i) => i.order_id === o.id).map((i) => ({ name_snapshot: J(i.name_snapshot), qty: i.qty })) });
      return json(out);
    }
    return myOrders(request, env);
  }
  if (!c) return fail(401, 'not_signed_in');
  if (request.method === 'GET' && !parts[1]) return json({ phone: c.phone, name: c.full_name, verified_at: c.verified_at });
  if (request.method === 'GET' && parts[1] === 'points') {
    const r = await one(env, `select coalesce(sum(points), 0) points from loyalty_ledger where customer_id = ?`, c.id);
    return json({ points: r.points });
  }
  if (request.method === 'POST' && parts[1] === 'logout') {
    const token = cookieValue(request, CUSTOMER_COOKIE);
    if (token) await exec(env, `delete from customer_sessions where token_hash = ?`, await sha256Hex(token));
    return new Response('{"ok":true}', { headers: { ...JSON_HEADERS, 'set-cookie': customerCookie('', 0) } });
  }
  return fail(404, 'no_route');
}

// Telegram calls this for every message the bot receives.
async function telegramWebhook(request, env) {
  if (!env.TELEGRAM_WEBHOOK_SECRET || !sameText(request.headers.get('X-Telegram-Bot-Api-Secret-Token') || '', env.TELEGRAM_WEBHOOK_SECRET)) return fail(403, 'forbidden');
  const u = await readJson(request);
  const msg = u && u.message;
  if (!msg || !msg.chat) return json({ ok: true });
  const chat = String(msg.chat.id), from = msg.from || {}, text = String(msg.text || '').trim();
  const say = (t, extra = {}) => tg(env, 'sendMessage', { chat_id: chat, text: t, ...extra });
  if (msg.contact) {
    // only the sender's own number counts: Telegram attaches user_id to a contact the user shared about themselves
    if (msg.chat.type !== 'private' || !from.id || msg.contact.user_id !== from.id) { await say('Please tap the button below to share your own number.'); return json({ ok: true }); }
    const phone = normalisePhone('+' + String(msg.contact.phone_number || '').replace(/^\+/, ''));
    const l = phone && await one(env, `select nonce_hash from tg_logins where chat_id = ? and status = 'pending' and expires_at > ? order by created_at desc limit 1`, chat, now());
    if (!l) { await say('This link has expired. Open the An cha app and tap “Verify with Telegram” again.', { reply_markup: { remove_keyboard: true } }); return json({ ok: true }); }
    await exec(env, `update tg_logins set status = 'verified', phone = ?, name = ? where nonce_hash = ? and status = 'pending'`,
      phone, [from.first_name, from.last_name].filter(Boolean).join(' ').slice(0, 60) || null, l.nonce_hash);
    await say('✅ Your number is verified. Go back to the An cha app.\n\nYou will also get your order updates here.', { reply_markup: { remove_keyboard: true } });
    return json({ ok: true });
  }
  if (text.startsWith('/start')) {
    const nonce = text.split(/\s+/)[1] || '';
    if (/^[0-9a-f]{32}$/.test(nonce) && msg.chat.type === 'private') {
      const r = await exec(env, `update tg_logins set chat_id = ? where nonce_hash = ? and status = 'pending' and expires_at > ? and (chat_id is null or chat_id = ?)`,
        chat, await sha256Hex(nonce), now(), chat);
      if (r.meta && r.meta.changes) {
        await say('An cha 安茶 needs your phone number to keep your orders and points safe. Tap the button below.',
          { reply_markup: { keyboard: [[{ text: '📱 Share my phone number', request_contact: true }]], one_time_keyboard: true, resize_keyboard: true } });
      } else await say('This link has expired. Open the An cha app and tap “Verify with Telegram” again.');
    } else await say('Hello from An cha 安茶! Order in our app: ' + new URL(request.url).origin);
    return json({ ok: true });
  }
  if (text.startsWith('/link')) {
    const code = text.split(/\s+/)[1] || '';
    const saved = J(await getSetting(env, 'tg_link_code'));
    if (saved && /^\d{6}$/.test(code) && sameText(code, saved.code) && Date.parse(saved.expires) > Date.now()) {
      await setSetting(env, 'tg_chat_' + saved.purpose, chat);
      await delSetting(env, 'tg_link_code');
      const m = await one(env, `select id from merchants order by created_at limit 1`);
      if (m) await audit(env, m.id, 'telegram:' + (from.username || from.id), 'link telegram chat', saved.purpose, msg.chat.title || msg.chat.type);
      await say(saved.purpose === 'counter' ? '✅ Linked. New orders, failed deliveries and auto-cancelled orders will be posted here.' : '✅ Linked. Complaints, cash differences and system alerts will be sent here.');
    } else await say('This code is wrong or expired. Create a new one in An cha admin → Telegram.');
    return json({ ok: true });
  }
  return json({ ok: true });
}

async function telegramAdmin(request, env, url, parts, staff) {
  const m = request.method, step = parts[2];
  if (m === 'GET' && !step) {
    const [bot, counter, owner] = await Promise.all(['tg_bot_username', 'tg_chat_counter', 'tg_chat_owner'].map((k) => getSetting(env, k)));
    return json({ token_set: !!env.TELEGRAM_BOT_TOKEN, webhook_secret_set: !!env.TELEGRAM_WEBHOOK_SECRET, bot, counter_linked: !!counter, owner_linked: !!owner });
  }
  if (staff.role !== 'owner') return fail(403, 'forbidden');
  if (!env.TELEGRAM_BOT_TOKEN) return fail(400, 'telegram_token_missing');
  if (m === 'POST' && step === 'setup') {
    const me = await tg(env, 'getMe');
    if (!me || !me.ok) return fail(400, 'telegram_token_invalid');
    await setSetting(env, 'tg_bot_username', me.result.username);
    const hook = await tg(env, 'setWebhook', { url: new URL(request.url).origin + '/api/telegram/webhook', secret_token: env.TELEGRAM_WEBHOOK_SECRET,
      allowed_updates: ['message'], drop_pending_updates: true });
    if (!hook || !hook.ok) return fail(400, 'telegram_webhook_failed');
    await tg(env, 'setMyCommands', { commands: [{ command: 'start', description: 'Verify your phone for An cha' }] });
    return json({ bot: me.result.username });
  }
  if (m === 'POST' && step === 'link') {
    const b = await readJson(request);
    if (!b || !['counter', 'owner'].includes(b.purpose)) return fail(400, 'bad_input');
    const code = String(crypto.getRandomValues(new Uint32Array(1))[0] % 1000000).padStart(6, '0');
    await setSetting(env, 'tg_link_code', JSON.stringify({ code, purpose: b.purpose, expires: new Date(Date.now() + 15 * 60000).toISOString() }));
    return json({ code, bot: await getSetting(env, 'tg_bot_username') });
  }
  if (m === 'POST' && step === 'test') {
    const b = await readJson(request);
    if (!b || !['counter', 'owner'].includes(b.purpose)) return fail(400, 'bad_input');
    if (!(await getSetting(env, 'tg_chat_' + b.purpose))) return fail(400, 'telegram_not_linked');
    await notify(env, b.purpose, b.purpose === 'counter' ? '🔔 Test from An cha admin: new orders will appear like this.' : '🔔 Test from An cha admin: alerts will appear like this.');
    return json({ ok: true });
  }
  if (m === 'POST' && step === 'unlink') {
    const b = await readJson(request);
    if (!b || !['counter', 'owner'].includes(b.purpose)) return fail(400, 'bad_input');
    await delSetting(env, 'tg_chat_' + b.purpose);
    return json({ ok: true });
  }
  return fail(404, 'no_route');
}

// ---------- staff sign-in with email + password ----------
const staffCookie = (token, maxAge) => `${STAFF_COOKIE}=${token}; Path=/api; HttpOnly; Secure; SameSite=Strict; Max-Age=${maxAge}`;
export function newStaffPassword() {             // 12 characters, no look-alikes (0/O, 1/l/I)
  const abc = 'abcdefghjkmnpqrstuvwxyzABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  return [...crypto.getRandomValues(new Uint8Array(12))].map((b) => abc[b % abc.length]).join('');
}
const passwordOk = (p, email) => typeof p === 'string' && p.length >= 10 && p.length <= 200 && p.toLowerCase() !== String(email || '').toLowerCase();
async function staffRoute(request, env, url, parts) {
  const m = request.method, what = parts[1];
  if (m === 'POST' && what === 'login') {
    if (await limited(env.RL_LOGIN, 'slogin:' + clientIp(request))) return slowDown();
    const b = await readJson(request); if (!b) return fail(400, 'bad_json');
    const email = String(b.email || '').trim().toLowerCase(), pass = String(b.password || '');
    const s = email && await one(env, `select * from staff where email = ? and is_active = 1`, email);
    if (!s || !s.pass_hash) { await pinHash(pass || 'x', '00'.repeat(16)); return fail(401, 'bad_login'); }   // same work either way
    if (s.locked_until && s.locked_until > now()) return json({ error: 'locked', until: s.locked_until }, 429);
    if ((await pinHash(pass, s.pass_salt)) !== s.pass_hash) {
      const tries = s.failed_attempts + 1;
      if (tries >= STAFF_MAX_TRIES) await exec(env, `update staff set failed_attempts = 0, locked_until = ? where id = ?`, new Date(Date.now() + 15 * 60000).toISOString(), s.id);
      else await exec(env, `update staff set failed_attempts = ? where id = ?`, tries, s.id);
      await audit(env, s.merchant_id, email, 'sign-in failed', null, 'from ' + clientIp(request));
      return json({ error: 'bad_login', tries_left: Math.max(0, STAFF_MAX_TRIES - tries) }, 401);
    }
    const token = randHex(32);
    await env.DB.batch([
      env.DB.prepare(`update staff set failed_attempts = 0, locked_until = null where id = ?`).bind(s.id),
      env.DB.prepare(`delete from staff_sessions where staff_id = ? and expires_at <= ?`).bind(s.id, now()),
      env.DB.prepare(`insert into staff_sessions (token_hash, staff_id, expires_at) values (?, ?, ?)`).bind(await sha256Hex(token), s.id, new Date(Date.now() + STAFF_DAYS * 86400000).toISOString())
    ]);
    await audit(env, s.merchant_id, email, 'sign in', null, 'from ' + clientIp(request));
    return new Response(JSON.stringify({ email: s.email, role: s.role }), { status: 200, headers: { ...JSON_HEADERS, 'set-cookie': staffCookie(token, STAFF_DAYS * 86400) } });
  }
  if (m === 'POST' && what === 'logout') {
    const token = cookieValue(request, STAFF_COOKIE);
    if (token) await exec(env, `delete from staff_sessions where token_hash = ?`, await sha256Hex(token));
    return new Response('{"ok":true}', { headers: { ...JSON_HEADERS, 'set-cookie': staffCookie('', 0) } });
  }
  if (m === 'POST' && what === 'password') {
    const auth = await staffAuth(request, env);
    const s = auth.staff;
    if (!s) return fail(401, 'staff_login_required');
    const b = await readJson(request); if (!b) return fail(400, 'bad_json');
    // signed in by password: the current password is needed to change it (a left-open tablet cannot take over the account)
    if (auth.via === 'password' && s.pass_hash && (await pinHash(String(b.current || ''), s.pass_salt)) !== s.pass_hash) return fail(400, 'wrong_password');
    if (!passwordOk(b.password, s.email)) return fail(400, 'weak_password');
    const salt = randHex(16), token = cookieValue(request, STAFF_COOKIE);
    await env.DB.batch([
      env.DB.prepare(`update staff set pass_salt = ?, pass_hash = ?, password_set_at = ?, failed_attempts = 0, locked_until = null where id = ?`).bind(salt, await pinHash(b.password, salt), now(), s.id),
      // every other signed-in device has to sign in again
      env.DB.prepare(`delete from staff_sessions where staff_id = ? and token_hash <> ?`).bind(s.id, token ? await sha256Hex(token) : '')
    ]);
    await audit(env, s.merchant_id, s.email, 'set own password', null, null);
    return json({ ok: true });
  }
  return fail(404, 'no_route');
}

// ---------- router ----------
// Any 5xx is reported to the owner on Telegram (at most one alert per 10 minutes).
export async function handleApi(request, env, ctx) {
  const res = await routeApi(request, env, ctx);
  if (res.status >= 500 && env.TELEGRAM_BOT_TOKEN) {
    const u = new URL(request.url);
    await bg(ctx, alertOwner(env, `API error ${res.status} on ${request.method} ${u.pathname}`));
  }
  return res;
}
async function routeApi(request, env, ctx) {
  const url = new URL(request.url);
  const parts = url.pathname.replace(/^\/api\/?/, '').split('/').filter(Boolean);
  const m = request.method;
  try {
    const ip = clientIp(request);
    // Many customers in Cambodia share one mobile IP (carrier NAT), so normal use is not counted.
    // Counted: guessable endpoints (promo codes, quotes) and failed order lookups (someone probing codes or tokens).
    if (m === 'GET' && ['promo', 'delivery'].includes(parts[0]) && await limited(env.RL_PUBLIC, 'pub:' + ip)) return slowDown();
    if (m === 'GET' && parts[0] === 'health') {
      const t0 = Date.now(); await one(env, `select 1 x`);
      // colo = Cloudflare data centre that ran this request (helps explain latency to the database)
      return json({ ok: true, db_ms: Date.now() - t0, colo: (request.cf && request.cf.colo) || null, time: now() });
    }
    if (m === 'POST' && parts[0] === 'orders' && parts.length === 3) {
      const res = await customerAction(request, env, url, parts[1], parts[2], ctx);
      if (res.status === 404 && await limited(env.RL_PROBE, 'probe:' + ip)) return slowDown();
      return res;
    }
    if (m === 'POST' && parts[0] === 'telegram' && parts[1] === 'webhook') return await telegramWebhook(request, env);
    if (parts[0] === 'auth' && parts[1] === 'telegram') {
      if (parts[2] === 'start' && await limited(env.RL_PUBLIC, 'pub:' + ip)) return slowDown();
      const res = await telegramAuth(request, env, url, parts);
      if (res.status === 404 && await limited(env.RL_PROBE, 'probe:' + ip)) return slowDown();
      return res;
    }
    const isOrderRead = (m === 'GET' && (parts[0] === 'orders' || parts[0] === 'points')) || parts[0] === 'me';
    if (isOrderRead) {
      const res = parts[0] === 'points' ? await myPoints(env, url) : parts[0] === 'me' ? await meRoute(request, env, url, parts)
        : parts.length === 3 && parts[2] === 'reorder' ? await reorderItems(env, parts[1], url) : parts.length === 2 ? await trackOrder(env, parts[1], url) : fail(404, 'no_route');
      if (res.status === 404 && await limited(env.RL_PROBE, 'probe:' + ip)) return slowDown();
      return res;
    }
    if (m === 'GET' && parts[0] === 'menu') return await getMenu(env, url);
    if (m === 'POST' && parts[0] === 'orders' && parts.length === 1) {
      if (await limited(env.RL_ORDER, 'order:' + ip)) return slowDown();
      return await placeOrder(request, env, ctx);
    }
    if (m === 'GET' && parts[0] === 'promo') return await checkPromo(env, url);
    if (m === 'GET' && parts[0] === 'delivery' && parts[1] === 'quote') return await quoteRoute(env, url);
    if (m === 'GET' && parts[0] === 'geo' && parts[1] === 'reverse') {
      if (await limited(env.RL_GEO, 'geo:' + ip)) return slowDown();
      return await reverseGeo(url);
    }
    if (parts[0] === 'rider') return await riderRoute(request, env, url, parts, ctx);
    if (parts[0] === 'staff') return await staffRoute(request, env, url, parts);
    if (parts[0] === 'store') return await storeRoute(request, env, url, parts, ctx);
    if (parts[0] === 'admin') return await adminRoute(request, env, url, parts);
    return fail(404, 'no_route');
  } catch (err) {
    return dbError(err);
  }
}
