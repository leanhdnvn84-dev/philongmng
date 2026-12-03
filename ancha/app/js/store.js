// Counter screen for baristas. Sign-in is done by Cloudflare Access before this page loads.
import { money, tr, esc, timeOf, friendlyError, loadShop, soldFor, storeMe, storeOrders, storeStats, storePause, storeSetStatus, storeSoldOut,
  storeRiders, storeAssign, storeConfirmDelivered, storeShifts, storeConfirmShift, storeDayClose, kmBetween, staffLogin, staffLogout } from './api.js';
import { MERCHANT_SLUG } from './config.js';

// An order can mix brands (An cha + An Tian): then every line says which kitchen station it belongs to.
const manyBrands = (o) => new Set((o.order_items || []).map((i) => i.brand && i.brand.en).filter(Boolean)).size > 1;
const $app = document.getElementById('app');
const $layer = document.getElementById('layer');
const S = { me: null, branch: null, shop: null, orders: [], stats: null, sold: new Set(), soldOpt: new Set(), sound: false, seen: new Set(), loaded: false, drawer: false, confirm: null,
  riders: [], shifts: [], reassign: null, day: null, wake: null };
const COLS = [['New', 'var(--danger)', ['placed']], ['Making', 'var(--warn)', ['accepted', 'preparing']], ['Ready', 'var(--ok)', ['ready']], ['On the way', 'var(--gold)', ['out_for_delivery', 'delivery_failed']]];
const FAIL = { not_answering: 'customer not answering', wrong_address: 'wrong address', customer_cancelled: 'customer cancelled', damaged: 'drinks damaged', other: 'other problem' };
const NEXT = { placed: ['Accept', 'accepted'], accepted: ['Start making', 'preparing'], preparing: ['Mark ready', 'ready'], ready: ['Picked up', 'completed'] };
const minutes = (iso) => Math.max(0, Math.floor((Date.now() - new Date(iso).getTime()) / 60000));

// bell: Web Audio needs one tap to unlock (browser rule)
let ctx = null;
function beep() {
  if (!S.sound) return;
  try {
    ctx = ctx || new (window.AudioContext || window.webkitAudioContext)();
    [0, 0.25].forEach((t) => { const o = ctx.createOscillator(); const g = ctx.createGain(); o.frequency.value = 880; o.connect(g); g.connect(ctx.destination);
      g.gain.setValueAtTime(0.0001, ctx.currentTime + t); g.gain.exponentialRampToValueAtTime(0.4, ctx.currentTime + t + 0.02); g.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + t + 0.2);
      o.start(ctx.currentTime + t); o.stop(ctx.currentTime + t + 0.22); });
  } catch (e) { /* no audio */ }
}
function toast(msg) { const el = document.createElement('div'); el.className = 'toast'; el.setAttribute('role', 'alert'); el.textContent = msg; document.body.appendChild(el); setTimeout(() => el.remove(), 3500); }

async function loadOrders() {
  const [orders, stats, riders] = await Promise.all([storeOrders(S.branch.id), storeStats(S.branch.id), storeRiders(S.branch.id)]);
  S.riders = riders;
  const fresh = S.loaded && orders.some((o) => o.status === 'placed' && !S.seen.has(o.id));
  orders.forEach((o) => S.seen.add(o.id));
  S.orders = orders; S.stats = stats; S.loaded = true;
  if (fresh) beep();
}
async function loadStock() { S.shop = await loadShop(MERCHANT_SLUG); const s = soldFor(S.shop, S.branch.id); S.sold = s.products; S.soldOpt = s.options; }
setInterval(async () => { if (!S.branch) return; try { await loadOrders(); if (!S.drawer && !document.activeElement.matches('input')) renderBoard(); } catch (e) { /* try again in 10 s */ } }, 10000);
setInterval(() => { if (S.branch && S.orders.some((o) => o.status === 'placed')) beep(); }, 15000);
setInterval(() => { const c = document.getElementById('clock'); if (c) c.textContent = timeOf(new Date().toISOString()); }, 20000);

// Suggested rider: fewest orders in hand, then closest to the shop (position from the last 10 minutes).
function rankRiders() {
  const b = S.shop && S.shop.branches.find((x) => x.id === S.branch.id);
  const shop = b && b.delivery && b.delivery.lat != null ? b.delivery : null;
  return S.riders.filter((r) => r.on_shift).map((r) => {
    const fresh = r.lat != null && r.seen_at && Date.now() - Date.parse(r.seen_at) < 600000;
    return { ...r, km: shop && fresh ? Math.round(kmBetween(shop, r) * 10) / 10 : null };
  }).sort((a, c) => a.active - c.active || (a.km ?? 99) - (c.km ?? 99));
}
function riderPicker(o) {
  const on = rankRiders();
  if (!on.length) return '<div class="knote">No rider on shift. Ask a rider to start a shift in the rider app.</div>';
  return `<div class="riders"><span class="muted small">Give to rider</span>${on.map((r, i) => `<button class="btn line sm" data-assign="${esc(o.id)}" data-rider="${esc(r.id)}"><b>${esc(r.name)}${i === 0 ? ' <span class="pill ok">suggested</span>' : ''}</b><span class="muted small">${r.active ? r.active + ' order(s)' : 'free'}${r.km != null ? ' · ' + r.km + ' km away' : ''}</span></button>`).join('')}</div>`;
}
function deliveryBits(o) {
  const ask = S.confirm === o.id;
  const head = `<div class="dl"><b>${esc(o.delivery_address || '')}</b>${o.delivery_note ? `<span class="muted small">“${esc(o.delivery_note)}”</span>` : ''}</div>`;
  if (['accepted', 'preparing', 'ready'].includes(o.status)) {
    if (o.rider_id && S.reassign !== o.id) return head + `<div class="spread"><span class="pill gold">${esc(o.rider_name)} · ${o.status === 'ready' ? 'coming to pick up' : 'assigned'}</span><button class="btn ghost sm" data-reassign="${esc(o.id)}">Change</button></div>
      <span class="small ${o.rider_seen_at ? 'muted' : 'seen-no'}">${o.rider_seen_at ? '✓ Rider has seen it' : 'Rider has not opened it yet' + (minutes(o.assigned_at) >= 2 ? ' · call ' + esc(o.rider_phone || '') : '')}</span>`;
    return head + riderPicker(o);
  }
  if (o.status === 'out_for_delivery') {
    const m = minutes(o.picked_up_at);
    const lost = o.signal_lost_s ? Math.round(o.signal_lost_s / 60) : 0;
    return head + `<div class="spread"><span class="pill gold">${esc(o.rider_name || '')}</span><span class="age ${m >= 40 ? 'late' : ''}">picked up ${m ? m + ' min ago' : 'just now'}</span></div>
      ${lost ? `<div class="lost">No position for ${lost} min · call ${esc(o.rider_name || 'the rider')}: <b class="num">${esc(o.rider_phone || '')}</b></div>` : ''}
      ${o.delivery_code_attempts >= 5 ? '<div class="knote">Too many wrong codes. Call the customer, then confirm here.</div>' : ''}
      <button class="btn ghost sm" data-confirmdel="${esc(o.id)}">${ask ? 'Tap again: delivered without the code' : 'Confirm delivered (no code)'}</button>`;
  }
  if (o.status === 'delivery_failed') {
    return head + `<div class="lost">Not delivered: ${esc(FAIL[o.fail_reason] || o.fail_reason || '')}${o.rider_name ? ' · ' + esc(o.rider_name) : ''}. Bring the drinks back, call the customer.</div>
      <div class="row"><button class="btn danger sm" data-rej="${esc(o.id)}">${ask ? 'Tap again to cancel' : 'Cancel order'}</button><button class="btn sm grow" data-mv="${esc(o.id)}" data-to="ready">Send again</button></div>`;
  }
  return head;
}
function ticket(o) {
  const del = o.mode === 'delivery';
  const m = minutes(o.created_at);
  const late = (o.status === 'placed' && m >= 5) || (m >= 15 && !['out_for_delivery', 'delivery_failed'].includes(o.status));
  let [label, next] = NEXT[o.status] || [];
  if (del && o.status === 'ready') label = null;           // the rider takes it; the code closes it
  const cls = o.status === 'placed' ? 'new' : o.status === 'ready' ? 'rd' : ['out_for_delivery', 'delivery_failed'].includes(o.status) ? 'otw' : 'mk';
  const askReject = S.confirm === o.id;
  return `<article class="ticket ${cls} ${del ? 'del' : ''}">
    <div class="spread"><b class="num" style="font-size:17px">${esc(o.code)}</b><span class="age ${late ? 'late' : ''}">${m ? m + ' min' : 'just now'}</span></div>
    <div class="row" style="flex-wrap:wrap;gap:6px">${del ? `<span class="pill gold num">Delivery${o.delivery_km ? ' · ' + o.delivery_km + ' km' : ''}</span><span class="pill ok">Rider collects ${money(o.total_cents)}</span>` : `<span class="pill gold num">Code ${esc(o.pickup_code)}</span><span class="pill ok">${o.payment_method === 'cash' ? 'Pay ' + money(o.total_cents) + ' at counter' : 'Paid online'}</span>`}${o.scheduled_at ? `<span class="pill warn num">Pick up ${esc(timeOf(o.scheduled_at))}</span>` : ''}${o.status === 'preparing' ? '<span class="pill warn">Making</span>' : ''}</div>
    ${(o.order_items || []).map((it) => `<div class="ti"><b>${it.qty}× ${esc(tr(it.name_snapshot))}${it.brand && manyBrands(o) ? ` <span class="pill">${esc(tr(it.brand))}</span>` : ''}</b><span>${esc((it.options_snapshot || []).map((x) => (x.option && x.option.code ? `${tr(x.group)} ${x.option.code}` : tr(x.option))).join(' · '))}${it.note ? ` · “${esc(it.note)}”` : ''}</span></div>`).join('')}
    ${o.note ? `<div class="knote">Note: ${esc(o.note)}</div>` : ''}
    <span class="muted small">${esc(o.contact_name)} · <span class="num">${esc(o.contact_phone)}</span></span>
    ${del ? deliveryBits(o) : ''}
    ${['accepted', 'preparing', 'ready'].includes(o.status) ? `<button class="btn ghost sm" data-print="${esc(o.id)}">Print cup labels</button>` : ''}
    <div class="row">${['placed', 'accepted'].includes(o.status) ? `<button class="btn danger sm" data-rej="${esc(o.id)}">${askReject ? 'Tap again to reject' : 'Reject'}</button>` : ''}${label ? `<button class="btn sm grow" data-mv="${esc(o.id)}" data-to="${next}">${label}</button>` : ''}</div>
  </article>`;
}
function renderBoard() {
  const st = S.stats || {};
  const waiting = S.orders.filter((o) => o.status === 'placed').length;
  const branches = S.me.branches;
  $app.innerHTML = `<div class="k-app"><header class="k-head"><img class="mark" src="/icons/logo-mark.webp" alt="">
      <div class="title grow">${branches.length > 1 ? `<select class="inp" id="branchSel" aria-label="Store" style="min-height:38px;max-width:260px">${branches.map((b) => `<option value="${esc(b.id)}" ${b.id === S.branch.id ? 'selected' : ''}>${esc(b.name)}</option>`).join('')}</select>` : `<b>${esc(S.branch.name)}</b>`}<small>Signed in as ${esc(S.me.email)}</small></div>
      <span class="clock" id="clock">${timeOf(new Date().toISOString())}</span>
      <button class="btn sm ${S.sound ? 'ghost' : 'danger'}" data-act="sound">${S.sound ? 'Sound on' : 'Tap to turn on sound'}</button>
      <button class="btn sm line" data-act="stock">Sold out (${S.sold.size + S.soldOpt.size})</button>
      <button class="btn sm line" data-act="riders">Riders & cash${S.shifts.filter((x) => !x.confirmed_at).length ? ` (${S.shifts.filter((x) => !x.confirmed_at).length} to check)` : ''}</button>
      <button class="btn sm ${st.accepting === false ? 'gold' : 'line'}" data-act="pause">${st.accepting === false ? 'Resume orders' : 'Pause new orders'}</button>
      <button class="btn sm line" data-act="logout">Log out</button></header>
    <div class="k-stats"><div><strong>${st.waiting ?? waiting}</strong><small>waiting to accept</small></div><div><strong>${st.open ?? S.orders.length}</strong><small>open orders</small></div><div><strong class="num">${st.avg_ready_minutes == null ? '—' : st.avg_ready_minutes + ' min'}</strong><small>avg. time to ready today</small></div><div><strong>${st.today ?? '—'}</strong><small>orders today</small></div>
      <div><strong>${st.on_the_way ?? 0}</strong><small>on the way</small></div><div><strong class="num">${st.riders_on_shift ?? 0}/${st.riders_total ?? 0}</strong><small>riders on shift</small></div><div><strong class="num">${money(st.cash_with_riders_cents || 0)}</strong><small>cash with riders</small></div></div>
    ${st.accepting === false ? '<div class="paused">New orders are paused. Customers see the shop as closed.</div>' : ''}
    ${waiting ? `<div class="alarm">${waiting} new order(s) · accept within 5 minutes</div>` : ''}
    ${!S.sound ? '<div class="err" style="border-radius:0">Sound is off. Tap the red button once so the bell can ring for new orders.</div>' : ''}
    <div class="board">${COLS.map(([title, color, sts]) => { const list = S.orders.filter((o) => sts.includes(o.status)); return `<section class="k-col"><h2><span class="sw" style="background:${color}"></span>${title}<span class="n num">${list.length}</span></h2>${list.length ? list.map(ticket).join('') : '<p class="empty" style="padding:18px 0">Nothing here</p>'}</section>`; }).join('')}</div></div>`;
  $layer.innerHTML = S.drawer === 'riders' ? ridersDrawer() : S.drawer ? drawer() : '';
}
// One label per cup: order code, name, drink, options, note. Sized for 58 mm thermal paper (see @media print).
function printLabels(o) {
  const cups = [];
  for (const it of o.order_items || []) for (let i = 0; i < it.qty; i++) cups.push(it);
  const opt = (it) => (it.options_snapshot || []).map((x) => (x.option && x.option.code ? `${tr(x.group)} ${x.option.code}` : tr(x.option))).join(' · ');
  document.getElementById('print').innerHTML = cups.map((it, i) => `<section class="label"><div class="lh"><b>${esc(o.code.slice(-4))}</b><span>${i + 1}/${cups.length}</span></div>
    <b class="ln">${esc(tr(it.name_snapshot))}</b>${it.brand && manyBrands(o) ? `<div>${esc(tr(it.brand))}</div>` : ''}<div>${esc(opt(it))}</div>${it.note ? `<div>“${esc(it.note)}”</div>` : ''}
    <div class="lf">${esc(o.contact_name)} · ${o.mode === 'delivery' ? 'DELIVERY' : 'PICK UP ' + esc(o.pickup_code)}</div></section>`).join('');
  window.print();
}
// The counter tablet stays awake while this page is open (browsers allow it after a tap).
async function keepAwake() { try { if ('wakeLock' in navigator && !S.wake && document.visibilityState === 'visible') { S.wake = await navigator.wakeLock.request('screen'); S.wake.addEventListener('release', () => { S.wake = null; }); } } catch (e) { /* not allowed */ } }
document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible' && S.sound) keepAwake(); });
function dayCloseHtml() {
  const d = S.day; if (!d) return '<p class="muted">Loading today…</p>';
  if (d.closed) { const diff = d.closed.counted_cents - d.closed.expected_cents; return `<div class="card" style="padding:12px"><b>Today is closed</b><span class="small">Expected ${money(d.closed.expected_cents)} · counted ${money(d.closed.counted_cents)} · <span class="pill ${diff ? 'red' : 'ok'}">${diff ? (diff > 0 ? '+' : '−') + money(Math.abs(diff)) : 'exact'}</span></span><span class="muted small">by ${esc(d.closed.closed_by)} at ${esc(timeOf(d.closed.closed_at))}</span></div>`; }
  return `<form class="card stack" id="dayclose" style="padding:12px">
    <div class="spread small"><span>Pick-up orders paid in cash (${d.pickup_orders})</span><b class="num">${money(d.pickup_cash_cents)}</b></div>
    <div class="spread small"><span>Cash handed in by riders (${d.rider_shifts} shift${d.rider_shifts === 1 ? '' : 's'})</span><b class="num">${money(d.rider_cash_cents)}</b></div>
    <div class="spread small"><span>Refunds paid out</span><b class="num">−${money(d.refunds_cents)}</b></div>
    <div class="spread"><b>Should be in the drawer</b><b class="num">${money(d.expected_cents)}</b></div>
    ${d.riders_not_handed_in ? `<div class="knote">${d.riders_not_handed_in} rider shift(s) not handed in yet. Check them above first.</div>` : ''}
    <label class="field">Cash counted ($)<input class="inp num" name="counted" inputmode="decimal" required></label>
    <label class="field">Note (if different)<input class="inp" name="note" maxlength="200"></label>
    <button class="btn">Close the day</button><span class="muted small">Online orders only. Walk-in sales on the till are not included.</span></form>`;
}
function ridersDrawer() {
  const pending = S.shifts.filter((x) => !x.confirmed_at), done = S.shifts.filter((x) => x.confirmed_at);
  return `<div class="drawer" data-close><aside aria-label="Riders and cash"><div class="spread"><h2 style="margin:0">Riders & cash</h2><button class="iconbtn" data-act="stock-close" aria-label="Close">✕</button></div>
    <b>Riders</b>${S.riders.length ? S.riders.map((r) => `<div class="spread card" style="padding:10px"><span><b>${esc(r.name)}</b><br><span class="muted small num">${esc(r.phone)}</span></span>
      <span style="text-align:right">${r.on_shift ? `<span class="pill ok">On shift since ${esc(timeOf(r.started_at))}</span><br><span class="small">holds <b class="num">${money(r.cash_held_cents)}</b> · ${r.active} order(s)</span>` : '<span class="pill">Off shift</span>'}</span></div>`).join('') : '<p class="muted">No riders yet. The owner adds riders in Admin → Người giao.</p>'}
    <b>Cash to check</b>${pending.length ? pending.map((s) => `<form class="card stack" data-shift="${esc(s.id)}" style="padding:12px"><div class="spread"><b>${esc(s.rider_name)}</b><span class="muted small">${esc(timeOf(s.started_at))}–${esc(timeOf(s.ended_at))} · ${s.delivered} delivered${s.failed ? ' · ' + s.failed + ' failed' : ''}</span></div>
      <div class="spread"><span>Should hand in</span><b class="num">${money(s.cash_expected_cents)}</b></div>
      <label class="field">Cash received ($)<input class="inp num" name="got" inputmode="decimal" required value="${(s.cash_expected_cents / 100).toFixed(2)}"></label>
      <label class="field">Note (if different)<input class="inp" name="note" maxlength="200"></label><button class="btn">Confirm cash received</button></form>`).join('') : '<p class="muted">Nothing to check. Riders hand in cash when they end their shift.</p>'}
    <b>End of day</b>${dayCloseHtml()}
    ${done.length ? `<b>Checked today</b>${done.map((s) => { const diff = (s.cash_received_cents || 0) - (s.cash_expected_cents || 0); return `<div class="spread small"><span>${esc(s.rider_name)} · ${money(s.cash_received_cents)}</span><span class="${diff ? 'pill red' : 'pill ok'} num">${diff ? (diff > 0 ? '+' : '−') + money(Math.abs(diff)) : 'exact'}</span></div>`; }).join('')}` : ''}
  </aside></div>`;
}
function drawer() {
  const row = (kind, id, name, image, on) => `<div class="togrow"><img src="${esc(image || '/icons/logo-mark.webp')}" alt="" loading="lazy"><span>${esc(name)}</span><button class="tg danger" role="switch" aria-checked="${on}" data-kind="${kind}" data-id="${esc(id)}" aria-label="Sold out: ${esc(name)}"></button></div>`;
  const opts = []; const seen = new Set();
  for (const gs of Object.values(S.shop.groupsByProduct)) for (const g of gs) if (g.kind === 'multi') for (const o of g.options) if (!seen.has(o.id)) { seen.add(o.id); opts.push(o); }
  return `<div class="drawer" data-close><aside aria-label="Sold out today"><div class="spread"><h2 style="margin:0">Sold out today</h2><button class="iconbtn" data-act="stock-close" aria-label="Close">✕</button></div>
    <p class="muted" style="margin:0">Red = customers cannot order it at this store. Turn it off when it is back.</p>
    <b>Drinks</b>${S.shop.products.map((p) => row('product', p.id, tr(p.name), p.image, S.sold.has(p.id))).join('')}
    <b>Toppings</b>${opts.map((o) => row('option', o.id, tr(o.name), o.image, S.soldOpt.has(o.id))).join('')}
  </aside></div>`;
}
function renderSignIn(msg) {
  $app.innerHTML = `<form class="card signin stack" id="loginform"><img class="mark" src="/icons/logo-mark.webp" alt="" style="width:56px;height:56px"><h1 style="margin:0;font-family:var(--font-display)">Sign in to the counter</h1>
    <label class="field">Email<input class="inp" id="lemail" type="email" autocomplete="username" required></label>
    <label class="field">Password<input class="inp" id="lpass" type="password" autocomplete="current-password" required></label>
    ${msg ? `<div class="err" role="alert">${esc(msg)}</div>` : ''}<button class="btn block">Sign in</button>
    <span class="muted small">Forgot your password? Ask the owner to make a temporary one. You stay signed in on this tablet for 30 days.</span></form>`;
}
document.addEventListener('submit', async (e) => {
  if (e.target.id !== 'loginform') return;
  e.preventDefault(); e.stopImmediatePropagation();
  e.target.querySelector('button').disabled = true;
  try { await staffLogin(document.getElementById('lemail').value, document.getElementById('lpass').value); location.reload(); }
  catch (err) { renderSignIn(err.key === 'bad_login' ? 'Email or password is wrong.' : friendlyError(err)); }
}, true);

document.addEventListener('click', async (e) => {
  const t = e.target.closest('button, [data-close]'); if (!t) return;
  if (t.hasAttribute('data-close') && e.target === t) { S.drawer = false; return renderBoard(); }
  const d = t.dataset;
  try {
    if (d.mv) { t.disabled = true; await storeSetStatus(d.mv, d.to); await loadOrders(); return renderBoard(); }
    const twoTap = (id) => { if (S.confirm === id) { S.confirm = null; return true; } S.confirm = id; renderBoard(); setTimeout(() => { if (S.confirm === id) { S.confirm = null; renderBoard(); } }, 4000); return false; };
    if (d.rej) {
      if (!twoTap(d.rej)) return;
      const o = S.orders.find((x) => x.id === d.rej);
      await storeSetStatus(d.rej, 'cancelled', o && o.status === 'delivery_failed' ? 'Delivery failed: ' + (FAIL[o.fail_reason] || '') : 'Rejected by the shop'); await loadOrders(); return renderBoard();
    }
    if (d.assign) { t.disabled = true; await storeAssign(d.assign, d.rider); S.reassign = null; await loadOrders(); toast('Given to rider'); return renderBoard(); }
    if (d.reassign) { S.reassign = d.reassign; return renderBoard(); }
    if (d.confirmdel) { if (!twoTap(d.confirmdel)) return; await storeConfirmDelivered(d.confirmdel, 'confirmed at the counter'); await loadOrders(); toast('Marked delivered'); return renderBoard(); }
    if (d.act === 'riders') { S.shifts = await storeShifts(S.branch.id); S.riders = await storeRiders(S.branch.id); S.day = await storeDayClose(S.branch.id).catch(() => null); S.drawer = 'riders'; return renderBoard(); }
    if (d.print) { const o = S.orders.find((x) => x.id === d.print); if (o) printLabels(o); return; }
    if (d.kind) {
      const set = d.kind === 'product' ? S.sold : S.soldOpt; const on = !set.has(d.id);
      await storeSoldOut({ branch_id: S.branch.id, sold_out: on, [d.kind === 'product' ? 'product_id' : 'option_id']: d.id });
      if (on) set.add(d.id); else set.delete(d.id);
      return renderBoard();
    }
    if (d.act === 'logout') { await staffLogout().catch(() => {}); location.reload(); return; }
    if (d.act === 'sound') { S.sound = !S.sound; beep(); if (S.sound) keepAwake(); return renderBoard(); }
    if (d.act === 'stock') { await loadStock(); S.drawer = true; return renderBoard(); }
    if (d.act === 'stock-close') { S.drawer = false; return renderBoard(); }
    if (d.act === 'pause') { const accepting = S.stats && S.stats.accepting === false; await storePause(S.branch.id, accepting); await loadOrders(); toast(accepting ? 'Taking orders again' : 'New orders paused'); return renderBoard(); }
  } catch (err) { if (err.key === 'access_redirect') return renderSignIn(); toast(friendlyError(err)); try { await loadOrders(); renderBoard(); } catch (e2) { /* keep board */ } }
});
document.addEventListener('submit', async (e) => {
  if (e.target.id === 'dayclose') {
    e.preventDefault();
    const counted = Math.round(Number(String(e.target.elements.counted.value).replace(',', '.')) * 100);
    if (!Number.isFinite(counted) || counted < 0) { toast('Enter the counted cash in dollars, e.g. 120.50'); return; }
    try { const r = await storeDayClose(S.branch.id, { counted_cents: counted, note: e.target.elements.note.value.trim() || null }); toast(r.difference_cents ? `Day closed. Difference ${r.difference_cents > 0 ? '+' : '−'}${money(Math.abs(r.difference_cents))}` : 'Day closed. Cash is exact.'); S.day = await storeDayClose(S.branch.id); renderBoard(); }
    catch (err) { toast(friendlyError(err)); }
    return;
  }
  const f = e.target.closest('form[data-shift]'); if (!f) return;
  e.preventDefault();
  const got = Math.round(Number(String(f.elements.got.value).replace(',', '.')) * 100);
  if (!Number.isFinite(got) || got < 0) { toast('Enter the cash amount in dollars, e.g. 41.50'); return; }
  try {
    const r = await storeConfirmShift(f.dataset.shift, got, f.elements.note.value.trim() || null);
    toast(r.difference_cents ? `Saved. Difference ${r.difference_cents > 0 ? '+' : '−'}${money(Math.abs(r.difference_cents))}` : 'Saved. Cash is exact.');
    S.shifts = await storeShifts(S.branch.id); await loadOrders(); renderBoard();
  } catch (err) { toast(friendlyError(err)); }
});
document.addEventListener('change', async (e) => {
  if (e.target.id !== 'branchSel') return;
  S.branch = S.me.branches.find((b) => b.id === e.target.value); S.loaded = false; S.seen = new Set();
  await loadStock(); await loadOrders(); renderBoard();
});

async function boot() {
  S.me = await storeMe();
  if (!S.me.branches.length) { $app.innerHTML = `<div class="card signin"><h1 style="margin:0">No store to open</h1><p>You are signed in as <b>${esc(S.me.email)}</b>, but this account has no store set up. Ask the owner.</p></div>`; return; }
  S.branch = S.me.branches[0];
  await loadStock(); await loadOrders(); S.shifts = await storeShifts(S.branch.id).catch(() => []); renderBoard();
}
setInterval(async () => { if (S.branch) { try { S.shifts = await storeShifts(S.branch.id); } catch (e) { /* later */ } } }, 60000);
boot().catch((err) => {
  if (err.key === 'access_redirect' || err instanceof TypeError) return renderSignIn();
  $app.innerHTML = `<div class="card signin"><b>Could not load.</b><p class="muted">${esc(friendlyError(err))}</p><button class="btn" data-reload>Try again</button></div>`;
});
if ('serviceWorker' in navigator) window.addEventListener('load', () => navigator.serviceWorker.register('/sw.js').catch(() => {}));

// buttons that reload the page (no inline handlers: the page's CSP forbids them)
document.addEventListener('click', (e) => { if (e.target.closest('[data-reload]')) location.reload(); });
