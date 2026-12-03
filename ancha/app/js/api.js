// Thin client for the Worker API (/api/*). Same origin, no keys, no SDK.
import { TIME_ZONE } from './config.js';

export const money = (c) => '$' + (Number(c || 0) / 100).toFixed(2);
export const riel = (c) => Math.round(Number(c || 0) * 41 / 100) * 100;            // 4,100 ៛ per $1, like the website
export const fmtRiel = (c) => riel(c).toLocaleString('en-US') + ' ៛';
export const tr = (j, lang = 'en') => (j && typeof j === 'object' ? (j[lang] || j.en || Object.values(j)[0]) : (typeof j === 'string' ? j : '')) || '';
export const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (ch) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[ch]));
export const timeOf = (iso) => iso ? new Date(iso).toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit', timeZone: TIME_ZONE }) : '';
export const dateTimeOf = (iso) => iso ? new Date(iso).toLocaleString('en-GB', { day: '2-digit', month: 'short', hour: '2-digit', minute: '2-digit', timeZone: TIME_ZONE }) : '';

export function store(key, value) {
  try {
    if (value === undefined) return JSON.parse(localStorage.getItem(key) || 'null');
    if (value === null) localStorage.removeItem(key); else localStorage.setItem(key, JSON.stringify(value));
  } catch (e) { return null; }
}

const ERRORS = {
  network: 'No connection. Check your internet and try again.',
  access_redirect: 'Sign in first, then reload this page.',
  server_error: 'Something went wrong on our side. Please try again.',
  not_found: 'Not found. Check the code and phone number.',
  not_staff: 'This account is not set up as staff. Ask the owner.',
  forbidden: 'You are not allowed to do this.',
  bad_phone: 'Enter a valid Cambodian phone number.',
  name_required: 'Please enter your name.',
  empty_cart: 'Your cart is empty.',
  bad_time: 'Choose a valid pick up time.',
  schedule_too_soon: 'Pick a time at least 15 minutes from now.',
  payment_not_supported: 'That payment method is not available yet. Pay at the counter.',
  branch_closed: 'The shop is closed or not taking orders right now.',
  brand_closed: 'One of the brands in your cart is closed at that time. Remove its items or pick another time.',
  merchant_unavailable: 'The shop is not taking orders right now.',
  product_unavailable: 'One of your items is no longer on the menu. Remove it and try again.',
  sold_out: 'One of your drinks or toppings just sold out. Remove it and try again.',
  bad_qty: 'Quantity must be between 1 and 50.',
  bad_option: 'One of the options is no longer available. Please choose again.',
  option_required: 'Please choose all required options.',
  too_many_options: 'Too many toppings selected.',
  turnstile_failed: 'Security check failed. Please try placing the order again.',
  too_many_open_orders: 'You already have several orders in progress. Wait for them to be picked up first.',
  promo_invalid: 'This promo code is not valid.',
  promo_min: 'Your order is below the minimum for this promo code.',
  promo_already_used: 'You have already used this promo code.',
  promo_used_up: 'This promo code has been fully used.',
  bad_transition: 'This order already moved on. Refresh to see the latest status.',
  bad_input: 'Some details are not valid. Check them and try again.',
  branch_required: 'Choose a store first.',
  duplicate: 'That already exists.',
  bad_file_type: 'Use a JPG, PNG or WebP photo.',
  file_too_large: 'The photo is larger than 2 MB.',
  cannot_change_self: 'You cannot remove your own owner access.',
  rate_limited: 'Too many requests from this connection. Wait a minute, then try again.',
  // delivery
  no_riders: 'No rider is available right now. Choose Pick up, or try again a little later.',
  delivery_unavailable: 'Delivery is not available right now. Choose Pick up.',
  delivery_closed: 'Delivery has stopped for today. You can still pick up before closing.',
  outside_area: 'This address is outside our delivery area. Choose Pick up, or move the pin closer.',
  delivery_min: 'Delivery needs a bigger order. Add another drink or choose Pick up.',
  delivery_asap_only: 'Delivery is for now only. Choose Pick up to order for later.',
  bad_location: 'Put the pin on the map where we should deliver.',
  address_required: 'Tell the rider how to find you (street, house, landmark).',
  // counter and rider
  cannot_assign: 'This order cannot be given to a rider now.',
  rider_not_on_shift: 'That rider is not on shift.',
  delivery_needs_rider: 'The rider closes delivery orders with the customer\'s code.',
  not_ready: 'This order is not ready at the shop yet.',
  not_on_the_way: 'This order is not on the way any more.',
  no_shift: 'Start your shift first.',
  active_orders: 'Deliver or return your orders before ending the shift.',
  bad_code: 'Code doesn\'t match. Ask the customer to read it again from their screen.',
  code_locked: 'Too many wrong codes. Call the shop to confirm this delivery.',
  bad_login: 'Phone number or PIN is wrong.',
  locked: 'Too many wrong PINs. Wait 15 minutes, or ask the shop to reset your PIN.',
  not_signed_in: 'Please sign in again.',
  shift_open: 'The rider has not ended the shift yet.',
  already_confirmed: 'This hand-over was already confirmed.',
  not_cancellable: 'The shop has already started this order, so it cannot be cancelled here. Please call the shop.',
  not_completed: 'You can rate the order once it is finished.',
  already_rated: 'You already rated this order. Thank you!',
  cancel_instead: 'This order has not started yet: cancel it instead.',
  too_many_tickets: 'This order already has open reports. The shop will reply soon.',
  phone_blocked: 'Delivery is not available for this phone number. Please choose Pick up or call the shop.',
  already_closed: 'Today is already closed.',
  already_resolved: 'This report was already handled.',
  wrong_password: 'The current password is wrong.',
  weak_password: 'Use at least 10 characters, not your email.',
  telegram_unavailable: 'Telegram verification is not available right now.',
  telegram_token_missing: 'Add the bot token in Cloudflare first.',
  telegram_token_invalid: 'Telegram did not accept the bot token. Check it in Cloudflare.',
  telegram_webhook_failed: 'Telegram could not reach the shop. Try again in a minute.',
  telegram_not_linked: 'Link this chat first.'
};
export function friendlyError(err) {
  if (err instanceof TypeError) return ERRORS.network;
  const key = (err && err.key) || String((err && err.message) || '').split(':')[0].trim();
  return ERRORS[key] || ERRORS.server_error;
}

async function api(path, { method = 'GET', body, form } = {}) {
  let res;
  try {
    res = await fetch('/api' + path, {
      method, credentials: 'same-origin', redirect: 'manual',
      headers: body ? { 'content-type': 'application/json' } : {},
      body: form || (body ? JSON.stringify(body) : undefined)
    });
  } catch (e) { const err = new Error('network'); err.key = 'network'; throw err; }
  // Cloudflare Access answers an unauthenticated staff call with a redirect to its login page
  if (res.type === 'opaqueredirect' || (res.status >= 300 && res.status < 400)) { const err = new Error('access_redirect'); err.key = 'access_redirect'; throw err; }
  const data = await res.json().catch(() => null);
  if (!res.ok) {
    let key = (data && data.error) || (res.status === 401 || res.status === 403 ? 'forbidden' : 'server_error');
    if (key === 'staff_login_required') key = 'access_redirect';      // staff pages show their sign-in form
    const err = new Error(key); err.key = key; err.status = res.status; throw err;
  }
  return data;
}

// ---------- customer ----------
export const loadShop = (slug) => api(`/menu?slug=${encodeURIComponent(slug)}`);
export function soldFor(shop, branchId) {
  const s = { products: new Set(), options: new Set() };
  for (const r of shop.soldOut || []) {
    if (r.branch_id !== branchId) continue;
    if (r.product_id) s.products.add(r.product_id);
    if (r.option_id) s.options.add(r.option_id);
  }
  return s;
}
export const placeOrder = (payload) => api('/orders', { method: 'POST', body: payload });
// Orders are read with the secret token returned when they were placed (kept on this phone), never with a phone number.
export const trackOrder = (code, t) => api(`/orders/${encodeURIComponent(code)}?t=${encodeURIComponent(t)}`);
export const myOrders = (list) => api('/me/orders', { method: 'POST', body: { orders: list } });
export const myPoints = (code, t) => api(`/points?code=${encodeURIComponent(code)}&t=${encodeURIComponent(t)}`);
export const staffLogin = (email, password) => api('/staff/login', { method: 'POST', body: { email, password } });
export const staffLogout = () => api('/staff/logout', { method: 'POST' });
export const staffPassword = (current, password) => api('/staff/password', { method: 'POST', body: { current, password } });
export const tgStart = () => api('/auth/telegram/start', { method: 'POST' });
export const tgFinish = (nonce) => api('/auth/telegram/finish', { method: 'POST', body: { nonce } });
export const meInfo = () => api('/me');
export const mePoints = () => api('/me/points');
export const meLogout = () => api('/me/logout', { method: 'POST' });
export const orderAction = (code, t, action, body = {}) => api(`/orders/${encodeURIComponent(code)}/${action}?t=${encodeURIComponent(t)}`, { method: 'POST', body });
export const reorderItems = (code, t) => api(`/orders/${encodeURIComponent(code)}/reorder?t=${encodeURIComponent(t)}`);
export const checkPromo = (code) => api(`/promo?code=${encodeURIComponent(code)}`);
export const reverseGeo = (lat, lng) => api(`/geo/reverse?lat=${lat}&lng=${lng}`);
export const deliveryQuote = (branchId, lat, lng) => api(`/delivery/quote?branch_id=${encodeURIComponent(branchId)}&lat=${lat}&lng=${lng}`);

// ---------- counter (staff, behind Cloudflare Access) ----------
export const storeMe = () => api('/store/me');
export const storeOrders = (branchId) => api(`/store/orders?branch_id=${encodeURIComponent(branchId)}`);
export const storeStats = (branchId) => api(`/store/stats?branch_id=${encodeURIComponent(branchId)}`);
export const storePause = (branchId, accepting) => api('/store/pause', { method: 'POST', body: { branch_id: branchId, accepting } });
export const storeSetStatus = (id, status, note) => api(`/store/orders/${encodeURIComponent(id)}/status`, { method: 'POST', body: { status, note } });
export const storeSoldOut = (body) => api('/store/sold-out', { method: 'POST', body });
export const storeRiders = (branchId) => api(`/store/riders?branch_id=${encodeURIComponent(branchId)}`);
export const storeAssign = (id, riderId) => api(`/store/orders/${encodeURIComponent(id)}/assign`, { method: 'POST', body: { rider_id: riderId } });
export const storeConfirmDelivered = (id, note) => api(`/store/orders/${encodeURIComponent(id)}/confirm-delivered`, { method: 'POST', body: { note } });
export const storeShifts = (branchId) => api(`/store/shifts?branch_id=${encodeURIComponent(branchId)}`);
export const storeDayClose = (branchId, body) => api(`/store/day-close?branch_id=${encodeURIComponent(branchId)}`, body ? { method: 'POST', body } : {});
export const storeConfirmShift = (id, received, note) => api(`/store/shifts/${encodeURIComponent(id)}/confirm`, { method: 'POST', body: { received_cents: received, note } });

// ---------- rider (phone + PIN, session cookie) ----------
export const riderLogin = (phone, pin) => api('/rider/login', { method: 'POST', body: { phone, pin } });
export const riderLogout = () => api('/rider/logout', { method: 'POST' });
export const riderMe = () => api('/rider/me');
export const riderShift = (what) => api(`/rider/shift/${what}`, { method: 'POST' });
export const riderAct = (id, act, body = {}) => api(`/rider/orders/${encodeURIComponent(id)}/${act}`, { method: 'POST', body });
export const riderLocation = (pos) => api('/rider/location', { method: 'POST', body: pos });

// ---------- admin (owner and manager, behind Cloudflare Access) ----------
export const adminMe = () => api('/admin/me');
export const adminMenu = () => api('/admin/menu');
export const adminCreateProduct = (b) => api('/admin/products', { method: 'POST', body: b });
export const adminUpdateProduct = (id, b) => api(`/admin/products/${id}`, { method: 'PATCH', body: b });
export const adminDeleteProduct = (id) => api(`/admin/products/${id}`, { method: 'DELETE' });
export const adminUpdateBrand = (id, b) => api(`/admin/brands/${id}`, { method: 'PATCH', body: b });
export const adminCreateCategory = (b) => api('/admin/categories', { method: 'POST', body: b });
export const adminUpdateCategory = (id, b) => api(`/admin/categories/${id}`, { method: 'PATCH', body: b });
export const adminUpdateOption = (id, b) => api(`/admin/options/${id}`, { method: 'PATCH', body: b });
export const adminUpload = (file) => { const f = new FormData(); f.append('file', file); return api('/admin/upload', { method: 'POST', form: f }); };
export const adminReport = (range) => api(`/admin/report?range=${range}`);
export const adminPromos = () => api('/admin/promos');
export const adminCreatePromo = (b) => api('/admin/promos', { method: 'POST', body: b });
export const adminUpdatePromo = (id, b) => api(`/admin/promos/${id}`, { method: 'PATCH', body: b });
export const adminStore = () => api('/admin/store');
export const adminUpdateStore = (b) => api('/admin/store', { method: 'PATCH', body: b });
export const adminStaff = () => api('/admin/staff');
export const adminAddStaff = (b) => api('/admin/staff', { method: 'POST', body: b });
export const adminUpdateStaff = (id, b) => api(`/admin/staff/${id}`, { method: 'PATCH', body: b });
export const adminOrders = (params) => api('/admin/orders?' + new URLSearchParams(params));
export const adminOrder = (id) => api(`/admin/orders/${id}`);
export const adminRiders = () => api('/admin/riders');
export const adminAddRider = (b) => api('/admin/riders', { method: 'POST', body: b });
export const adminUpdateRider = (id, b) => api(`/admin/riders/${id}`, { method: 'PATCH', body: b });
export const adminCustomers = (params) => api('/admin/customers?' + new URLSearchParams(params));
export const adminCustomer = (id) => api(`/admin/customers/${id}`);
export const adminShifts = (range) => api(`/admin/shifts?range=${range}`);
export const adminAudit = (days = 30) => api(`/admin/audit?days=${days}`);
export const adminBackups = () => api('/admin/backups');
export const adminBackupNow = () => api('/admin/backups', { method: 'POST' });
export const adminBlocked = () => api('/admin/blocked');
export const adminBlock = (phone, reason) => api('/admin/blocked', { method: 'POST', body: { phone, reason } });
export const adminUnblock = (phone) => api(`/admin/blocked/${encodeURIComponent(phone)}`, { method: 'DELETE' });
export const adminTickets = (status) => api('/admin/tickets' + (status ? `?status=${status}` : ''));
export const adminResolveTicket = (id, body) => api(`/admin/tickets/${id}`, { method: 'PATCH', body });
export const adminRatings = () => api('/admin/ratings');
export const adminDayCloses = () => api('/admin/day-closes');
export const adminChannels = (range) => api(`/admin/channels?range=${range}`);
export const adminSaveChannel = (body) => api('/admin/channels', { method: 'PUT', body });
export const adminTelegram = () => api('/admin/telegram');
export const adminTelegramDo = (step, body) => api(`/admin/telegram/${step}`, { method: 'POST', body });

// ---------- maps (Leaflet + OpenStreetMap tiles; change MAP_TILES in config.js to switch provider) ----------
export function kmBetween(a, b) {
  const r = (d) => d * Math.PI / 180, R = 6371;
  const x = Math.sin(r(b.lat - a.lat) / 2) ** 2 + Math.cos(r(a.lat)) * Math.cos(r(b.lat)) * Math.sin(r(b.lng - a.lng) / 2) ** 2;
  return 2 * R * Math.asin(Math.sqrt(x));
}
export const mapsDirections = (lat, lng) => `https://www.google.com/maps/dir/?api=1&destination=${lat},${lng}&travelmode=two-wheeler`;

// Is the branch open now, by its opening hours (Phnom Penh time)? No hours set = open while is_open is true.
export function isOpenNow(branch, at = new Date()) {
  if (!branch || !branch.is_open) return false;
  const hours = branch.open_hours || {};
  if (!Object.keys(hours).length) return true;
  const parts = new Intl.DateTimeFormat('en-US', { timeZone: TIME_ZONE, weekday: 'short', hour: '2-digit', minute: '2-digit', hourCycle: 'h23' }).formatToParts(at);
  const day = parts.find((p) => p.type === 'weekday').value.toLowerCase().slice(0, 3);
  const hm = parts.find((p) => p.type === 'hour').value + ':' + parts.find((p) => p.type === 'minute').value;
  return (hours[day] || []).some(([a, b]) => hm >= a && hm < b);
}
// Today's closing time in Phnom Penh, e.g. "22:00", or null.
export function closingToday(branch, at = new Date()) {
  const hours = (branch && branch.open_hours) || {};
  const day = new Intl.DateTimeFormat('en-US', { timeZone: TIME_ZONE, weekday: 'short' }).format(at).toLowerCase().slice(0, 3);
  const r = hours[day] || [];
  return r.length ? r[r.length - 1][1] : null;
}
