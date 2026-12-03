import { money, fmtRiel, tr, esc, timeOf, dateTimeOf, store, friendlyError, loadShop, soldFor, placeOrder, trackOrder,
  myOrders, myPoints, reorderItems, checkPromo, isOpenNow, closingToday, kmBetween, reverseGeo, orderAction,
  tgStart, tgFinish, meInfo, mePoints, meLogout } from './api.js';
import { MERCHANT_SLUG, TURNSTILE_SITEKEY } from './config.js';
import { makeMap, icons, fit } from './map.js';

const $app = document.getElementById('app');
const $sheet = document.getElementById('sheet');
const $bar = document.getElementById('bar');

// Customers do not sign up: name and phone are kept on this device.
const S = {
  view: 'home', shop: null, branch: null, sold: { products: new Set(), options: new Set() },
  cat: 'all', brand: new URLSearchParams(location.search).get('brand') || store('ancha_brand') || '', q: '', lang: store('ancha_lang') || 'en',
  cart: store('ancha_cart') || [], when: 'asap', slot: '', promoInput: '', promo: null, note: '',
  profile: store('ancha_profile'), points: null, code: null, order: null, orders: null,
  busy: false, error: '', poll: null, tsId: null,
  mode: 'pickup', dest: store('ancha_dest'), address: (store('ancha_addr') || {}).address || '', dnote: (store('ancha_addr') || {}).note || '',
  me: null, tg: null, tokens: store('ancha_tokens') || {}, confirmCancel: false, rate: { stars: 0, rider: 0 }, showTicket: false,
  orderAt: 0, tick: null, addrAuto: (store('ancha_addr') || {}).auto || '', addrLooking: false,
};
// Khmer: only words published on the brand website are used; the rest stays in English until a native speaker translates it.
const T = {
  en: { menu: 'Menu', orders: 'Orders', rewards: 'Rewards', account: 'Account', open: 'Open now', closed: 'Closed now', closes: 'closes', search: 'Search the menu', best: 'Best sellers', all: 'All', cart: 'View cart', sold: 'Sold out', hours: 'Opening hours', call: 'Call to order', slogan: 'Less sugar. More love.' },
  km: { menu: 'ម៉ឺនុយ', orders: 'Orders', rewards: 'Rewards', account: 'Account', open: 'Open now', closed: 'Closed now', closes: 'closes', search: 'Search the menu', best: 'Best sellers', all: 'All', cart: 'View cart', sold: 'Sold out', hours: 'ម៉ោងបើក', call: 'ទូរស័ព្ទកុម្ម៉ង់', slogan: 'ស្ករតិច។ ស្រឡាញ់ច្រើន។' },
};
const KM_WORDS = new Set(['menu', 'hours', 'call', 'slogan']);
const t = (k) => `<span class="${S.lang === 'km' && KM_WORDS.has(k) ? 'km' : ''}">${esc((T[S.lang] || T.en)[k])}</span>`;
const tt = (k) => (T[S.lang] || T.en)[k];
const KM_CATS = { 'Signature': 'ពិសេស', 'Ancha Milk Tea': 'តែទឹកដោះគោ An Cha', 'Ancha Tea': 'តែ An Cha', 'Ancha Coffee': 'កាហ្វេ An Cha', 'Milk Tea': 'តែទឹកដោះគោ', 'Cafe': 'ភេសជ្ជៈពិសេសហាង', 'New Flavor': 'រសជាតិថ្មី' };
const catLabel = (c) => (S.lang === 'km' && KM_CATS[tr(c.name)]) ? `<span class="km">${esc(KM_CATS[tr(c.name)])}</span>` : esc(tr(c.name));

const ICON = {
  menu: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><path d="M7 3h10l-1.2 18H8.2z"/><path d="M6 7h12"/></svg>',
  orders: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><path d="M6 3h12v18l-3-2-3 2-3-2-3 2z"/><path d="M9 8h6M9 12h6"/></svg>',
  rewards: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><rect x="3" y="8" width="18" height="13" rx="2"/><path d="M12 8v13M3 12h18M12 8S10 3 7.5 4.5 9 8 12 8zm0 0s2-5 4.5-3.5S15 8 12 8z"/></svg>',
  account: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><circle cx="12" cy="8" r="4"/><path d="M4 21c1.5-4 4.5-6 8-6s6.5 2 8 6"/></svg>',
  back: '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" aria-hidden="true"><path d="m15 18-6-6 6-6"/></svg>',
  search: '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5"/></svg>',
};

const productById = (id) => S.shop.products.find((p) => p.id === id);
const catById = (id) => S.shop.categories.find((c) => c.id === id);
const saveCart = () => store('ancha_cart', S.cart);
const cartCount = () => S.cart.reduce((a, l) => a + l.qty, 0);
const cartSub = () => S.cart.reduce((a, l) => a + l.unit * l.qty, 0);
const intlPhone = () => '+855' + S.profile.phone;
// codes and secret tokens of orders placed on this phone (newest last); the only way to read them back
function saveToken(code, t) {
  if (!code || !t) return;
  delete S.tokens[code]; S.tokens[code] = t;
  const keys = Object.keys(S.tokens); while (keys.length > 50) delete S.tokens[keys.shift()];
  store('ancha_tokens', S.tokens);
}
const tokenList = () => Object.entries(S.tokens).reverse().map(([code, t]) => ({ code, t }));
const latestToken = () => tokenList()[0] || null;
const localDigits = (raw) => { let d = String(raw || '').replace(/\D/g, ''); if (d.startsWith('855')) d = d.slice(3); return d.replace(/^0/, ''); };
const img = (src, alt = '') => src ? `<img src="${esc(src)}" alt="${esc(alt)}" loading="lazy">` : `<img src="/icons/logo-mark.webp" alt="${esc(alt)}" loading="lazy">`;
const priceHtml = (c) => `<span class="price num">${money(c)}</span> <span class="riel">${fmtRiel(c)}</span>`;
function toast(msg) { const el = document.createElement('div'); el.className = 'toast'; el.setAttribute('role', 'status'); el.textContent = msg; document.body.appendChild(el); setTimeout(() => el.remove(), 2600); }

// ---------------- render ----------------
function render() {
  if (S.view !== 'track') stopPolling();
  const views = { home: homeView, checkout: checkoutView, track: trackView, orders: ordersView, rewards: rewardsView, account: accountView };
  $app.innerHTML = (views[S.view] || homeView)();
  renderBar();
  if (S.view === 'checkout') { bindCheckout(); mountTurnstile(); if (S.mode === 'delivery') attachMap('dmap-slot', 'pin', initPinMap); }
  if (S.view === 'track') afterTrack();
}

// ---------------- delivery ----------------
const D = () => (S.branch && S.branch.delivery) || {};
const ROAD = 1.3, ROAD_KMH = 20;                    // same road factor as the shop's system; ~20 km/h by moto in town
function quoteFor(dest) {
  const d = D(); if (!dest || d.lat == null) return null;
  const km = Math.round(kmBetween(d, dest) * ROAD * 10) / 10;
  const tier = (d.tiers || []).find(([max]) => km <= max);
  if (km > d.radius_km || !tier) return { ok: false, km };
  return { ok: true, km, fee: tier[1], mins: Math.max(10, Math.round(km / ROAD_KMH * 60) + 10) };
}
function deliveryBlock() {                          // why delivery cannot be chosen now, or ''
  const d = D();
  if (!d.enabled) return 'Not offered at the moment';
  if (!d.riders_on_shift) return 'No rider available right now';
  if (!d.available) return 'Stopped for today';
  return '';
}
// Maps survive re-renders: the element is kept and put back into its slot.
const maps = {};
async function attachMap(slotId, key, init) {
  const slot = document.getElementById(slotId); if (!slot) return null;
  let m = maps[key];
  if (!m) {
    const el = document.createElement('div'); el.className = 'map'; slot.replaceWith(el);
    m = maps[key] = { el, ready: null };
    m.ready = init(el).catch(() => { el.innerHTML = '<p class="muted small" style="padding:14px">The map could not load. Check your connection.</p>'; return null; });
  } else slot.replaceWith(m.el);
  const v = await m.ready;
  if (v && v.map) setTimeout(() => v.map.invalidateSize(), 0);
  return v;
}
function dropMap(key) { const m = maps[key]; if (!m) return; m.ready.then((v) => v && v.map && v.map.remove()); delete maps[key]; }
async function initPinMap(el) {
  const d = D();
  const start = S.dest || { lat: d.lat, lng: d.lng };
  const { L, map } = await makeMap(el, start, S.dest ? 16 : 14);
  const ic = icons(L);
  L.marker([d.lat, d.lng], { icon: ic.shop, interactive: false, keyboard: false }).addTo(map);
  L.circle([d.lat, d.lng], { radius: d.radius_km / ROAD * 1000, color: '#2c5a1e', weight: 1, dashArray: '4 4', fillOpacity: 0.05, interactive: false }).addTo(map);
  const marker = L.marker([start.lat, start.lng], { icon: ic.home, draggable: true, autoPan: true, title: 'Delivery point' });
  if (S.dest) marker.addTo(map);
  const set = (ll, pan) => {
    S.dest = { lat: Number(ll.lat.toFixed(6)), lng: Number(ll.lng.toFixed(6)) }; store('ancha_dest', S.dest);
    marker.setLatLng(ll); if (!map.hasLayer(marker)) marker.addTo(map);
    if (pan) map.setView(ll, 17);
    keepContact(); lookUpAddress(S.dest); render();
  };
  map.on('click', (e) => set(e.latlng));
  marker.on('dragend', () => set(marker.getLatLng()));
  return { L, map, marker, set };
}
// Fill "How to find you" from the pin, unless the customer has typed something of their own.
let addrSeq = 0;
async function lookUpAddress(dest) {
  const seq = ++addrSeq; S.addrLooking = true;
  let label = null;
  try { label = (await reverseGeo(dest.lat, dest.lng)).label; } catch (e) { /* type it instead */ }
  if (seq !== addrSeq) return;                         // a newer pin is being looked up
  S.addrLooking = false;
  const mine = S.address.trim() && S.address.trim() !== S.addrAuto;
  if (label && !mine) { S.address = label; S.addrAuto = label; store('ancha_addr', { address: S.address, note: S.dnote, auto: label }); }
  if (S.view === 'checkout') { keepContact(); render(); }
}
function locateMe() {
  if (!navigator.geolocation) { toast('Location is not available on this phone. Tap the map instead.'); return; }
  toast('Finding your location…');
  navigator.geolocation.getCurrentPosition(async (p) => {
    const v = maps.pin && await maps.pin.ready;
    if (v) v.set({ lat: p.coords.latitude, lng: p.coords.longitude }, true);
  }, () => toast('Could not get your location. Tap the map where we should deliver.'), { enableHighAccuracy: true, timeout: 10000, maximumAge: 60000 });
}
function renderBar() {
  const tabs = ['home', 'orders', 'rewards', 'account'];
  const n = cartCount();
  const cart = S.view === 'home' && n ? `<div class="cartbar"><span class="count num">${n}</span><div class="grow"><b class="num">${money(cartSub())}</b><div class="riel">${fmtRiel(cartSub())}</div></div><button class="btn gold" data-go="checkout">${tt('cart')}</button></div>` : '';
  const bar = tabs.includes(S.view) ? `<nav class="tabbar" aria-label="Sections">${[['home', 'menu'], ['orders', 'orders'], ['rewards', 'rewards'], ['account', 'account']].map(([v, k]) => `<button data-go="${v}" ${S.view === v ? 'aria-current="page"' : ''}>${ICON[k]}${t(k)}</button>`).join('')}</nav>` : '';
  $bar.innerHTML = cart + bar;
}
function statusChip() {
  const open = isOpenNow(S.branch);
  const close = closingToday(S.branch);
  return `<span><i class="dot ${open ? '' : 'off'}"></i>${open ? t('open') : t('closed')}${open && close ? ` · ${tt('closes')} <b class="num">${esc(close)}</b>` : ''}</span>`;
}
// Several brands of the same shop share one app: tabs on top, search looks across all of them.
const brandsAll = () => S.shop.brands || [];
function curBrand() { const bs = brandsAll(); return bs.find((b) => b.slug === S.brand) || bs[0] || null; }
const brandOfProduct = (p) => { const c = catById(p.category_id); return c && brandsAll().find((b) => b.id === c.brand_id); };
const brandClosed = (p) => { const b = brandOfProduct(p); return !!(b && b.open_now === false); };
function homeView() {
  const { merchant } = S.shop;
  const q = S.q.trim().toLowerCase();
  const multi = brandsAll().length > 1, cb = curBrand();
  const categories = S.shop.categories.filter((c) => !multi || !cb || c.brand_id === cb.id);
  const inBrand = new Set(categories.map((c) => c.id));
  const products = q ? S.shop.products : S.shop.products.filter((p) => inBrand.has(p.category_id));
  const list = products.filter((p) => (q || S.cat === 'all' || p.category_id === S.cat) && (!q || tr(p.name).toLowerCase().includes(q)));
  const best = products.filter((p) => p.is_best);
  const hero = (!multi || (cb && cb.slug === 'ancha')) ? (best[0] || products[0]) : null;
  const tabs = multi ? `<div class="btabs" role="tablist" aria-label="Brands">${brandsAll().map((b) => `<button role="tab" class="btab" data-brand="${esc(b.slug)}" aria-selected="${cb && cb.id === b.id}" style="--bc:${esc(b.color || '#2f6b3a')}"><b>${esc(tr(b.name))}</b><small>${b.open_now === false ? esc(t('closed')) : esc(tr(b.tagline || { en: '' }))}</small></button>`).join('')}</div>` : '';
  const closedNote = multi && cb && cb.open_now === false ? `<p class="bclosed">${esc(tr(cb.name))} · ${esc(t('closed'))}</p>` : '';
  return `<header class="c-head">
      <div class="c-top"><img class="mark" src="/icons/logo-mark.webp" alt=""><div class="grow"><div class="brand">${esc(multi && cb ? tr(cb.name) : merchant.name)}</div><small>${esc(S.branch.name)}</small></div>
        <div class="lang" role="group" aria-label="Language"><button class="km" data-lang="km" aria-pressed="${S.lang === 'km'}">ខ្មែរ</button><button data-lang="en" aria-pressed="${S.lang === 'en'}">EN</button></div></div>
      <div class="c-status">${statusChip()}${S.points !== null ? `<span>★ <b class="num">${S.points}</b> points</span>` : ''}<span>${D().available ? 'Pick up · Delivery' : 'Pick up'}</span></div>
      <label class="search">${ICON.search}<input id="q" placeholder="${esc(tt('search'))}" aria-label="${esc(tt('search'))}" value="${esc(S.q)}" autocomplete="off"></label>
    </header>
    ${tabs}${closedNote}
    ${!q && hero ? `<div class="hero"><img src="/media/menu/cover-tray.webp" alt="An cha drink on a gold tray"><div class="cap"><b>${t('slogan')}</b><span>Eat less sugar! You're sweet enough already ♥</span><button class="btn gold" data-open="${esc(hero.id)}">Order ${esc(tr(hero.name))}</button></div></div>` : ''}
    ${!q && best.length ? `<div class="sec"><h2>${esc(tt('best'))}</h2></div><div class="hscroll">${best.map((p) => `<button class="bcard" data-open="${esc(p.id)}" ${S.sold.products.has(p.id) ? 'disabled' : ''}>${img(p.image)}<div><b>${esc(tr(p.name))}</b>${priceHtml(p.base_price_cents)}</div></button>`).join('')}</div>` : ''}
    <div class="cats" role="group" aria-label="Categories"><button class="chip" data-cat="all" aria-pressed="${S.cat === 'all'}">${esc(tt('all'))}</button>${categories.map((c) => `<button class="chip" data-cat="${esc(c.id)}" aria-pressed="${S.cat === c.id}">${catLabel(c)}</button>`).join('')}</div>
    <div class="plist">${list.length ? list.map((p) => { const sold = S.sold.products.has(p.id); const c = catById(p.category_id); return `<div class="pitem ${sold || brandClosed(p) ? 'sold' : ''}">${img(p.image)}<div class="meta"><b>${esc(tr(p.name))}</b><span class="muted small">${q && multi && brandOfProduct(p) ? esc(tr(brandOfProduct(p).name)) + ' · ' : ''}${c ? catLabel(c) : ''}</span><div class="foot"><span>${priceHtml(p.base_price_cents)}</span>${sold ? `<span class="pill red">${esc(tt('sold'))}</span>` : brandClosed(p) ? `<span class="pill red">${esc(t('closed'))}</span>` : `<button class="add" data-open="${esc(p.id)}" aria-label="Add ${esc(tr(p.name))}">+</button>`}</div></div></div>`; }).join('') : '<p class="empty">Nothing matches your search.</p>'}</div>`;
}

// ---------------- product sheet ----------------
// Size: single choice with prices. Sugar / Ice: single choice with a code (0%..100%), shown as a scale. Toppings: multi choice tiles.
function groupKind(g) {
  if (g.kind === 'multi') return 'tiles';
  if (g.options.some((o) => o.name && o.name.code)) return 'scale';
  return 'seg';
}
function openSheet(pid) {
  const p = productById(pid); if (!p || S.sold.products.has(pid) || brandClosed(p)) return;
  const groups = S.shop.groupsByProduct[p.id] || [];
  const st = { sel: {}, qty: 1, note: '' };
  groups.forEach((g) => { st.sel[g.id] = []; });
  // sensible starting picks, like the website: smallest size, 30% sugar, normal ice
  groups.forEach((g) => {
    if (groupKind(g) === 'seg') { const first = g.options.find((o) => !S.sold.options.has(o.id)); if (first) st.sel[g.id] = [first.id]; }
    if (groupKind(g) === 'scale') { const def = g.options.find((o) => ['30%', '50%'].includes(o.name.code) && (tr(g.name) !== 'Ice' || o.name.code === '50%') && (tr(g.name) !== 'Sugar' || o.name.code === '30%')); if (def) st.sel[g.id] = [def.id]; }
  });
  const unit = () => p.base_price_cents + groups.reduce((a, g) => a + g.options.filter((o) => st.sel[g.id].includes(o.id)).reduce((b, o) => b + o.price_delta_cents, 0), 0);
  const draw = () => {
    const ready = groups.every((g) => !g.required || st.sel[g.id].length);
    $sheet.innerHTML = `<div class="overlay" role="dialog" aria-modal="true" aria-label="${esc(tr(p.name))}"><div class="sheet"><div class="body">
      <div class="pimg">${img(p.image, tr(p.name))}<button class="close" data-x aria-label="Close">✕</button></div>
      <div class="ptitle">${catById(p.category_id) ? `<span class="pill ok">${catLabel(catById(p.category_id))}</span>` : ''}<h2>${esc(tr(p.name))}</h2><span>${priceHtml(p.base_price_cents)}</span></div>
      ${groups.map((g) => { const kind = groupKind(g); const max = g.kind === 'single' ? 1 : g.max_select; return `<div class="grp" role="group" aria-label="${esc(tr(g.name))}"><div class="h"><b>${esc(tr(g.name))}</b><span class="pill ${g.required ? 'red' : 'ok'}">${g.required ? 'Required' : 'Optional'}</span></div>
        ${kind === 'seg' ? `<div class="seg">${g.options.map((o) => { const off = S.sold.options.has(o.id); const pr = p.base_price_cents + o.price_delta_cents; return `<button class="segbtn" data-g="${esc(g.id)}" data-o="${esc(o.id)}" aria-pressed="${st.sel[g.id].includes(o.id)}" ${off ? 'disabled' : ''}><b>${esc(tr(o.name))}</b><span class="muted small num">${money(pr)} · ${fmtRiel(pr)}</span></button>`; }).join('')}</div>` : ''}
        ${kind === 'scale' ? `<div class="scale">${g.options.map((o) => `<button data-g="${esc(g.id)}" data-o="${esc(o.id)}" aria-pressed="${st.sel[g.id].includes(o.id)}" ${S.sold.options.has(o.id) ? 'disabled' : ''}>${esc(o.name.code)}<small>${esc(tr(o.name))}</small></button>`).join('')}</div>` : ''}
        ${kind === 'tiles' ? `<div class="tiles">${g.options.map((o) => { const off = S.sold.options.has(o.id); return `<button data-g="${esc(g.id)}" data-o="${esc(o.id)}" aria-pressed="${st.sel[g.id].includes(o.id)}" ${off ? 'disabled' : ''}>${img(o.image)}${esc(tr(o.name))}<small class="num">${off ? 'Sold out' : '+' + money(o.price_delta_cents)}</small></button>`; }).join('')}</div>${max < g.options.length ? `<span class="muted small">Up to ${max}</span>` : ''}` : ''}
      </div>`; }).join('')}
      <div class="grp"><label class="field">Note for the barista<textarea class="inp" id="pnote" rows="2" maxlength="120" placeholder="e.g. less ice in a large cup">${esc(st.note)}</textarea></label></div>
    </div><div class="foot"><div class="qty"><button data-q="-1" aria-label="Fewer">−</button><b>${st.qty}</b><button data-q="1" aria-label="More">+</button></div>
      <button class="btn block" data-addcart ${ready ? '' : 'disabled'}>${ready ? `Add · <span class="num">${money(unit() * st.qty)}</span>` : 'Choose the required options'}</button></div></div></div>`;
  };
  $sheet.onclick = (e) => {
    const b = e.target.closest('button'); if (!b) { if (e.target.classList.contains('overlay')) close(); return; }
    if (b.hasAttribute('data-x')) return close();
    if (b.dataset.q) { st.note = $sheet.querySelector('#pnote').value; st.qty = Math.max(1, Math.min(50, st.qty + Number(b.dataset.q))); return draw(); }
    if (b.dataset.g) {
      st.note = $sheet.querySelector('#pnote').value;
      const g = groups.find((x) => x.id === b.dataset.g); const cur = st.sel[g.id]; const id = b.dataset.o;
      if (g.kind === 'single') st.sel[g.id] = [id];
      else if (cur.includes(id)) st.sel[g.id] = cur.filter((x) => x !== id);
      else if (cur.length < g.max_select) st.sel[g.id] = cur.concat(id);
      else { toast(`Up to ${g.max_select} ${tr(g.name).toLowerCase()}`); return; }
      return draw();
    }
    if (b.hasAttribute('data-addcart')) {
      const ids = groups.flatMap((g) => st.sel[g.id]);
      const labels = groups.flatMap((g) => g.options.filter((o) => st.sel[g.id].includes(o.id)).map((o) => (groupKind(g) === 'scale' ? `${tr(g.name)} ${o.name.code}` : tr(o.name))));
      S.cart.push({ product_id: p.id, name: tr(p.name), image: p.image, option_ids: ids, labels, unit: unit(), qty: st.qty, note: $sheet.querySelector('#pnote').value.trim() });
      saveCart(); close(); toast('Added to cart'); renderBar();
    }
  };
  const close = () => { $sheet.innerHTML = ''; $sheet.onclick = null; };
  draw();
}

// ---------------- checkout ----------------
function pickupSlots() {
  const close = closingToday(S.branch); if (!close) return [];
  const [ch, cm] = close.split(':').map(Number);
  const out = []; const now = Date.now();
  let t0 = Math.ceil((now + 20 * 60000) / (15 * 60000)) * 15 * 60000;
  for (let i = 0; i < 24; i++) {
    const tm = new Date(t0 + i * 15 * 60000);
    const hm = timeOf(tm.toISOString()); const [h, m] = hm.split(':').map(Number);
    if (h * 60 + m > ch * 60 + cm - 15 || tm.getTime() - now > 12 * 3600000) break;
    out.push({ iso: tm.toISOString(), label: hm });
  }
  return out;
}
function totals() {
  const sub = cartSub(); let disc = 0; const p = S.promo;
  if (p && p.valid && sub >= p.min_order_cents) {
    disc = p.kind === 'percent' ? Math.floor(sub * p.value / 100) : p.value;
    if (p.kind === 'percent' && p.max_discount_cents != null) disc = Math.min(disc, p.max_discount_cents);
    disc = Math.min(disc, sub);
  }
  const q = S.mode === 'delivery' ? quoteFor(S.dest) : null;
  const fee = q && q.ok ? q.fee : 0;
  return { sub, disc, fee, q, total: sub - disc + fee };
}
function checkoutView() {
  if (!S.cart.length) return `<div class="topbar"><button class="iconbtn" data-go="home" aria-label="Back">${ICON.back}</button><h1>Checkout</h1></div><p class="empty">Your cart is empty.<br><br><button class="btn" data-go="home">Browse the menu</button></p>`;
  const tot = totals(); const slots = pickupSlots(); const open = isOpenNow(S.branch);
  const pr = S.promo;
  const promoMsg = !S.promoInput ? '' : pr === null ? '<span class="muted small">Checking…</span>'
    : !pr.valid ? '<span class="pill red">This code is not valid</span>'
    : pr.min_order_cents > tot.sub ? `<span class="pill warn">Needs ${money(pr.min_order_cents)} in drinks</span>`
    : `<span class="pill ok">${esc(S.promoInput.toUpperCase())} applied when you order</span>`;
  const dBlock = deliveryBlock(); if (dBlock && S.mode === 'delivery') S.mode = 'pickup';
  const del = S.mode === 'delivery', q = tot.q, minC = D().min_cents || 0;
  const minShort = del && tot.sub - tot.disc < minC;
  const dHtml = !del ? `<div class="card"><b>Pick up at</b><div><b>${esc(S.branch.name)}</b><div class="muted small">${esc(S.branch.address || '')}</div></div></div>`
    : `<div class="card"><div class="spread"><b>Deliver to</b><button class="btn line sm" data-locate>Use my location</button></div>
      <span class="muted small">Your location is used only to place the delivery pin for this order.</span>
      <div id="dmap-slot" class="map"></div>
      ${!S.dest ? '<span class="muted small">Tap the map where we should deliver, or use your location. You can drag the pin.</span>'
        : q && q.ok ? `<span class="pill ok num">${q.km} km · delivery ${money(q.fee)} · about ${q.mins} min</span>`
        : `<div class="err">This spot is about ${q ? q.km : '?'} km away, outside our ${esc(String(D().radius_km))} km delivery area. Move the pin closer or choose Pick up.</div>`}
      <label class="field">How to find you${S.addrLooking ? ' <span class="muted small">· finding the street…</span>' : ''}<input class="inp" id="daddr" maxlength="200" value="${esc(S.address)}" placeholder="Street, house number, gate colour, landmark" autocomplete="street-address"></label>
      ${S.dest && S.address && S.address === S.addrAuto ? '<span class="muted small">Filled from the map. Please add your house number, gate colour or a landmark so the rider finds you.</span>' : ''}
      <label class="field">Note for the rider<input class="inp" id="dnote" maxlength="200" value="${esc(S.dnote)}" placeholder="e.g. call when you arrive, 3rd floor"></label>
      ${minShort ? `<div class="err">Delivery needs at least ${money(minC)} in drinks. Add a drink or choose Pick up.</div>` : ''}</div>`;
  return `<div class="topbar"><button class="iconbtn" data-go="home" aria-label="Back">${ICON.back}</button><h1>Checkout</h1><span class="pill ${del ? 'gold' : 'ok'}">${del ? 'Delivery' : 'Pick up'}</span></div>
  <div class="pad">
    <div class="seg" role="group" aria-label="Pick up or delivery"><button class="segbtn" data-mode="pickup" aria-pressed="${!del}"><b>Pick up</b><span class="muted small">at the shop · free</span></button><button class="segbtn" data-mode="delivery" aria-pressed="${del}" ${dBlock ? 'disabled' : ''}><b>Delivery</b><span class="muted small">${dBlock ? esc(dBlock) : 'by our own rider · ' + esc(String(D().radius_km)) + ' km'}</span></button></div>
    ${!open ? '<div class="err">The shop is closed right now. You can still schedule a pick up for later today if it opens again.</div>' : ''}
    ${dHtml}
    <div class="card"><b>Your drinks</b>${S.cart.map((l, i) => `<div class="line">${img(l.image)}<div style="min-width:0"><b class="small">${esc(l.name)}</b><div class="muted small">${esc(l.labels.join(' · '))}${l.note ? ` · “${esc(l.note)}”` : ''}</div><span class="price num">${money(l.unit * l.qty)}</span></div><div class="qty"><button data-line="${i}" data-d="-1" aria-label="Fewer">−</button><b>${l.qty}</b><button data-line="${i}" data-d="1" aria-label="More">+</button></div></div>`).join('')}
      <button class="btn ghost" data-go="home">+ Add more drinks</button>
      <label class="field">Note for the shop<input class="inp" id="onote" maxlength="200" value="${esc(S.note)}" placeholder="e.g. no straw, please"></label></div>
    ${del ? '' : `<div class="card"><b>When</b><div class="seg"><button class="segbtn" data-when="asap" aria-pressed="${S.when === 'asap'}" ${open ? '' : 'disabled'}><b>As soon as possible</b><span class="muted small">usually about 10 minutes</span></button><button class="segbtn" data-when="later" aria-pressed="${S.when === 'later'}" ${slots.length ? '' : 'disabled'}><b>Schedule</b><span class="muted small">${slots.length ? 'today, from ' + slots[0].label : 'no times left today'}</span></button></div>
      ${S.when === 'later' && slots.length ? `<div class="slots">${slots.map((s) => `<button class="chip num" data-slot="${s.iso}" aria-pressed="${S.slot === s.iso}">${s.label}</button>`).join('')}</div>` : ''}</div>`}
    <div class="card"><b>Contact</b><div class="two"><label class="field">Name<input class="inp" id="cname" autocomplete="name" maxlength="60" value="${esc(S.profile ? S.profile.name : '')}"></label>
      <label class="field">Phone<span class="row" style="gap:0"><span class="inp" style="width:auto;border-right:0;border-radius:10px 0 0 10px;background:var(--surface-2);display:flex;align-items:center;font-weight:700">+855</span><input class="inp num" id="cphone" type="tel" inputmode="tel" autocomplete="tel-national" placeholder="12 345 678" value="${esc(S.profile ? S.profile.phone : '')}" style="border-radius:0 10px 10px 0" ${S.me ? 'readonly' : ''}></span></label></div>
      ${S.me ? '<span class="pill ok">Verified with Telegram</span>' : ''}
      <span class="muted small">The shop calls this number if there is a problem. Saved on this phone only.</span></div>
    <div class="card"><b>Promo code</b><div class="row"><input class="inp" id="promo" value="${esc(S.promoInput)}" placeholder="e.g. ANCHA10" autocapitalize="characters" style="text-transform:uppercase"><button class="btn line" data-promo>Apply</button></div>${promoMsg}</div>
    <div class="card"><b>Payment</b><button class="payopt" aria-pressed="true"><span class="radio"></span><span><b>${del ? 'Cash to the rider' : 'Pay at the counter'}</b><br><span class="muted small">Cash in USD or riel</span></span></button><div class="payopt" style="opacity:.5"><span class="radio"></span><span><b>ABA KHQR</b><br><span class="muted small">Coming soon</span></span></div></div>
    <div class="card"><div id="ts-box"></div>
      <div class="sum"><div><span>Subtotal</span><span class="num">${money(tot.sub)}</span></div><div style="color:var(--green-ink)"><span>Promo</span><span class="num">${tot.disc ? '−' + money(tot.disc) : '—'}</span></div>${del ? `<div><span>Delivery</span><span class="num">${q && q.ok ? money(tot.fee) : '—'}</span></div>` : ''}<div class="total"><span>Total</span><span class="num">${money(tot.total)}</span></div><div style="justify-content:flex-end" class="riel">${fmtRiel(tot.total)}</div></div>
      <span class="muted small">The shop's system confirms the final total when you order. By placing an order you agree to the <a href="/terms">terms</a> and <a href="/privacy">privacy policy</a>.</span></div>
    ${S.error ? `<div class="err" role="alert">${esc(S.error)}</div>` : ''}
  </div>
  <div class="stickyfoot"><div class="grow"><span class="muted small">Total · ${del ? 'cash to the rider' : 'pay at the counter'}</span><div><b class="num" style="font-size:19px">${money(tot.total)}</b></div></div><button class="btn gold" id="placeBtn" ${S.busy ? 'disabled' : ''}>${S.busy ? 'Placing…' : 'Place order'}</button></div>`;
}
function bindCheckout() {
  const on = (id, ev, fn) => { const el = document.getElementById(id); if (el) el[ev] = fn; };
  on('onote', 'oninput', (e) => { S.note = e.target.value; });
  on('promo', 'onkeydown', (e) => { if (e.key === 'Enter') applyPromo(); });
  on('placeBtn', 'onclick', submitOrder);
  on('daddr', 'oninput', (e) => { S.address = e.target.value; store('ancha_addr', { address: S.address, note: S.dnote, auto: S.addrAuto }); });
  on('dnote', 'oninput', (e) => { S.dnote = e.target.value; store('ancha_addr', { address: S.address, note: S.dnote, auto: S.addrAuto }); });
  if (S.when === 'asap' && !isOpenNow(S.branch)) S.when = 'later';
}
async function applyPromo() {
  S.promoInput = document.getElementById('promo').value.trim(); S.promo = null; keepContact();
  if (!S.promoInput) return render();
  render();
  try { S.promo = await checkPromo(S.promoInput); } catch { S.promo = { valid: false }; }
  render();
}
function keepContact() {
  const n = document.getElementById('cname'), p = document.getElementById('cphone');
  if (n && p) S.profile = { name: n.value.trim(), phone: localDigits(p.value) };
}
function mountTurnstile() {
  const box = document.getElementById('ts-box');
  if (!box) return;
  if (!window.turnstile) { setTimeout(mountTurnstile, 400); return; }
  S.tsId = window.turnstile.render(box, { sitekey: TURNSTILE_SITEKEY, theme: 'auto', size: 'flexible' });
}
async function submitOrder() {
  keepContact(); S.error = '';
  const pf = S.profile || {};
  if (!pf.name) { S.error = 'Please enter your name.'; return render(); }
  if (pf.phone.length < 8 || pf.phone.length > 9) { S.error = 'Enter a valid Cambodian phone number.'; return render(); }
  store('ancha_profile', S.profile);
  let scheduledAt = null;
  const del = S.mode === 'delivery';
  if (del) {
    const q = quoteFor(S.dest);
    if (!S.dest) { S.error = 'Put the pin on the map where we should deliver.'; return render(); }
    if (!q || !q.ok) { S.error = 'This address is outside our delivery area. Move the pin closer or choose Pick up.'; return render(); }
    if (S.address.trim().length < 3) { S.error = 'Tell the rider how to find you (street, house, landmark).'; return render(); }
  } else if (S.when === 'later') { if (!S.slot) { S.error = 'Choose a pick up time.'; return render(); } scheduledAt = S.slot; }
  const token = window.turnstile && S.tsId !== null ? window.turnstile.getResponse(S.tsId) : '';
  if (!token) { S.error = 'Please wait for the security check to finish, then place the order.'; return render(); }
  S.busy = true; render();
  try {
    const o = await placeOrder({
      name: pf.name, phone: intlPhone(), branch_id: S.branch.id, turnstile: token,
      items: S.cart.map((l) => ({ product_id: l.product_id, qty: l.qty, option_ids: l.option_ids, note: l.note || null })),
      payment_method: 'cash', scheduled_at: scheduledAt, promo_code: S.promo && S.promo.valid ? S.promoInput : null,
      note: S.note.trim() || null, client_request_id: crypto.randomUUID(),
      ...(del ? { mode: 'delivery', lat: S.dest.lat, lng: S.dest.lng, address: S.address.trim(), delivery_note: S.dnote.trim() || null } : {})
    });
    saveToken(o.code, o.access_token);
    S.cart = []; saveCart(); S.note = ''; S.promoInput = ''; S.promo = null; S.busy = false; S.when = 'asap'; S.slot = ''; S.mode = 'pickup'; dropMap('pin');
    openTrack(o.code);
  } catch (err) {
    S.busy = false; S.error = friendlyError(err);
    if (window.turnstile && S.tsId !== null) window.turnstile.reset(S.tsId);
    render();
  }
}

// ---------------- tracking ----------------
const STEPS = [['placed', 'Order placed'], ['accepted', 'Shop accepted'], ['preparing', 'Making your drinks'], ['ready', 'Ready at the counter'], ['completed', 'Picked up']];
function stopPolling() { if (S.poll) { clearInterval(S.poll); S.poll = null; } if (S.tick) { clearInterval(S.tick); S.tick = null; } }
async function refreshOrder(force = false) {
  if (!S.code) return;
  const t = S.tokens[S.code];
  if (!t) { S.error = 'This order was placed on another phone. Open it on that phone, or call the shop.'; if (S.view === 'track') { $app.innerHTML = trackView(); } return; }
  try { S.order = await trackOrder(S.code, t); S.orderAt = Date.now(); S.error = ''; } catch (err) { S.error = friendlyError(err); }
  // keep a half-typed rating or report: skip the redraw while the customer is typing in it
  const a = document.activeElement;
  const typing = !force && a && a.matches && a.matches('#rateform input, #ticketform textarea, #ticketform select');
  if (S.view === 'track' && !typing) { $app.innerHTML = trackView(); afterTrack(); }
}
const D_STEPS = [['placed', 'Order placed'], ['accepted', 'Shop accepted'], ['preparing', 'Making your drinks'], ['out_for_delivery', 'On the way'], ['completed', 'Delivered']];
const D_TITLE = { placed: 'Order placed', accepted: 'Shop accepted your order', preparing: 'Making your drinks', ready: 'Ready, the rider is picking it up',
  out_for_delivery: 'On the way to you', completed: 'Delivered', delivery_failed: 'Delivery problem', cancelled: 'Order cancelled' };
const FAIL_TEXT = { not_answering: 'the rider could not reach you by phone', wrong_address: 'the rider could not find the address', customer_cancelled: 'the order was cancelled at the door', damaged: 'the drinks were damaged on the way', other: 'there was a problem on the way' };
// Where to show the rider: the last real position if it is fresh; otherwise an estimate moving toward you, clearly labelled.
const LIVE_S = 45, EST_KMH = ROAD_KMH / ROAD;
function riderPosition() {
  const o = S.order, dl = o && o.delivery;
  if (!dl || o.status !== 'out_for_delivery' || !dl.store || !dl.dest) return null;
  const since = (Date.now() - S.orderAt) / 1000;
  const base = dl.location || dl.store;
  const age = dl.location ? dl.location.age_s + since : (Date.parse(o.server_time) - Date.parse(dl.picked_up_at)) / 1000 + since;
  const total = kmBetween(base, dl.dest);
  const eta = (km) => Math.max(1, Math.round(km * ROAD / ROAD_KMH * 60));
  if (dl.location && age <= LIVE_S) return { pos: base, live: true, age, eta: eta(total) };
  const moved = Math.min(total * 0.95, EST_KMH * Math.max(0, age) / 3600);
  const f = total ? moved / total : 1;
  return { pos: { lat: base.lat + (dl.dest.lat - base.lat) * f, lng: base.lng + (dl.dest.lng - base.lng) * f }, live: false, age,
    seen: !!dl.location, near: f >= 0.95, eta: eta(total - moved) };
}
const ago = (s) => s < 60 ? `${Math.round(s)} s ago` : `${Math.round(s / 60)} min ago`;
function riderInfoHtml(rp) {
  if (!rp) return '';
  if (rp.live) return `<span class="pill ok">● Live</span><span class="muted small">updated ${ago(rp.age)}</span><b class="num">about ${rp.eta} min away</b>`;
  return `<span class="pill warn">Estimated position</span><span class="muted small">${rp.seen ? 'last seen ' + ago(rp.age) : 'from pick-up time'}</span><b class="num">${rp.near ? 'arriving soon' : 'about ' + rp.eta + ' min away'}</b>`;
}
async function initTrackMap(el) {
  const dl = S.order.delivery;
  const { L, map } = await makeMap(el, dl.dest, 15);
  const ic = icons(L);
  L.marker([dl.store.lat, dl.store.lng], { icon: ic.shop, interactive: false, keyboard: false }).addTo(map);
  L.marker([dl.dest.lat, dl.dest.lng], { icon: ic.home, interactive: false, keyboard: false }).addTo(map);
  const rider = L.marker([dl.store.lat, dl.store.lng], { icon: ic.rider, interactive: false, keyboard: false, zIndexOffset: 1000 }).addTo(map);
  fit(map, [dl.store, dl.dest]);
  return { L, map, rider, ic };
}
async function moveRider() {
  const rp = riderPosition();
  const info = document.getElementById('tinfo'); if (info) info.innerHTML = riderInfoHtml(rp);
  const v = maps.track && await maps.track.ready;
  if (v && rp) { v.rider.setLatLng([rp.pos.lat, rp.pos.lng]); v.rider.setIcon(rp.live ? v.ic.rider : v.ic.riderEst); }
}
function afterTrack() {
  const o = S.order;
  if (o && o.mode === 'delivery' && o.status === 'out_for_delivery') {
    attachMap('tmap-slot', 'track', initTrackMap).then(moveRider);
    if (!S.tick) S.tick = setInterval(() => { if (S.view !== 'track') return stopPolling(); moveRider(); }, 1000);
  } else {
    if (S.tick) { clearInterval(S.tick); S.tick = null; }
    dropMap('track');
  }
}
function deliveryTrackView(o, top) {
  const dl = o.delivery || {};
  const at = {}; (o.order_events || []).forEach((e) => { at[e.status] = at[e.status] || e.created_at; });
  const st = o.status === 'ready' ? 'preparing' : o.status;
  const idx = ['cancelled', 'delivery_failed'].includes(o.status) ? -1 : D_STEPS.findIndex(([k]) => k === st);
  const rp = riderPosition();
  return top + `<div class="trackhero"><span class="muted">Delivery to ${esc(dl.address || '')}</span><b>${esc(D_TITLE[o.status] || o.status)}</b><span class="muted small">this page updates by itself</span></div>
  <div class="pad">
    ${o.status === 'out_for_delivery' ? `<div id="tmap-slot" class="map"></div><div class="row tinfo" id="tinfo" style="flex-wrap:wrap">${riderInfoHtml(rp)}</div>
      ${rp && !rp.live ? '<span class="muted small">The rider\'s phone has not sent a position recently (often because the rider is using Google Maps). The dot moves toward you at a typical moto speed.</span>' : ''}` : ''}
    ${o.status === 'delivery_failed' ? `<div class="err">We could not deliver: ${esc(FAIL_TEXT[dl.fail_reason] || 'there was a problem on the way')}. The shop will call you on ${esc(S.profile ? '+855 ' + S.profile.phone : 'your phone')}.</div>` : ''}
    ${o.status === 'cancelled' ? `<div class="err">${esc(o.cancel_reason || 'This order was cancelled by the shop.')}</div>` : ''}
    ${dl.code ? `<div class="pcode"><span class="muted">Delivery code · tell the rider when you get your drinks</span><strong class="num">${esc(dl.code)}</strong><span class="muted small">Don't share it before the drinks are in your hands.</span></div>` : ''}
    ${dl.rider && o.status !== 'completed' ? `<div class="card"><div class="spread"><span><b>${esc(dl.rider.name)}</b> ${o.status === 'out_for_delivery' ? 'is bringing your order' : 'will bring your order'}</span><span class="pill ${o.status === 'out_for_delivery' ? 'ok' : 'gold'}">${o.status === 'out_for_delivery' ? 'On the way' : 'Assigned'}</span></div><span class="muted small">Need to reach the rider? Call the shop${dl.shop_phone ? `: <b class="num">${esc(dl.shop_phone)}</b>` : ''}.</span></div>` : ''}
    ${idx >= 0 ? `<div class="card">${D_STEPS.map(([k, label], i) => `<div class="st ${i < idx ? 'done' : i === idx ? 'now' : 'todo'}"><div class="rail"><span class="d"></span>${i < D_STEPS.length - 1 ? '<span class="l"></span>' : ''}</div><b>${label}</b><span class="muted small num">${esc(timeOf(at[k]))}</span></div>`).join('')}</div>` : ''}
    <div class="card">${(o.order_items || []).map((it) => `<div class="spread"><span>${it.qty}× ${esc(tr(it.name_snapshot))}</span><span class="num">${money(it.unit_price_cents * it.qty)}</span></div>`).join('')}
      ${o.discount_cents ? `<div class="spread" style="color:var(--green-ink)"><span>Promo</span><span class="num">−${money(o.discount_cents)}</span></div>` : ''}
      <div class="spread"><span>Delivery${dl.km ? ' · ' + dl.km + ' km' : ''}</span><span class="num">${money(dl.fee_cents)}</span></div>
      <div class="spread"><b>${o.status === 'completed' ? 'Paid to the rider' : 'Pay the rider in cash'}</b><b class="num">${money(o.total_cents)}</b></div><div class="riel" style="text-align:right">${fmtRiel(o.total_cents)}</div></div>
    ${orderExtras(o)}
    ${S.branch.phone ? `<div class="card"><b>Need help?</b><span class="muted">Call the shop: <b class="num">${esc(S.branch.phone)}</b></span></div>` : ''}
  </div>`;
}
function openTrack(code) {
  S.code = code; store('ancha_last_order', code); S.view = 'track'; S.order = null; S.error = '';
  render(); refreshOrder(); stopPolling();
  S.poll = setInterval(() => { if (S.view !== 'track') return stopPolling(); refreshOrder(); }, 10000);
}
function trackView() {
  const o = S.order;
  const top = `<div class="topbar"><button class="iconbtn" data-go="home" aria-label="Back to menu">${ICON.back}</button><h1>Order ${esc(S.code || '')}</h1><span class="pill gold">Live</span></div>`;
  if (!o) return top + `<div class="pad">${S.error ? `<div class="err">${esc(S.error)}</div>` : '<div class="skeleton" style="height:160px"></div>'}</div>`;
  if (o.mode === 'delivery') return deliveryTrackView(o, top);
  const idx = o.status === 'cancelled' ? -1 : STEPS.findIndex(([k]) => k === o.status);
  const at = {}; (o.order_events || []).forEach((e) => { at[e.status] = at[e.status] || e.created_at; });
  const title = o.status === 'cancelled' ? 'Order cancelled' : STEPS[Math.max(idx, 0)][1];
  return top + `<div class="trackhero"><span class="muted">Pick up at ${esc(S.branch.name)}</span><b>${esc(title)}</b><span class="muted small">${o.scheduled_at ? 'Scheduled for ' + esc(timeOf(o.scheduled_at)) : 'Usually ready in about 10 minutes'} · this page updates by itself</span></div>
  <div class="pad">
    ${o.status !== 'cancelled' && o.pickup_code ? `<div class="pcode"><span class="muted">Show this code at the counter</span><strong>${esc(o.pickup_code)}</strong></div>` : ''}
    ${o.status === 'cancelled' ? `<div class="err">${esc(o.cancel_reason || 'This order was cancelled by the shop.')}</div>` : `<div class="card">${STEPS.map(([k, label], i) => `<div class="st ${i < idx ? 'done' : i === idx ? 'now' : 'todo'}"><div class="rail"><span class="d"></span>${i < STEPS.length - 1 ? '<span class="l"></span>' : ''}</div><b>${label}</b><span class="muted small num">${esc(timeOf(at[k]))}</span></div>`).join('')}</div>`}
    <div class="card">${(o.order_items || []).map((it) => `<div class="spread"><span>${it.qty}× ${esc(tr(it.name_snapshot))}</span><span class="num">${money(it.unit_price_cents * it.qty)}</span></div>`).join('')}
      ${o.discount_cents ? `<div class="spread" style="color:var(--green-ink)"><span>Promo</span><span class="num">−${money(o.discount_cents)}</span></div>` : ''}
      <div class="spread"><b>Total · pay at the counter</b><b class="num">${money(o.total_cents)}</b></div><div class="riel" style="text-align:right">${fmtRiel(o.total_cents)}</div></div>
    ${orderExtras(o)}
    ${S.branch.phone ? `<div class="card"><b>Need help?</b><span class="muted">Call the shop: <b class="num">${esc(S.branch.phone)}</b></span></div>` : ''}
  </div>`;
}

// ---------------- verify the phone with Telegram ----------------
// The customer shares their own number inside Telegram (Telegram confirms it); the app then gets a session.
function tgCard(why) {
  if (!S.shop.telegram) return '';
  if (S.me) return `<div class="card"><div class="spread"><b>Phone verified</b><span class="pill ok">Telegram ✓</span></div><span class="num">${esc(S.me.phone)}</span>
    <span class="muted small">Your orders and points follow you on any phone. Order updates come in Telegram.</span><button class="btn ghost sm" data-tglogout>Sign out on this phone</button></div>`;
  if (S.tg && S.tg.url) return `<div class="card tgcard"><b>Verify with Telegram</b><span class="muted small">1. Open Telegram. 2. Tap “📱 Share my phone number”. 3. Come back here.</span>
    <a class="btn block" href="${esc(S.tg.url)}" target="_blank" rel="noopener">Open Telegram</a><span class="muted small">Waiting for Telegram… this page updates by itself.</span><button class="btn ghost sm" data-tgcancel>Cancel</button></div>`;
  return `<div class="card tgcard"><b>Verify your phone with Telegram</b><span class="muted small">${esc(why)}</span><button class="btn" data-tgstart>Verify with Telegram</button></div>`;
}
let tgPoll = null;
async function tgBegin() {
  try { const r = await tgStart(); S.tg = { nonce: r.nonce, url: r.url, until: Date.now() + r.expires_in * 1000 }; store('ancha_tg', S.tg); render(); tgWatch(); }
  catch (err) { toast(friendlyError(err)); }
}
function tgWatch() {
  if (tgPoll || !S.tg) return;
  tgPoll = setInterval(async () => {
    if (!S.tg || Date.now() > S.tg.until) { clearInterval(tgPoll); tgPoll = null; S.tg = null; store('ancha_tg', null); render(); return; }
    try {
      const r = await tgFinish(S.tg.nonce);
      if (r && r.phone) {
        clearInterval(tgPoll); tgPoll = null; S.tg = null; store('ancha_tg', null);
        S.me = { phone: r.phone, name: r.name };
        S.profile = { name: r.name || (S.profile && S.profile.name) || '', phone: localDigits(r.phone) }; store('ancha_profile', S.profile);
        S.orders = null; S.points = null; S.pointsTried = false; toast('Phone verified'); render();
      }
    } catch (err) { if (err.status === 404) { clearInterval(tgPoll); tgPoll = null; S.tg = null; store('ancha_tg', null); render(); } }
  }, 2500);
}

// ---------------- cancel, rate, report a problem ----------------
const KINDS = [['wrong_item', 'Wrong drink or options'], ['missing_item', 'Something missing'], ['late', 'Very late'], ['damaged', 'Spilled or damaged'], ['rider', 'Problem with the rider'], ['other', 'Something else']];
function starRow(name, val, label) {
  return `<div class="stars" role="group" aria-label="${esc(label)}"><span class="small muted">${esc(label)}</span>${[1, 2, 3, 4, 5].map((n) => `<button type="button" data-${name}="${n}" aria-pressed="${val >= n}" aria-label="${n} star${n > 1 ? 's' : ''}">★</button>`).join('')}</div>`;
}
function orderExtras(o) {
  const parts = [];
  if (o.status === 'placed') parts.push(`<button class="btn danger block" data-cancelorder>${S.confirmCancel ? 'Tap again to cancel this order' : 'Cancel order'}</button><span class="muted small">You can cancel until the shop accepts the order.</span>`);
  if (o.status === 'completed') {
    parts.push(o.rating ? `<div class="card"><b>Thank you for your rating</b><span class="stars-done">${'★'.repeat(o.rating.stars)}${'☆'.repeat(5 - o.rating.stars)}</span>${o.rating.comment ? `<span class="muted small">“${esc(o.rating.comment)}”</span>` : ''}</div>`
      : `<form class="card" id="rateform"><b>How was your order?</b>${starRow('star', S.rate.stars, 'Drinks')}${o.mode === 'delivery' ? starRow('rstar', S.rate.rider, 'Rider') : ''}
        <label class="field">Anything to tell us? (optional)<input class="inp" id="ratecomment" maxlength="300"></label><button class="btn" ${S.rate.stars ? '' : 'disabled'}>Send rating</button></form>`);
  }
  if (o.status !== 'placed') {
    const tk = o.tickets || [];
    if (tk.length) parts.push(`<div class="card"><b>Your reports</b>${tk.map((x) => `<div class="tk-row"><div class="spread"><span>${esc((KINDS.find(([k]) => k === x.kind) || [, x.kind])[1])}</span><span class="pill ${x.status === 'open' ? 'warn' : x.status === 'resolved' ? 'ok' : 'grey'}">${x.status === 'open' ? 'waiting for the shop' : x.status}</span></div><span class="muted small">“${esc(x.message)}”</span>${x.reply ? `<span class="small"><b>Shop:</b> ${esc(x.reply)}</span>` : ''}${x.refund_cents ? `<span class="small"><b>Refund:</b> ${money(x.refund_cents)}, paid back in cash at the shop or by the rider.</span>` : ''}</div>`).join('')}</div>`);
    parts.push(S.showTicket ? `<form class="card" id="ticketform"><b>Report a problem</b><label class="field">What went wrong?<select class="inp" id="tkind">${KINDS.map(([k, l]) => `<option value="${k}">${l}</option>`).join('')}</select></label>
      <label class="field">Tell us more<textarea class="inp" id="tmsg" rows="3" maxlength="500" required minlength="5"></textarea></label><div class="row"><button class="btn grow">Send to the shop</button><button type="button" class="btn ghost" data-tickettoggle>Close</button></div></form>`
      : `<button class="btn ghost" data-tickettoggle>Report a problem with this order</button>`);
  }
  return parts.join('');
}
async function orderDo(action, body) {
  const t = S.tokens[S.code]; if (!t) return;
  try { await orderAction(S.code, t, action, body); S.confirmCancel = false; S.showTicket = false; S.rate = { stars: 0, rider: 0 }; await refreshOrder(true); toast(action === 'cancel' ? 'Order cancelled' : action === 'rating' ? 'Thank you!' : 'Sent to the shop'); }
  catch (err) { toast(friendlyError(err)); await refreshOrder(true); }
}

// ---------------- orders, rewards, account ----------------
function needProfile(next) { return !S.profile ? `<div class="pad"><div class="card"><b>Who is ordering?</b><span class="muted">Your orders and points are found by your phone number.</span>${contactForm(next)}</div></div>` : ''; }
function contactForm(next) {
  return `<form class="stack" data-profile="${next}"><label class="field">Name<input class="inp" name="n" autocomplete="name" required maxlength="60" value="${esc(S.profile ? S.profile.name : '')}"></label>
    <label class="field">Phone (+855)<input class="inp num" name="p" type="tel" inputmode="tel" required placeholder="12 345 678" value="${esc(S.profile ? S.profile.phone : '')}"></label><button class="btn">Save</button></form>`;
}
function ordersView() {
  const head = `<div class="topbar"><h1>My orders</h1></div>`;
  // load after this render has finished: an immediate answer (no orders on this phone) must not be painted over by the skeleton
  if (S.orders === null) { if (!S.ordersLoading) { S.ordersLoading = true; setTimeout(loadOrders, 0); } return head + '<div class="pad"><div class="skeleton" style="height:90px"></div><div class="skeleton" style="height:90px"></div></div>'; }
  const cls = { placed: 'warn', accepted: 'warn', preparing: 'warn', ready: 'gold', out_for_delivery: 'gold', delivery_failed: 'red', completed: 'ok', cancelled: 'red' };
  const label = { out_for_delivery: 'on the way', delivery_failed: 'delivery problem', completed: 'done' };
  return head + `<div class="pad">${S.orders.length ? S.orders.map((o) => `<div class="card"><div class="spread"><b class="num">${esc(o.code)}</b><span class="pill ${cls[o.status] || 'grey'}">${o.mode === 'delivery' ? 'Delivery · ' : ''}${esc(label[o.status] || o.status)}</span></div>
      <span class="muted small">${esc((o.order_items || []).map((i) => i.qty + '× ' + tr(i.name_snapshot)).join(' · '))}</span>
      <div class="spread"><span class="muted small num">${esc(dateTimeOf(o.created_at))} · <b>${money(o.total_cents)}</b></span><div class="row">${['placed', 'accepted', 'preparing', 'ready', 'out_for_delivery', 'delivery_failed'].includes(o.status) ? `<button class="btn line sm" data-track="${esc(o.code)}">Track</button>` : ''}<button class="btn ghost sm" data-again="${esc(o.code)}">Order again</button></div></div></div>`).join('') : '<p class="empty">No orders on this phone yet. Your first drink is a tap away.</p>'}<span class="muted small">${S.me ? 'Showing every order of ' + esc(S.me.phone) + '.' : 'For your privacy, orders are kept on the phone that placed them.'}</span>${S.me ? '' : tgCard('See your orders on any phone.')}</div>`;
}
async function loadOrders() {
  const list = tokenList();
  try {
    S.orders = (S.me || list.length) ? await myOrders(list.slice(0, 30)) : [];
    for (const o of S.orders) if (o.access_token) saveToken(o.code, o.access_token);   // signed in: orders from other phones open here too
  } catch (err) { S.orders = []; toast(friendlyError(err)); }
  S.ordersLoading = false;
  if (S.view === 'orders') render();
}
function rewardsView() {
  const head = `<div class="topbar"><h1>Rewards</h1></div>`;
  if (S.points === null && !S.pointsTried) loadPoints();
  return head + `<div class="pad"><div class="points"><span>Your points at An cha</span><strong class="num">${S.points === null ? '…' : S.points}</strong><span>1 point for every $1 you pay, added when you pick up your order.</span></div>
    ${S.me ? '' : tgCard('Keep your points safe and use them on any phone.')}
    <div class="card"><b>Spend your points</b><span class="muted">Rewards to spend points on are coming soon. Your points are kept.</span></div></div>`;
}
async function loadPoints() {
  if (S.me) { try { S.points = (await mePoints()).points; } catch { S.points = null; } S.pointsTried = true; if (['rewards', 'home'].includes(S.view)) render(); return; }
  const lt = latestToken();
  if (!lt) { S.points = 0; S.pointsTried = true; return; }
  if (S.pointsLoading) return;
  S.pointsLoading = true; S.pointsTried = true;
  try { S.points = (await myPoints(lt.code, lt.t)).points; } catch { S.points = null; }
  S.pointsLoading = false;
  if (['rewards', 'home'].includes(S.view)) render();
}
function accountView() {
  const b = S.branch; const days = [['mon', 'Mon'], ['tue', 'Tue'], ['wed', 'Wed'], ['thu', 'Thu'], ['fri', 'Fri'], ['sat', 'Sat'], ['sun', 'Sun']];
  return `<div class="topbar"><h1>Account</h1></div><div class="pad">
    ${tgCard('Prove this number is yours: your orders and points follow you, and you get order updates in Telegram.')}
    <div class="card"><b>Your details</b>${contactForm('account')}<span class="muted small">Kept on this phone only. No password needed.</span></div>
    <div class="card"><b>About your data</b><span class="muted small">What we collect and why: <a href="/privacy">privacy policy</a> · <a href="/terms">terms of ordering</a></span></div>
    <div class="card"><b>Language</b><div class="seg"><button class="segbtn km" data-lang="km" aria-pressed="${S.lang === 'km'}"><b>ខ្មែរ</b></button><button class="segbtn" data-lang="en" aria-pressed="${S.lang === 'en'}"><b>English</b></button></div><span class="muted small">Khmer translation is in progress.</span></div>
    <div class="card"><b>${esc(b.name)}</b><span class="muted">${esc(b.address || '')}</span>${b.phone ? `<span>${t('call')}: <b class="num">${esc(b.phone)}</b></span>` : ''}
      <div><b class="small">${t('hours')}</b>${days.map(([k, l]) => `<div class="spread small"><span>${l}</span><span class="num muted">${(b.open_hours[k] || []).map((r) => r.join('–')).join(', ') || 'Closed'}</span></div>`).join('')}</div></div>
  </div>`;
}

// ---------------- events ----------------
document.addEventListener('click', async (e) => {
  const el = e.target.closest('button'); if (!el || $sheet.contains(el)) return;
  const d = el.dataset;
  if (d.go) { if (d.go === 'checkout' || S.view === 'checkout') keepContact(); S.view = d.go; S.error = ''; if (d.go === 'orders') S.orders = null;
    if (d.go === 'rewards') { S.points = null; S.pointsTried = false; }   // always fresh: points arrive when an order is completed
    window.scrollTo(0, 0); return render(); }
  if (d.lang) { S.lang = d.lang; store('ancha_lang', S.lang); return render(); }
  if (d.cat) { S.cat = d.cat; return render(); }
  if (d.brand) { S.brand = d.brand; S.cat = 'all'; store('ancha_brand', S.brand); window.scrollTo(0, 0); return render(); }
  if (d.open) return openSheet(d.open);
  if (d.track) return openTrack(d.track);
  if (d.again) return reorder(d.again);
  if (d.line) { keepContact(); const i = Number(d.line); const l = S.cart[i]; l.qty = Math.min(50, l.qty + Number(d.d)); if (l.qty < 1) S.cart.splice(i, 1); saveCart(); return render(); }
  if (d.when) { keepContact(); S.when = d.when; if (d.when === 'later' && !S.slot) { const s = pickupSlots(); if (s[0]) S.slot = s[0].iso; } return render(); }
  if (d.slot) { keepContact(); S.slot = d.slot; return render(); }
  if (el.hasAttribute('data-promo')) return applyPromo();
  if (d.mode) { keepContact(); S.mode = d.mode; S.error = ''; if (d.mode === 'pickup') dropMap('pin'); return render(); }
  if (el.hasAttribute('data-locate')) return locateMe();
  if (el.hasAttribute('data-tgstart')) return tgBegin();
  if (el.hasAttribute('data-tgcancel')) { S.tg = null; store('ancha_tg', null); if (tgPoll) { clearInterval(tgPoll); tgPoll = null; } return render(); }
  if (el.hasAttribute('data-tglogout')) { try { await meLogout(); } catch (e) { /* signed out anyway */ } S.me = null; S.orders = null; S.points = null; S.pointsTried = false; toast('Signed out on this phone'); return render(); }
  if (el.hasAttribute('data-cancelorder')) {
    if (!S.confirmCancel) { S.confirmCancel = true; $app.innerHTML = trackView(); afterTrack(); setTimeout(() => { if (S.confirmCancel) { S.confirmCancel = false; if (S.view === 'track') { $app.innerHTML = trackView(); afterTrack(); } } }, 4000); return; }
    return orderDo('cancel', { reason: 'Cancelled by the customer' });
  }
  if (d.star || d.rstar) { if (d.star) S.rate.stars = Number(d.star); else S.rate.rider = Number(d.rstar); const c = document.getElementById('ratecomment'); const keep = c ? c.value : ''; $app.innerHTML = trackView(); afterTrack(); const c2 = document.getElementById('ratecomment'); if (c2) c2.value = keep; return; }
  if (el.hasAttribute('data-tickettoggle')) { S.showTicket = !S.showTicket; $app.innerHTML = trackView(); afterTrack(); return; }
});
document.addEventListener('submit', (e) => {
  if (e.target.id === 'rateform') { e.preventDefault(); if (!S.rate.stars) return; return orderDo('rating', { stars: S.rate.stars, ...(S.rate.rider ? { rider_stars: S.rate.rider } : {}), comment: document.getElementById('ratecomment').value.trim() || null }); }
  if (e.target.id === 'ticketform') { e.preventDefault(); return orderDo('ticket', { kind: document.getElementById('tkind').value, message: document.getElementById('tmsg').value.trim() }); }
  const f = e.target.closest('form[data-profile]'); if (!f) return;
  e.preventDefault();
  const name = f.n.value.trim(), phone = localDigits(f.p.value);
  if (!name || phone.length < 8 || phone.length > 9) { toast('Enter your name and a valid Cambodian phone number.'); return; }
  S.profile = { name, phone }; store('ancha_profile', S.profile); S.points = null; S.pointsTried = false; S.orders = null;
  toast('Saved'); loadPoints(); render();
});
document.addEventListener('input', (e) => {
  if (e.target.id !== 'q') return;
  S.q = e.target.value; const pos = e.target.selectionStart;
  $app.innerHTML = homeView(); renderBar();
  const q = document.getElementById('q'); q.focus(); q.setSelectionRange(pos, pos);
});
async function reorder(code) {
  try {
    const { items } = await reorderItems(code, S.tokens[code] || '');
    const lines = []; let skipped = 0;
    for (const it of items) {
      const p = productById(it.product_id);
      if (!p || S.sold.products.has(p.id)) { skipped++; continue; }
      const groups = S.shop.groupsByProduct[p.id] || [];
      const opts = it.option_ids.map((id) => { for (const g of groups) { const o = g.options.find((x) => x.id === id); if (o) return { o, g }; } return null; });
      if (opts.some((x) => !x || S.sold.options.has(x.o.id))) { skipped++; continue; }
      lines.push({ product_id: p.id, name: tr(p.name), image: p.image, option_ids: it.option_ids, qty: it.qty, note: it.note || '',
        labels: opts.map(({ o, g }) => (groupKind(g) === 'scale' ? `${tr(g.name)} ${o.name.code}` : tr(o.name))),
        unit: p.base_price_cents + opts.reduce((a, x) => a + x.o.price_delta_cents, 0) });
    }
    if (!lines.length) { toast('Nothing from that order is available right now.'); return; }
    S.cart = lines; saveCart(); S.view = 'home';
    toast(skipped ? `Added ${lines.length} drink(s). ${skipped} no longer available.` : 'Added to your cart');
    render();
  } catch (err) { toast(friendlyError(err)); }
}

// ---------------- start ----------------
(async function start() {
  try {
    S.shop = await loadShop(MERCHANT_SLUG);
    S.branch = S.shop.branches[0];
    if (!S.branch) throw new Error('no_branch');
    S.sold = soldFor(S.shop, S.branch.id);
    if (S.shop.telegram) {
      try { S.me = await meInfo(); if (S.me) { S.profile = { name: S.me.name || (S.profile && S.profile.name) || '', phone: localDigits(S.me.phone) }; store('ancha_profile', S.profile); } } catch (e) { S.me = null; }
      const pending = store('ancha_tg'); if (!S.me && pending && pending.until > Date.now()) { S.tg = pending; tgWatch(); }
    }
    S.cart = S.cart.filter((l) => productById(l.product_id)); saveCart();
    const last = store('ancha_last_order');
    if (location.hash === '#orders') S.view = 'orders';
    if (last && location.hash === '#track' && S.tokens[last]) return openTrack(last);
    render();
    loadPoints();
  } catch (err) {
    $app.innerHTML = `<div class="empty"><img class="mark" src="/icons/logo-mark.webp" alt="" style="width:64px;height:64px"><p><b>Could not load the menu.</b></p><p>${esc(friendlyError(err))}</p><button class="btn" data-reload>Try again</button></div>`;
  }
})();
if ('serviceWorker' in navigator) window.addEventListener('load', () => navigator.serviceWorker.register('/sw.js').catch(() => {}));

// buttons that reload the page (no inline handlers: the page's CSP forbids them)
document.addEventListener('click', (e) => { if (e.target.closest('[data-reload]')) location.reload(); });
