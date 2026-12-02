// Rider app. Sign-in with phone + PIN (set by the owner); the session is an HttpOnly cookie for /api/rider.
// While an order is on the way, the phone's position is sent every ~10 s, only while this app is open.
import { money, fmtRiel, tr, esc, timeOf, friendlyError, riderLogin, riderLogout, riderMe, riderShift, riderAct, riderLocation, mapsDirections, store } from './api.js';
import { makeMap, icons, fit } from './map.js';

const $app = document.getElementById('app');
const S = { me: null, view: 'home', open: null, code: '', err: '', busy: false, confirmEnd: false,
  watch: null, lastSent: 0, lastPos: null, wake: null, hiddenAt: 0, backNote: false, geoDenied: false, seen: new Set(), loaded: false };
const SEND_EVERY_MS = 10000;
const REASONS = [['not_answering', 'Customer not answering', 'Call twice before choosing this.'], ['wrong_address', "Wrong address / can't find it", ''],
  ['customer_cancelled', 'Customer cancelled at the door', ''], ['damaged', 'Drinks damaged', ''], ['other', 'Other problem', '']];

function toast(msg) { const el = document.createElement('div'); el.className = 'toast'; el.setAttribute('role', 'status'); el.textContent = msg; document.body.appendChild(el); setTimeout(() => el.remove(), 3200); }
let actx = null;
function beep() {
  try {
    actx = actx || new (window.AudioContext || window.webkitAudioContext)();
    [0, 0.22, 0.44].forEach((t) => { const o = actx.createOscillator(), g = actx.createGain(); o.frequency.value = 988; o.connect(g); g.connect(actx.destination);
      g.gain.setValueAtTime(0.0001, actx.currentTime + t); g.gain.exponentialRampToValueAtTime(0.5, actx.currentTime + t + 0.02); g.gain.exponentialRampToValueAtTime(0.0001, actx.currentTime + t + 0.18);
      o.start(actx.currentTime + t); o.stop(actx.currentTime + t + 0.2); });
    if (navigator.vibrate) navigator.vibrate([200, 100, 200]);
  } catch (e) { /* no audio */ }
}
document.addEventListener('pointerdown', () => { try { actx = actx || new (window.AudioContext || window.webkitAudioContext)(); actx.resume(); } catch (e) { /* */ } }, { once: true });

const order = () => S.me && S.me.orders.find((o) => o.id === S.open);
const onTheWay = () => S.me ? S.me.orders.filter((o) => o.status === 'out_for_delivery') : [];
const telLink = (p) => `tel:${String(p || '').replace(/[^+\d]/g, '')}`;
const itemsHtml = (o) => (o.items || []).map((i) => `<div class="small">${i.qty} × ${esc(tr(i.name))}${i.options.length ? ` <span class="muted">· ${esc(i.options.map((x) => (x && x.code) || tr(x)).join(' · '))}</span>` : ''}</div>`).join('');
const STATUS = { accepted: ['Being made', 'warn'], preparing: ['Being made', 'warn'], ready: ['Ready at shop', 'ok'], out_for_delivery: ['On the way', 'gold'] };

// ---------------- data ----------------
async function load() {
  const me = await riderMe();
  const fresh = S.loaded && me.orders.some((o) => !S.seen.has(o.id));
  me.orders.forEach((o) => S.seen.add(o.id));
  S.me = me; S.loaded = true;
  if (fresh) { beep(); toast('New order for you'); }
  if (S.open && !order()) { S.open = null; S.view = 'home'; }
  syncTracking();
}
// an order given to this rider rings every 20 s until the rider taps "Got it" (or opens it)
setInterval(() => { if (S.me && S.me.orders.some((o) => !o.rider_seen_at && o.status !== 'out_for_delivery')) beep(); }, 20000);
async function markSeen(id) { const o = S.me && S.me.orders.find((x) => x.id === id); if (!o || o.rider_seen_at) return; try { await riderAct(id, 'seen'); o.rider_seen_at = new Date().toISOString(); } catch (e) { /* try again on next open */ } }
setInterval(async () => { if (!S.me || S.busy || ['keypad', 'fail'].includes(S.view)) return; try { await load(); render(); } catch (e) { if (e.key === 'not_signed_in') { S.me = null; render(); } } }, 15000);

// ---------------- location: only while carrying an order and the app is open ----------------
function syncTracking() {
  const need = onTheWay().length > 0;
  if (need && S.watch === null && navigator.geolocation) {
    S.watch = navigator.geolocation.watchPosition(onPos, (e) => { if (e.code === 1) { S.geoDenied = true; render(); } },
      { enableHighAccuracy: true, maximumAge: 5000, timeout: 20000 });
    keepAwake();
  }
  if (!need && S.watch !== null) { navigator.geolocation.clearWatch(S.watch); S.watch = null; releaseAwake(); }
}
function onPos(p) {
  S.geoDenied = false;
  const pos = { lat: p.coords.latitude, lng: p.coords.longitude, accuracy: p.coords.accuracy };
  S.lastPos = pos;
  moveMe();
  if (Date.now() - S.lastSent < SEND_EVERY_MS) return;
  S.lastSent = Date.now();
  riderLocation(pos).catch(() => { S.lastSent = 0; });
}
async function keepAwake() {
  try { if ('wakeLock' in navigator && document.visibilityState === 'visible' && !S.wake) { S.wake = await navigator.wakeLock.request('screen'); S.wake.addEventListener('release', () => { S.wake = null; }); } } catch (e) { /* not allowed */ }
}
function releaseAwake() { if (S.wake) { S.wake.release().catch(() => {}); S.wake = null; } }
document.addEventListener('visibilitychange', () => {
  if (document.visibilityState === 'hidden') { S.hiddenAt = Date.now(); return; }
  // back in the app: if a delivery was running while away, remind how to keep the customer's map live
  if (onTheWay().length && S.hiddenAt && Date.now() - S.hiddenAt > 20000) { S.backNote = true; }
  S.hiddenAt = 0; S.lastSent = 0;
  if (onTheWay().length) keepAwake();
  load().then(render).catch(() => render());
});

// ---------------- maps that survive re-renders ----------------
const maps = {};
async function attachMap(slotId, key, init) {
  const slot = document.getElementById(slotId); if (!slot) return null;
  let m = maps[key];
  if (!m) {
    const el = document.createElement('div'); el.className = 'map'; slot.replaceWith(el);
    m = maps[key] = { el, ready: init(el).catch(() => { el.innerHTML = '<p class="muted small" style="padding:14px">Map could not load. Use Google Maps.</p>'; return null; }) };
  } else slot.replaceWith(m.el);
  const v = await m.ready; if (v && v.map) setTimeout(() => v.map.invalidateSize(), 0);
  return v;
}
function dropMaps(except) { for (const k of Object.keys(maps)) if (k !== except) { maps[k].ready.then((v) => v && v.map && v.map.remove()); delete maps[k]; } }
async function initOrderMap(el, o) {
  const b = S.me.branch;
  const dest = { lat: o.delivery_lat, lng: o.delivery_lng };
  const { L, map } = await makeMap(el, dest, 15);
  const ic = icons(L);
  if (b && b.lat != null) L.marker([b.lat, b.lng], { icon: ic.shop, interactive: false }).addTo(map);
  L.marker([dest.lat, dest.lng], { icon: ic.home, interactive: false }).addTo(map);
  const me = L.marker([0, 0], { icon: ic.rider, interactive: false, zIndexOffset: 1000 });
  fit(map, [b, dest, S.lastPos]);
  return { L, map, me };
}
async function moveMe() {
  const k = S.open && maps['o:' + S.open]; if (!k || !S.lastPos) return;
  const v = await k.ready; if (!v) return;
  v.me.setLatLng([S.lastPos.lat, S.lastPos.lng]); if (!v.map.hasLayer(v.me)) v.me.addTo(v.map);
}

// ---------------- views ----------------
function loginView() {
  return `<div class="r-login card"><img class="mark" src="/icons/logo-mark.webp" alt="" style="width:60px;height:60px"><h1>An cha rider</h1>
    <form class="stack" id="login"><label class="field">Phone<span class="row" style="gap:0"><span class="inp pre">+855</span><input class="inp num" id="lphone" type="tel" inputmode="tel" autocomplete="tel-national" required placeholder="12 345 678" value="${esc(S.phone ?? store('ancha_rider_phone') ?? '')}"></span></label>
    <label class="field">PIN (6 digits from the shop)<input class="inp num pin" id="lpin" type="password" inputmode="numeric" pattern="\\d{6}" maxlength="6" autocomplete="current-password" required></label>
    ${S.err ? `<div class="err" role="alert">${esc(S.err)}</div>` : ''}<button class="btn block" ${S.busy ? 'disabled' : ''}>${S.busy ? 'Signing in…' : 'Sign in'}</button></form>
    <span class="muted small">Forgot your PIN? Ask the shop owner to reset it.</span>
    <span class="muted small">This app shares your location with the shop and the customer only while you carry an order. Only your latest position is kept, for 7 days.</span></div>`;
}
function homeView() {
  const m = S.me, sh = m.shift;
  const active = m.orders;
  return `<header class="r-head"><img class="mark" src="/icons/logo-mark.webp" alt=""><div class="grow"><b>Hi, ${esc(m.rider.name)}</b><small>${esc(m.branch ? m.branch.name : '')}</small></div>${sh ? '<span class="pill ok">On shift</span>' : '<span class="pill">Off shift</span>'}</header>
  <div class="pad">
    ${S.geoDenied ? '<div class="err">Location is off for this app. Turn it on so the customer can see you coming.</div>' : ''}
    ${m.pending_handover && !sh ? `<div class="card hand"><b>Hand ${money(m.pending_handover.cash_expected_cents)} to the counter</b><span class="muted small">Shift ${esc(timeOf(m.pending_handover.started_at))}–${esc(timeOf(m.pending_handover.ended_at))}. The counter confirms the cash.</span></div>` : ''}
    ${sh ? `<div class="card"><div class="spread"><span class="muted small">On shift since</span><b class="num">${esc(timeOf(sh.started_at))}</b></div>
      <div class="spread"><span class="muted small">Cash you hold</span><b class="num big">${money(m.cash_held_cents)}</b></div>
      <div class="spread"><span class="muted small">Delivered this shift</span><b class="num">${m.delivered_in_shift}</b></div>
      <div class="spread"><span class="muted small">Your pay this shift · today</span><b class="num">${money(m.earnings_shift_cents || 0)} · ${money(m.earnings_today_cents || 0)}</b></div></div>`
      : `<div class="card"><b>Start your shift to get orders</b><span class="muted small">The counter can only give orders to riders on shift.</span><button class="btn block" data-act="start">Start shift</button></div>`}
    <h2 class="r-h">Your orders</h2>
    ${active.length ? active.map((o) => { const [lab, cls] = STATUS[o.status] || [o.status, '']; return `<button class="card r-order" data-open="${esc(o.id)}"><div class="spread"><b class="num">${esc(o.code)}</b><span class="pill ${cls}">${lab}</span></div>
      <span class="small"><b>${esc(o.delivery_address || '')}</b> · ${o.delivery_km ?? '?'} km</span><span class="muted small">Collect ${money(o.total_cents)} cash</span>
      ${o.rider_seen_at ? '' : '<span class="pill red">New · tap to open</span>'}</button>`; }).join('')
      : `<p class="muted">${sh ? 'No orders right now. You will hear a sound when the counter gives you one. Keep this app open.' : 'No orders.'}</p>`}
    ${m.done_today.length ? `<h2 class="r-h">Today</h2>${m.done_today.map((o) => `<div class="spread small r-done"><span class="num">${esc(o.code)} · ${esc(timeOf(o.delivered_at || o.updated_at))}</span><span class="pill ${o.status === 'completed' ? 'ok' : 'red'}">${o.status === 'completed' ? money(o.cash_collected_cents || 0) + ' cash' : 'not delivered'}</span></div>`).join('')}` : ''}
    ${sh ? `<button class="btn ghost block" data-act="end">${S.confirmEnd ? `Tap again: end shift and hand in ${money(m.cash_held_cents)}` : 'End shift'}</button>` : ''}
    <button class="btn line sm" data-act="logout" style="justify-self:start">Sign out</button>
  </div>`;
}
function orderView() {
  const o = order(); if (!o) return homeView();
  const otw = o.status === 'out_for_delivery';
  const [lab, cls] = STATUS[o.status] || [o.status, ''];
  return `<header class="r-head"><button class="iconbtn" data-act="back" aria-label="Back">‹</button><div class="grow"><b class="num">${esc(o.code)}</b><small>${o.delivery_km ?? '?'} km</small></div><span class="pill ${cls}">${lab}</span></header>
  <div class="pad">
    ${S.backNote && otw ? `<div class="note-back"><b>Keep An cha open while you deliver.</b> Start Google Maps, then come back here: Google Maps keeps talking in the background (on Android it shrinks to a small window), and the customer keeps seeing you move. <button class="btn ghost sm" data-act="okback">OK</button></div>` : ''}
    ${S.geoDenied ? '<div class="err">Location is off for this app. Turn it on so the customer can see you coming.</div>' : ''}
    <div id="omap-slot" class="map"></div>
    ${otw ? `<span class="pill ok live">● Sharing location with the customer</span>` : ''}
    <a class="btn block" href="${esc(mapsDirections(o.delivery_lat, o.delivery_lng))}" target="_blank" rel="noopener">Navigate with Google Maps</a>
    ${otw ? '<span class="muted small">While Google Maps is on the full screen, the customer sees only your last position. Come back to this app as soon as you can.</span>' : ''}
    <div class="card"><b>${esc(o.delivery_address || '')}</b>${o.delivery_note ? `<span class="muted small">“${esc(o.delivery_note)}”</span>` : ''}
      <div class="spread small"><span class="muted">${esc(o.contact_name)}</span><b class="num">${esc(o.contact_phone)}</b></div>
      <a class="btn ghost sm" href="${esc(telLink(o.contact_phone))}">Call customer</a></div>
    <div class="card">${itemsHtml(o)}</div>
    <div class="card"><div class="spread"><span>Collect cash</span><b class="num big">${money(o.total_cents)}</b></div><span class="muted small">≈ ${fmtRiel(o.total_cents)}</span></div>
  </div>
  <div class="stickyfoot r-foot">${o.status === 'ready' ? `<button class="btn block" data-act="pickup" ${S.busy ? 'disabled' : ''}>Picked up from shop</button>`
    : otw ? `<button class="btn gold block" data-act="keypad">Delivered · enter code</button><button class="btn danger block" data-act="fail">Can't deliver</button>`
    : '<span class="muted">The shop is making this order. Wait at the counter.</span>'}</div>`;
}
function keypadView() {
  const o = order();
  return `<header class="r-head"><button class="iconbtn" data-act="open" aria-label="Back">‹</button><div class="grow"><b>Customer's code</b><small class="num">${esc(o ? o.code : '')}</small></div></header>
  <div class="pad"><p class="muted small" style="margin:0">Take the cash first: <b class="num">${money(o ? o.total_cents : 0)}</b>. Then ask the customer to read the 4-digit code on their phone.</p>
    <div class="boxes num">${[0, 1, 2, 3].map((i) => `<span class="${S.code[i] ? 'f' : ''}">${esc(S.code[i] || '')}</span>`).join('')}</div>
    ${S.err ? `<div class="err" role="alert">${esc(S.err)}</div>` : ''}
    <div class="keys num">${[1, 2, 3, 4, 5, 6, 7, 8, 9].map((n) => `<button data-k="${n}">${n}</button>`).join('')}<button data-k="c" aria-label="Clear">C</button><button data-k="0">0</button><button data-k="b" aria-label="Delete">⌫</button></div></div>`;
}
function failView() {
  return `<header class="r-head"><button class="iconbtn" data-act="open" aria-label="Back">‹</button><div class="grow"><b>Can't deliver</b></div></header>
  <div class="pad"><p class="muted small" style="margin:0">Call the customer twice first. The shop sees your reason and calls the customer. Bring the drinks back.</p>
    ${REASONS.map(([k, label, hint]) => `<button class="card r-order" data-reason="${k}"><b>${label}</b>${hint ? `<span class="muted small">${hint}</span>` : ''}</button>`).join('')}</div>`;
}
function render() {
  if (!S.me) { dropMaps(); $app.innerHTML = loginView(); return; }
  const v = { home: homeView, order: orderView, keypad: keypadView, fail: failView }[S.view] || homeView;
  $app.innerHTML = v();
  if (S.view === 'order' && order()) {
    const o = order();
    dropMaps('o:' + o.id);
    attachMap('omap-slot', 'o:' + o.id, (el) => initOrderMap(el, o)).then(moveMe);
  } else if (S.view === 'home') dropMaps();
}

// ---------------- events ----------------
document.addEventListener('submit', async (e) => {
  if (e.target.id !== 'login') return;
  e.preventDefault();
  const phone = document.getElementById('lphone').value, pin = document.getElementById('lpin').value.trim();
  S.phone = phone;                       // keep what was typed if the PIN is wrong
  S.busy = true; S.err = ''; render();
  try {
    await riderLogin('+855' + String(phone).replace(/\D/g, '').replace(/^855/, '').replace(/^0/, ''), pin);
    store('ancha_rider_phone', phone);
    S.busy = false; await load(); render();
  } catch (err) { S.busy = false; S.err = friendlyError(err); render(); }
});
document.addEventListener('click', async (e) => {
  const b = e.target.closest('button'); if (!b) return;
  const d = b.dataset;
  try {
    if (d.open) { S.open = d.open; S.view = 'order'; S.err = ''; markSeen(d.open); return render(); }
    if (d.act === 'back') { S.view = 'home'; S.open = null; return render(); }
    if (d.act === 'open') { S.view = 'order'; S.err = ''; return render(); }
    if (d.act === 'okback') { S.backNote = false; return render(); }
    if (d.act === 'start') { b.disabled = true; await riderShift('start'); await load(); toast('Shift started'); return render(); }
    if (d.act === 'end') {
      if (!S.confirmEnd) { S.confirmEnd = true; render(); setTimeout(() => { S.confirmEnd = false; render(); }, 5000); return; }
      S.confirmEnd = false; await riderShift('end'); await load(); toast('Shift ended. Hand the cash to the counter.'); return render();
    }
    if (d.act === 'logout') { await riderLogout().catch(() => {}); S.me = null; return render(); }
    if (d.act === 'pickup') {
      S.busy = true; render();
      await riderAct(S.open, 'pickup', S.lastPos ? { lat: S.lastPos.lat, lng: S.lastPos.lng } : {});
      S.busy = false; await load(); toast('On the way. Your location is shared with the customer.'); return render();
    }
    if (d.act === 'keypad') { S.view = 'keypad'; S.code = ''; S.err = ''; return render(); }
    if (d.act === 'fail') { S.view = 'fail'; return render(); }
    if (d.reason) {
      await riderAct(S.open, 'fail', { reason: d.reason }); await load(); S.view = 'home'; S.open = null; toast('Reported. Bring the drinks back to the shop.'); return render();
    }
    if (d.k) {
      if (d.k === 'c') S.code = ''; else if (d.k === 'b') S.code = S.code.slice(0, -1); else if (S.code.length < 4) S.code += d.k;
      S.err = '';
      if (S.code.length === 4) {
        const code = S.code; S.busy = true; render();
        try {
          const r = await riderAct(S.open, 'deliver', { code, ...(S.lastPos ? { lat: S.lastPos.lat, lng: S.lastPos.lng } : {}) });
          S.busy = false; S.code = ''; await load(); S.view = 'home'; S.open = null;
          toast(`Delivered · ${money(r.cash_collected_cents)} cash collected`); return render();
        } catch (err) { S.busy = false; S.code = ''; S.err = friendlyError(err); return render(); }
      }
      return render();
    }
  } catch (err) {
    S.busy = false;
    if (err.key === 'not_signed_in') { S.me = null; return render(); }
    toast(friendlyError(err)); try { await load(); } catch (e2) { /* */ } render();
  }
});

(async function start() {
  try { await load(); } catch (err) { if (err.key !== 'not_signed_in') S.err = friendlyError(err); S.me = null; }
  render();
})();
if ('serviceWorker' in navigator) window.addEventListener('load', () => navigator.serviceWorker.register('/sw.js').catch(() => {}));
