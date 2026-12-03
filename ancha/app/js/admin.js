// Owner app (Vietnamese). Sign-in is done by Cloudflare Access before this page loads.
import { money, fmtRiel, tr, esc, friendlyError, adminMe, adminMenu, adminCreateProduct, adminUpdateProduct, adminDeleteProduct,
  adminUpdateOption, adminUpdateBrand, adminCreateCategory, adminUpdateCategory, adminUpload, adminReport, adminPromos, adminCreatePromo, adminUpdatePromo, adminStore, adminUpdateStore,
  adminStaff, adminAddStaff, adminUpdateStaff, adminOrders, adminOrder, adminRiders, adminAddRider, adminUpdateRider, adminShifts, adminCustomers, adminCustomer, timeOf, dateTimeOf,
  staffLogin, staffLogout, staffPassword, adminTelegram, adminTelegramDo, adminAudit, adminBackups, adminBackupNow, adminBlocked, adminBlock, adminUnblock, adminTickets, adminResolveTicket, adminRatings, adminDayCloses, adminChannels, adminSaveChannel } from './api.js';
import { makeMap, icons } from './map.js';

const $app = document.getElementById('app');
const $layer = document.getElementById('layer');
const S = { me: null, sec: location.hash.replace('#', '') || 'overview', range: 'today', menu: null, report: null, promos: null, store: null, staff: null, cat: 'all', q: '', edit: null, confirmDel: false, newPromo: false, newStaff: false,
  of: { range: 'today', mode: '', status: '', q: '' }, olist: [], chRange: 'week', odetail: null, cf: { q: '', sort: 'recent' }, cdetail: null, clist: [], newRider: false, newPin: null, confirmPin: null, cashRange: 'week', storePin: null };
const SECS = [['overview', 'Tổng quan'], ['orders', 'Đơn hàng'], ['customers', 'Khách hàng'], ['brands', 'Thương hiệu'], ['menu', 'Menu'], ['options', 'Topping & tuỳ chọn'], ['promos', 'Mã khuyến mãi'],
  ['riders', 'Người giao'], ['cash', 'Đối soát tiền'], ['delivery', 'Cài đặt giao hàng'], ['feedback', 'Khiếu nại & đánh giá'], ['channels', 'Kênh bán'],
  ['telegram', 'Telegram'], ['staff', 'Nhân viên'], ['store', 'Cửa hàng & giờ mở'], ['system', 'Nhật ký & sao lưu']];
const KIND_VI = { wrong_item: 'Sai món/tuỳ chọn', missing_item: 'Thiếu món', late: 'Giao/làm quá chậm', damaged: 'Đổ, hỏng', rider: 'Về người giao', other: 'Khác' };
const CH_VI = { grab: 'GrabFood', foodpanda: 'foodpanda', walk_in: 'Bán tại quầy', other: 'Khác' };
const ppToday = () => new Date(Date.now() + 7 * 3600000).toISOString().slice(0, 10);
const ST_VI = { placed: ['Mới đặt', 'warn'], accepted: ['Đã nhận', 'warn'], preparing: ['Đang làm', 'warn'], ready: ['Xong, chờ lấy', 'gold'], out_for_delivery: ['Đang giao', 'gold'],
  delivery_failed: ['Giao thất bại', 'red'], completed: ['Hoàn tất', 'ok'], cancelled: ['Huỷ', 'grey'], assigned: ['Giao cho người giao', 'gold'] };
const FAIL_VI = { not_answering: 'không nghe máy', wrong_address: 'sai địa chỉ', customer_cancelled: 'khách huỷ', damaged: 'hỏng đồ', other: 'lý do khác' };
const stPill = (s) => { const [l, c] = ST_VI[s] || [s, 'grey']; return `<span class="pill ${c}">${l}</span>`; };
const DAYS = [['mon', 'Thứ 2'], ['tue', 'Thứ 3'], ['wed', 'Thứ 4'], ['thu', 'Thứ 5'], ['fri', 'Thứ 6'], ['sat', 'Thứ 7'], ['sun', 'Chủ nhật']];
const ROLES = { owner: 'Chủ quán', manager: 'Quản lý', barista: 'Barista' };
const VI_ERR = { bad_login: 'Email hoặc mật khẩu không đúng.', locked: 'Sai quá nhiều lần. Đợi 15 phút rồi thử lại.', wrong_password: 'Mật khẩu hiện tại không đúng.', weak_password: 'Mật khẩu cần ít nhất 10 ký tự và không trùng email.', rate_limited: 'Thử quá nhanh. Đợi 1 phút rồi thử lại.', telegram_token_missing: 'Chưa có token. Làm bước 1–2 bên dưới trước.', telegram_token_invalid: 'Telegram không nhận token này. Kiểm tra lại token trong Cloudflare.', telegram_webhook_failed: 'Telegram chưa kết nối được tới app, thử lại sau 1 phút.', telegram_not_linked: 'Chưa liên kết nhóm/chat này.', already_resolved: 'Khiếu nại này đã được xử lý.', already_closed: 'Hôm nay đã chốt két.', shift_open: 'Người giao chưa kết thúc ca.', already_confirmed: 'Ca này đã được xác nhận.', bad_input: 'Thông tin chưa hợp lệ, kiểm tra lại các ô.', duplicate: 'Đã tồn tại, hãy dùng tên hoặc mã khác.', forbidden: 'Tài khoản này không có quyền làm việc này.', bad_file_type: 'Chỉ nhận ảnh JPG, PNG hoặc WebP.', file_too_large: 'Ảnh lớn hơn 2 MB.', cannot_change_self: 'Bạn không thể tự gỡ quyền chủ quán của mình.', network: 'Mất kết nối mạng, thử lại.', not_staff: 'Email này chưa được thêm làm nhân viên.' };
const viErr = (err) => VI_ERR[err && err.key] || friendlyError(err);
const dollars = (c) => (c / 100).toFixed(2);
const toCents = (v) => { const n = Number(String(v).replace(',', '.')); return Number.isFinite(n) ? Math.round(n * 100) : NaN; };
function toast(msg, bad) { const el = document.createElement('div'); el.className = 'toast'; el.style.background = bad ? 'var(--danger)' : ''; el.setAttribute('role', 'status'); el.textContent = msg; document.body.appendChild(el); setTimeout(() => el.remove(), 3000); }

function shell(inner) {
  return `<div class="adm"><nav class="side" aria-label="Quản trị"><div class="logo"><img class="mark" src="/icons/logo-mark.webp" alt=""><b>An cha</b></div>
    ${SECS.map(([k, l]) => `<button data-sec="${k}" ${S.sec === k ? 'aria-current="page"' : ''}>${l}</button>`).join('')}
    <div class="who">${esc(S.me.email)}<br>${esc(ROLES[S.me.role] || S.me.role)} · <button class="linkbtn" data-logout>Đăng xuất</button></div></nav>
    <main class="main">${inner}</main></div>`;
}
async function render() {
  location.hash = S.sec;
  const views = { brands, overview, orders, customers, feedback, channels, system, telegram, menu, options, promos, riders, cash, delivery, staff, store };
  try { $app.innerHTML = shell(await (views[S.sec] || overview)()); if (S.sec === 'delivery') mountStoreMap(); }
  catch (err) { if (err.key === 'access_redirect') return signIn(); $app.innerHTML = shell(`<div class="err">${esc(viErr(err))}</div>`); }
  $layer.innerHTML = S.edit ? editor() : '';
}

// ---------- overview ----------
function chart(series) {
  let data = series, labels = series.map((s) => s.label);
  if (S.range === 'today') { data = series.slice(7, 23); labels = labels.slice(7, 23); }
  const vals = data.map((d) => d.orders); const W = 640, H = 220, pl = 32, pb = 24, pt = 12;
  const max = Math.max(5, Math.ceil(Math.max(...vals, 0) / 5) * 5); const bw = (W - pl - 8) / vals.length; const peak = vals.indexOf(Math.max(...vals));
  const every = vals.length > 16 ? 3 : 1;
  return `<svg class="chart" viewBox="0 0 ${W} ${H}" role="img" aria-label="Số đơn">
    ${[0, max / 2, max].map((v) => { const y = pt + (H - pt - pb) * (1 - v / max); return `<line class="gl" x1="${pl}" x2="${W - 4}" y1="${y}" y2="${y}"/><text x="${pl - 6}" y="${y + 3}" text-anchor="end">${v}</text>`; }).join('')}
    ${vals.map((v, i) => { const h = (H - pt - pb) * v / max; const x = pl + i * bw + bw * .18; return `<rect class="b ${v && i === peak ? 'peak' : ''}" x="${x.toFixed(1)}" y="${(H - pb - h).toFixed(1)}" width="${(bw * .64).toFixed(1)}" height="${h.toFixed(1)}" rx="3"><title>${labels[i]}: ${v} đơn</title></rect>${i % every === 0 ? `<text x="${(x + bw * .32).toFixed(1)}" y="${H - 7}" text-anchor="middle">${labels[i]}${S.range === 'today' ? 'h' : ''}</text>` : ''}`; }).join('')}
  </svg>`;
}
function delta(cur, prev, fmt) {
  if (!prev) return cur ? '<em class="up">mới có số liệu</em>' : '<em>chưa có đơn</em>';
  const d = cur - prev; const word = { today: 'hôm qua', week: '7 ngày trước', month: '30 ngày trước' }[S.range];
  return `<em class="${d >= 0 ? 'up' : 'down'}">${d >= 0 ? '+' : '−'}${fmt(Math.abs(d))} so với ${word}</em>`;
}
async function overview() {
  S.report = await adminReport(S.range);
  const r = S.report, c = r.current, p = r.previous;
  const maxTop = r.top.length ? r.top[0].qty : 1;
  return `<div class="mhead"><h1>Tổng quan</h1><div class="filters">${[['today', 'Hôm nay'], ['week', '7 ngày'], ['month', '30 ngày']].map(([k, l]) => `<button class="chip" data-range="${k}" aria-pressed="${S.range === k}">${l}</button>`).join('')}</div></div>
    <div class="kpis">
      <div class="kpi"><small>Doanh thu (đơn đã nhận)</small><strong class="num">${money(c.revenue)}</strong>${delta(c.revenue, p.revenue, money)}</div>
      <div class="kpi"><small>Số đơn</small><strong class="num">${c.orders}</strong>${delta(c.orders, p.orders, (x) => x)}</div>
      <div class="kpi"><small>Giá trị trung bình / đơn</small><strong class="num">${money(c.avg)}</strong>${delta(c.avg, p.avg, money)}</div>
      <div class="kpi"><small>Điểm đã cộng</small><strong class="num">${r.points}</strong><em>cho ${r.points_customers} khách${c.cancelled ? ` · ${c.cancelled} đơn bị huỷ` : ''}</em></div>
    </div>
    <div class="grid2"><div class="panel"><h2>Số đơn ${S.range === 'today' ? 'theo giờ (7h–22h)' : 'theo ngày'}<span class="muted small" style="font-weight:500">cột vàng = cao nhất</span></h2>${chart(r.series)}</div>
      <div class="panel"><h2>Món bán chạy</h2>${r.top.length ? `<div class="top5">${r.top.map((t) => `<div><img src="${esc(t.image || '/icons/logo-mark.webp')}" alt=""><div style="min-width:0"><b class="small">${esc(tr(t.name))}</b><div class="hbar"><span style="width:${(t.qty / maxTop * 100).toFixed(0)}%"></span></div></div><b class="num">${t.qty}</b></div>`).join('')}</div>` : '<p class="muted">Chưa có đơn trong khoảng này.</p>'}</div></div>
    ${(r.by_brand || []).length > 1 ? `<div class="panel"><h2>Theo thương hiệu</h2><div class="tablewrap"><table><thead><tr><th>Thương hiệu</th><th>Đơn có món</th><th>Số món</th><th>Tiền món</th></tr></thead><tbody>${r.by_brand.map((b) => `<tr><td>${esc(b.name ? tr(b.name) : 'Khác')}</td><td class="num">${b.orders}</td><td class="num">${b.qty}</td><td class="num">${money(b.sales)}</td></tr>`).join('')}</tbody></table></div><p class="muted small">Tiền món chưa trừ giảm giá và phí giao. Một đơn có món của 2 thương hiệu được đếm ở cả hai.</p></div>` : ''}
    <p class="small">${r.refunds ? `Hoàn tiền: <b class="num">${money(r.refunds_cents)}</b> (${r.refunds} lần) · ` : ''}${r.rating && r.rating.n ? `Đánh giá: <b class="num">${r.rating.avg}★</b> từ ${r.rating.n} đơn` : 'Chưa có đánh giá'} · <a href="#feedback">xem chi tiết</a></p>
    <p class="muted small">Doanh thu chỉ tính đơn khách đã nhận (Picked up), chưa trừ hoàn tiền. Giờ theo giờ Phnom Penh.</p>`;
}

// ---------- orders ----------
async function orders() {
  const f = S.of;
  const r = await adminOrders({ range: f.range, ...(f.mode ? { mode: f.mode } : {}), ...(f.status ? { status: f.status } : {}), ...(f.q ? { q: f.q } : {}) });
  const tt = r.totals; S.olist = r.orders;
  return `<div class="mhead"><h1>Đơn hàng</h1><button class="btn line" data-ocsv>Tải CSV</button><div class="filters">${[['today', 'Hôm nay'], ['yesterday', 'Hôm qua'], ['week', '7 ngày'], ['month', '30 ngày']].map(([k, l]) => `<button class="chip" data-orange="${k}" aria-pressed="${f.range === k}">${l}</button>`).join('')}</div></div>
    <form id="ofilter" class="filters"><input class="inp" name="q" placeholder="Mã đơn hoặc số điện thoại" value="${esc(f.q)}" aria-label="Tìm đơn" style="max-width:240px">
      <select class="inp" name="mode" aria-label="Kiểu" style="width:auto"><option value="">Tự lấy + Giao</option><option value="pickup" ${f.mode === 'pickup' ? 'selected' : ''}>Tự lấy</option><option value="delivery" ${f.mode === 'delivery' ? 'selected' : ''}>Giao</option></select>
      <select class="inp" name="status" aria-label="Trạng thái" style="width:auto"><option value="">Mọi trạng thái</option>${[['open', 'Đang xử lý'], ['done', 'Hoàn tất'], ['failed', 'Giao thất bại'], ['cancelled', 'Huỷ']].map(([k, l]) => `<option value="${k}" ${f.status === k ? 'selected' : ''}>${l}</option>`).join('')}</select>
      <button class="btn line sm">Lọc</button></form>
    <p class="small"><b class="num">${tt.count}</b> đơn · <b class="num">${tt.completed}</b> hoàn tất · doanh thu <b class="num">${money(tt.revenue_cents)}</b>${tt.delivery_fees_cents ? ` (gồm phí giao ${money(tt.delivery_fees_cents)})` : ''}</p>
    <div class="tablewrap"><table><thead><tr><th>Mã</th><th>Giờ</th><th>Khách</th><th>Kiểu</th><th>Người giao</th><th>Trạng thái</th><th style="text-align:right">Tổng</th></tr></thead><tbody>
      ${r.orders.map((o) => `<tr class="click" data-order="${esc(o.id)}" tabindex="0"><td><b class="num">${esc(o.code)}</b></td><td class="num">${esc(f.range === 'today' ? timeOf(o.created_at) : dateTimeOf(o.created_at))}</td><td>${esc(o.contact_name)}<div class="muted small num">${esc(o.contact_phone)}</div></td>
        <td>${o.mode === 'delivery' ? `<span class="pill gold">Giao${o.delivery_km ? ' ' + o.delivery_km + ' km' : ''}</span>` : '<span class="pill grey">Tự lấy</span>'}</td><td>${esc(o.rider_name || '—')}${o.signal_lost_seconds > 120 ? `<div class="muted small">mất tín hiệu ${Math.round(o.signal_lost_seconds / 60)} phút</div>` : ''}</td>
        <td>${stPill(o.status)}${o.fail_reason ? `<div class="muted small">${esc(FAIL_VI[o.fail_reason] || o.fail_reason)}</div>` : ''}</td><td class="num" style="text-align:right">${money(o.total_cents)}</td></tr>
        ${S.odetail && S.odetail.id === o.id ? `<tr><td colspan="7">${orderDetail(S.odetail)}</td></tr>` : ''}`).join('') || '<tr><td colspan="7" class="empty">Không có đơn nào khớp.</td></tr>'}
    </tbody></table></div><p class="muted small">Bấm vào một đơn để xem món, ai làm gì và lúc nào. Hiện tối đa 300 đơn mới nhất.</p>`;
}
function orderDetail(o) {
  return `<div class="odetail"><div class="spread"><b class="num">${esc(o.code)} · ${o.mode === 'delivery' ? 'Giao' : 'Tự lấy'}${o.rider_name ? ' · ' + esc(o.rider_name) : ''}</b>${stPill(o.status)}</div>
    <div class="small">${(o.order_items || []).map((i) => `${i.qty}× ${esc(tr(i.name_snapshot))}${(i.options_snapshot || []).length ? ` (${esc(i.options_snapshot.map((x) => (x.option && x.option.code) || tr(x.option)).join(', '))})` : ''} ${money(i.unit_price_cents * i.qty)}`).join(' · ')}</div>
    <div class="small">Tạm tính ${money(o.subtotal_cents)}${o.discount_cents ? ` · giảm ${money(o.discount_cents)} (${esc(o.promo_code || '')})` : ''}${o.delivery_fee_cents ? ` · phí giao ${money(o.delivery_fee_cents)}` : ''} · <b>Tổng ${money(o.total_cents)}</b>${o.cash_collected_cents != null ? ` · người giao đã thu ${money(o.cash_collected_cents)}` : ''}</div>
    ${o.mode === 'delivery' ? `<div class="small muted">${esc(o.delivery_address || '')}${o.delivery_note ? ' · “' + esc(o.delivery_note) + '”' : ''}${o.delivery_km ? ' · ' + o.delivery_km + ' km' : ''}${o.signal_gaps ? ` · mất tín hiệu ${o.signal_gaps} lần, tổng ${Math.round(o.signal_lost_seconds / 60)} phút` : ''}</div>` : ''}
    ${o.note ? `<div class="small">Ghi chú: ${esc(o.note)}</div>` : ''}
    <div class="tl num">${(o.order_events || []).map((e) => `<div><b>${esc(timeOf(e.created_at))}</b><span>${esc((ST_VI[e.status] || [e.status])[0])} · ${esc(e.actor)}${e.note ? ' · ' + esc(e.note) : ''}</span></div>`).join('')}</div></div>`;
}

// ---------- customers ----------
async function customers() {
  const f = S.cf;
  const r = await adminCustomers({ sort: f.sort, ...(f.q ? { q: f.q } : {}) });
  S.clist = r.customers; const tt = r.totals;
  return `<div class="mhead"><h1>Khách hàng</h1><button class="btn line" data-csv>Tải file CSV</button></div>
    <div class="kpis"><div class="kpi"><small>Khách đã đặt</small><strong class="num">${tt.customers}</strong><em>theo số điện thoại</em></div>
      <div class="kpi"><small>Khách quay lại</small><strong class="num">${tt.repeat}</strong><em>${tt.customers ? Math.round(tt.repeat / tt.customers * 100) : 0}% có từ 2 đơn hoàn tất</em></div>
      <div class="kpi"><small>Khách mới 30 ngày</small><strong class="num">${tt.new_30d}</strong><em>đơn đầu tiên trong 30 ngày</em></div>
      <div class="kpi"><small>Tổng đã chi</small><strong class="num">${money(tt.spent_cents)}</strong><em>đơn hoàn tất</em></div></div>
    <form id="cfilter" class="filters"><input class="inp" name="q" placeholder="Tên hoặc số điện thoại" value="${esc(f.q)}" aria-label="Tìm khách" style="max-width:240px">
      <select class="inp" name="sort" style="width:auto" aria-label="Sắp xếp">${[['recent', 'Mua gần nhất'], ['spent', 'Chi nhiều nhất'], ['orders', 'Nhiều đơn nhất']].map(([k, l]) => `<option value="${k}" ${f.sort === k ? 'selected' : ''}>${l}</option>`).join('')}</select><button class="btn line sm">Lọc</button></form>
    <div class="tablewrap"><table><thead><tr><th>Khách</th><th>Số đơn</th><th style="text-align:right">Đã chi</th><th>Giao</th><th>Điểm</th><th>Lần đầu</th><th>Gần nhất</th></tr></thead><tbody>
      ${S.clist.map((c) => `<tr class="click" data-cust="${esc(c.id)}" tabindex="0"><td><b>${esc(c.full_name || '—')}</b><div class="muted small num">${esc(c.phone)}</div></td>
        <td class="num">${c.orders}${c.completed !== c.orders ? ` <span class="muted small">(${c.completed} xong)</span>` : ''}</td><td class="num" style="text-align:right">${money(c.spent)}</td>
        <td class="num">${c.deliveries || '—'}</td><td class="num">${c.points}</td><td class="num small">${esc(dateTimeOf(c.first_at))}</td><td class="num small">${esc(dateTimeOf(c.last_at))}</td></tr>
        ${S.cdetail && S.cdetail.id === c.id ? `<tr><td colspan="7">${custDetail(S.cdetail)}</td></tr>` : ''}`).join('') || '<tr><td colspan="7" class="empty">Chưa có khách nào đặt online.</td></tr>'}
    </tbody></table></div>
    <p class="muted small">Chỉ gồm khách đặt qua app online. Khách mua tại quầy không qua app và khách đặt qua Grab không có ở đây. Số điện thoại là dữ liệu cá nhân của khách: chỉ dùng để phục vụ đơn hàng, không chia sẻ hay bán cho bên khác.</p>`;
}
function custDetail(c) {
  return `<div class="odetail"><div class="spread"><b>${esc(c.full_name || '—')} · <span class="num">${esc(c.phone)}</span></b><span class="pill gold num">${c.points} điểm</span></div>
    ${c.favourites.length ? `<div class="small">Hay uống: ${c.favourites.map((x) => `${esc(tr(x.name))} ×${x.qty}`).join(' · ')}</div>` : ''}
    ${c.orders.find((o) => o.delivery_address) ? `<div class="small muted">Địa chỉ giao gần nhất: ${esc(c.orders.find((o) => o.delivery_address).delivery_address)}</div>` : ''}
    <div class="tl num">${c.orders.map((o) => `<div><b>${esc(dateTimeOf(o.created_at))}</b><span>${esc(o.code)} · ${o.mode === 'delivery' ? 'Giao' : 'Tự lấy'} · ${money(o.total_cents)} · ${esc((ST_VI[o.status] || [o.status])[0])}</span></div>`).join('')}</div></div>`;
}
function saveCsv(name, rows) {
  const cell = (v) => { const s = String(v ?? ''); return /[",\n]/.test(s) ? '"' + s.replace(/"/g, '""') + '"' : s; };
  const blob = new Blob(['\ufeff' + rows.map((r) => r.map(cell).join(',')).join('\n')], { type: 'text/csv;charset=utf-8' });
  const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = name;
  document.body.appendChild(a); a.click(); setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 1000);
}
// Price list for the owner to check line by line against the shop's official prices.
async function priceCsv() {
  const m = await ensureMenu(true);
  const size = m.groups.find((g) => tr(g.name) === 'Size');
  const large = size ? Math.max(0, ...size.options.map((o) => o.price_delta_cents)) : 0;
  const cat = (id) => { const c = m.categories.find((x) => x.id === id); return c ? tr(c.name) : ''; };
  const rows = [['Nhom', 'Mon (EN)', 'Mon (KM)', 'Gia Small USD', 'Gia Large USD', 'Dang ban', 'Ban chay', 'Dung? (chu quan ghi)', 'Gia dung neu sai']];
  for (const p of m.products) {
    const hasSize = size && (m.productGroups[p.id] || []).includes(size.id);
    rows.push([cat(p.category_id), tr(p.name), p.name.km || '', dollars(p.base_price_cents), hasSize ? dollars(p.base_price_cents + large) : '', p.is_active ? 'co' : 'an', p.is_best ? 'co' : '', '', '']);
  }
  rows.push([]); rows.push(['Tuy chon', 'Lua chon', '', 'Cong them USD', '', 'Dang dung', '', 'Dung? (chu quan ghi)', 'Gia dung neu sai']);
  for (const g of m.groups) for (const o of g.options) rows.push([tr(g.name), tr(o.name) + (o.name.code ? ' ' + o.name.code : ''), '', dollars(o.price_delta_cents), '', o.is_active ? 'co' : 'an', '', '', '']);
  saveCsv(`ancha-bang-gia-${new Date().toISOString().slice(0, 10)}.csv`, rows);
}
function downloadCsv() {
  const cell = (v) => { const s = String(v ?? ''); return /[",\n]/.test(s) ? '"' + s.replace(/"/g, '""') + '"' : s; };
  const head = ['Ten', 'Dien thoai', 'So don', 'Don hoan tat', 'Da chi (USD)', 'Don giao', 'Diem', 'Lan dau', 'Gan nhat'];
  const rows = S.clist.map((c) => [c.full_name, c.phone, c.orders, c.completed, (c.spent / 100).toFixed(2), c.deliveries, c.points, c.first_at, c.last_at]);
  const blob = new Blob(['\ufeff' + [head, ...rows].map((r) => r.map(cell).join(',')).join('\n')], { type: 'text/csv;charset=utf-8' });
  const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = `ancha-khach-hang-${new Date().toISOString().slice(0, 10)}.csv`;
  document.body.appendChild(a); a.click(); setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 1000);
}

// ---------- complaints and ratings ----------
async function feedback() {
  const [tickets, rt] = await Promise.all([adminTickets(), adminRatings()]);
  const open = tickets.filter((x) => x.status === 'open'), done = tickets.filter((x) => x.status !== 'open');
  const s = rt.summary || {};
  return `<div class="mhead"><h1>Khiếu nại & đánh giá</h1></div>
    <div class="kpis"><div class="kpi"><small>Khiếu nại đang chờ</small><strong class="num">${open.length}</strong><em>${open.length ? 'trả lời trong ngày' : 'không có'}</em></div>
      <div class="kpi"><small>Điểm món</small><strong class="num">${s.avg ?? '—'}${s.avg ? '★' : ''}</strong><em>${s.n || 0} đánh giá</em></div>
      <div class="kpi"><small>Điểm người giao</small><strong class="num">${s.rider_avg ?? '—'}${s.rider_avg ? '★' : ''}</strong><em>đơn giao</em></div></div>
    <h2>Đang chờ xử lý</h2>
    ${open.map((x) => `<form class="panel" data-ticket="${esc(x.id)}"><div class="spread"><b class="num">${esc(x.code)} · ${esc(KIND_VI[x.kind] || x.kind)}</b><span class="muted small">${esc(dateTimeOf(x.created_at))}</span></div>
      <span>“${esc(x.message)}”</span><span class="muted small">${esc(x.contact_name)} · <span class="num">${esc(x.contact_phone)}</span> · đơn ${money(x.total_cents)}${x.rider_name ? ' · người giao ' + esc(x.rider_name) : ''}</span>
      <div class="two"><label class="field">Trả lời khách<input class="inp" name="reply" maxlength="500" placeholder="Xin lỗi anh/chị…"></label>
        <label class="field">Hoàn tiền ($) <small>tối đa ${money(x.total_cents)}${x.order_status !== 'completed' ? ', chỉ cho đơn đã hoàn tất' : ''}</small><input class="inp num" name="refund" inputmode="decimal" value="0"></label></div>
      <div class="row"><button class="btn" name="st" value="resolved">Giải quyết</button><button class="btn ghost" name="st" value="rejected">Từ chối</button></div></form>`).join('') || '<p class="muted">Không có khiếu nại nào đang chờ.</p>'}
    ${done.length ? `<h2>Đã xử lý</h2><div class="tablewrap"><table><thead><tr><th>Đơn</th><th>Loại</th><th>Nội dung</th><th>Trả lời</th><th style="text-align:right">Hoàn</th><th>Người xử lý</th></tr></thead><tbody>
      ${done.map((x) => `<tr><td class="num">${esc(x.code)}</td><td>${esc(KIND_VI[x.kind] || x.kind)}</td><td>${esc(x.message)}</td><td>${esc(x.reply || '')} ${x.status === 'rejected' ? '<span class="pill grey">từ chối</span>' : ''}</td><td class="num" style="text-align:right">${x.refund_cents ? money(x.refund_cents) : '—'}</td><td class="small">${esc(x.resolved_by || '')}</td></tr>`).join('')}</tbody></table></div>` : ''}
    <h2>Đánh giá gần đây</h2>
    <div class="tablewrap"><table><thead><tr><th>Đơn</th><th>Món</th><th>Người giao</th><th>Nhận xét</th><th>Lúc</th></tr></thead><tbody>
      ${(rt.recent || []).map((g) => `<tr><td class="num">${esc(g.code)}</td><td>${'★'.repeat(g.stars)}</td><td>${g.rider_stars ? '★'.repeat(g.rider_stars) + ' ' + esc(g.rider_name || '') : '—'}</td><td>${esc(g.comment || '')}</td><td class="small num">${esc(dateTimeOf(g.created_at))}</td></tr>`).join('') || '<tr><td colspan="5" class="empty">Chưa có đánh giá.</td></tr>'}
    </tbody></table></div><p class="muted small">Hoàn tiền trả bằng tiền mặt tại quầy (hoặc người giao mang tới); số tiền được trừ khi chốt két cuối ngày.</p>`;
}

// ---------- sales channels ----------
async function channels() {
  const r = await adminChannels(S.chRange);
  const sums = {}; for (const x of r.rows) { const s = sums[x.channel] = sums[x.channel] || { orders: 0, gross: 0, net: 0 }; s.orders += x.orders; s.gross += x.gross_cents; s.net += x.net_cents; }
  const own = r.own_app;
  return `<div class="mhead"><h1>Kênh bán</h1><div class="filters">${[['week', '7 ngày'], ['month', '30 ngày']].map(([k, l]) => `<button class="chip" data-chrange="${k}" aria-pressed="${S.chRange === k}">${l}</button>`).join('')}</div></div>
    <div class="tablewrap"><table><thead><tr><th>Kênh</th><th style="text-align:right">Đơn</th><th style="text-align:right">Doanh thu</th><th style="text-align:right">Quán thực nhận</th><th style="text-align:right">Thực nhận / đơn</th></tr></thead><tbody>
      <tr><td><b>App An cha</b> <span class="muted small">tự động</span></td><td class="num" style="text-align:right">${own.n}</td><td class="num" style="text-align:right">${money(own.gross)}</td><td class="num" style="text-align:right">${money(own.gross - own.rider_pay)}</td><td class="num" style="text-align:right">${own.n ? money(Math.round((own.gross - own.rider_pay) / own.n)) : '—'}</td></tr>
      ${Object.entries(sums).map(([c, s]) => `<tr><td><b>${esc(CH_VI[c] || c)}</b></td><td class="num" style="text-align:right">${s.orders}</td><td class="num" style="text-align:right">${money(s.gross)}</td><td class="num" style="text-align:right">${money(s.net)}</td><td class="num" style="text-align:right">${s.orders ? money(Math.round(s.net / s.orders)) : '—'}</td></tr>`).join('')}
    </tbody></table></div>
    <p class="muted small">App An cha: thực nhận = tiền đơn hoàn tất − tiền công người giao (chưa trừ nguyên liệu, lương quầy). Kênh khác: nhập “thực nhận” từ báo cáo của Grab/foodpanda (sau hoa hồng) hoặc sổ quầy.</p>
    <form id="chform" class="panel"><h2>Nhập số liệu một ngày</h2><div class="two"><label class="field">Ngày<input class="inp" type="date" name="day" required value="${ppToday()}"></label>
      <label class="field">Kênh<select class="inp" name="channel">${Object.entries(CH_VI).map(([k, l]) => `<option value="${k}">${l}</option>`).join('')}</select></label></div>
      <div class="two"><label class="field">Số đơn<input class="inp num" name="orders" inputmode="numeric" required value="0"></label><label class="field">Doanh thu ($)<input class="inp num" name="gross" inputmode="decimal" required value="0"></label></div>
      <label class="field">Quán thực nhận ($) <small>sau hoa hồng</small><input class="inp num" name="net" inputmode="decimal" required value="0"></label><button class="btn">Lưu</button></form>
    <div class="tablewrap"><table><thead><tr><th>Ngày</th><th>Kênh</th><th style="text-align:right">Đơn</th><th style="text-align:right">Doanh thu</th><th style="text-align:right">Thực nhận</th></tr></thead><tbody>
      ${r.rows.map((x) => `<tr><td class="num">${esc(x.day)}</td><td>${esc(CH_VI[x.channel] || x.channel)}</td><td class="num" style="text-align:right">${x.orders}</td><td class="num" style="text-align:right">${money(x.gross_cents)}</td><td class="num" style="text-align:right">${money(x.net_cents)}</td></tr>`).join('') || '<tr><td colspan="5" class="empty">Chưa nhập ngày nào.</td></tr>'}
    </tbody></table></div>`;
}

// ---------- Telegram ----------
async function telegram() {
  const s = await adminTelegram();
  const step = (n, done, title, body) => `<div class="panel tgstep ${done ? 'done' : ''}"><h2><span class="pill ${done ? 'ok' : 'grey'}">${done ? '✓ xong' : 'Bước ' + n}</span> ${title}</h2>${body}</div>`;
  const linkBox = (purpose, label, where) => `${S.tgCode && S.tgCode.purpose === purpose ? `<div class="pinbox"><b>Gửi lệnh này ${where}: <span class="num">/link ${esc(S.tgCode.code)}</span></b><span class="small">Mã dùng 1 lần, hết hạn sau 15 phút.</span></div>` : ''}
    <div class="row" style="flex-wrap:wrap"><button class="btn line sm" data-tglink="${purpose}">${(purpose === 'counter' ? s.counter_linked : s.owner_linked) ? 'Liên kết lại' : 'Tạo mã liên kết'}</button>
    ${(purpose === 'counter' ? s.counter_linked : s.owner_linked) ? `<button class="btn ghost sm" data-tgtest="${purpose}">Gửi tin thử</button><button class="btn ghost sm" data-tgunlink="${purpose}">Bỏ liên kết</button>` : ''}</div>`;
  return `<div class="mhead"><h1>Telegram</h1></div>
    <p class="muted small">Bot dùng để: khách xác minh số điện thoại (thay OTP, miễn phí), báo đơn mới vào nhóm quầy, gửi khiếu nại, lệch két và lỗi hệ thống cho chủ quán. Token của bot chỉ nằm trong Cloudflare, không ai thấy trong app.</p>
    ${step(1, s.token_set, 'Tạo bot', `<ol class="small"><li>Mở Telegram, tìm <b>@BotFather</b> (có dấu xác minh xanh), bấm Start.</li><li>Gửi <b>/newbot</b>. Đặt tên hiển thị, ví dụ <i>An cha 安茶</i>.</li><li>Đặt username kết thúc bằng <b>bot</b>, ví dụ <i>ancha_order_bot</i>.</li><li>BotFather trả về một <b>token</b> dạng <span class="num">123456789:AA…</span>. Không gửi token này cho ai, kể cả qua chat.</li></ol>`)}
    ${step(2, s.token_set, 'Dán token vào Cloudflare', `<ol class="small"><li>Vào <b>dash.cloudflare.com</b> → Workers &amp; Pages → <b>camnow</b> → Settings → Variables and Secrets.</li><li>Bấm <b>Add</b>, chọn loại <b>Secret</b>, tên <b class="num">TELEGRAM_BOT_TOKEN</b>, giá trị là token ở bước 1. Bấm Deploy.</li><li>Quay lại trang này và tải lại.</li></ol>${s.token_set ? '' : '<div class="err">Chưa thấy token trong Cloudflare.</div>'}`)}
    ${step(3, !!s.bot, 'Kết nối bot với app', s.token_set ? `<span class="small">${s.bot ? 'Bot: <b>@' + esc(s.bot) + '</b>. Bấm lại nếu đổi token.' : 'Một lần duy nhất.'}</span><button class="btn" data-tgsetup ${S.me.role === 'owner' ? '' : 'disabled'}>Kết nối bot</button>` : '<span class="muted small">Làm bước 2 trước.</span>')}
    ${step(4, s.counter_linked, 'Nhóm Telegram của quầy', s.bot ? `<span class="small">Tạo nhóm Telegram cho nhân viên quầy, thêm <b>@${esc(s.bot)}</b> vào nhóm, rồi gửi mã liên kết vào nhóm. Đơn mới, giao thất bại, đơn tự huỷ sẽ hiện trong nhóm.</span>${linkBox('counter', 'quầy', 'vào nhóm quầy')}` : '<span class="muted small">Làm bước 3 trước.</span>')}
    ${step(5, s.owner_linked, 'Tin riêng cho chủ quán', s.bot ? `<span class="small">Mở chat riêng với <b>@${esc(s.bot)}</b>, bấm Start, rồi gửi mã. Khiếu nại, lệch két, lỗi hệ thống sẽ gửi vào đây.</span>${linkBox('owner', 'chủ quán', 'trong chat riêng với bot')}` : '<span class="muted small">Làm bước 3 trước.</span>')}
    ${s.bot ? '<p class="small">Khách sẽ thấy nút <b>Verify with Telegram</b> ở Account, Orders và Rewards. Khách đã xác minh nhận cập nhật đơn qua Telegram.</p>' : ''}`;
}

// ---------- audit, backups, blocked numbers ----------
async function system() {
  const [log, backups, blocked] = await Promise.all([adminAudit(30), adminBackups(), adminBlocked()]);
  return `<div class="mhead"><h1>Nhật ký & sao lưu</h1></div>
    <div class="grid2"><div class="panel"><h2>Sao lưu dữ liệu</h2><span class="muted small">Tự động 3:00 sáng mỗi ngày (giờ Phnom Penh), giữ 30 bản gần nhất, không ai tải được qua mạng.</span>
      ${backups.length ? backups.slice(0, 7).map((b) => `<div class="spread small"><span class="num">${esc(dateTimeOf(b.created_at))}</span><span class="num">${b.rows_count} dòng · ${(b.bytes / 1024).toFixed(0)} KB</span></div>`).join('') : '<p class="muted small">Chưa có bản sao lưu nào.</p>'}
      ${S.me.role === 'owner' ? '<button class="btn line sm" data-backup>Sao lưu ngay</button>' : ''}</div>
    <div class="panel"><h2>Số bị chặn giao hàng</h2><span class="muted small">Số có 2 lần “không nghe máy” trong 30 ngày tự bị chặn. Khách vẫn đặt tự lấy được.</span>
      ${blocked.map((b) => `<div class="spread small"><span><b class="num">${esc(b.phone)}</b> · ${esc(b.reason)} <span class="muted">(${esc(b.created_by)})</span></span><button class="btn ghost sm" data-unblock="${esc(b.phone)}">Bỏ chặn</button></div>`).join('') || '<p class="muted small">Không có số nào.</p>'}
      <form id="blockform" class="row"><input class="inp num" name="phone" placeholder="012 345 678" required aria-label="Số điện thoại"><input class="inp" name="reason" placeholder="Lý do" aria-label="Lý do"><button class="btn sm">Chặn</button></form></div></div>
    <h2>Nhật ký thao tác (30 ngày)</h2>
    <div class="tablewrap"><table><thead><tr><th>Lúc</th><th>Ai</th><th>Việc</th><th>Đối tượng</th><th>Chi tiết</th></tr></thead><tbody>
      ${log.map((x) => `<tr><td class="small num">${esc(dateTimeOf(x.created_at))}</td><td class="small">${esc(x.actor)}</td><td>${esc(x.action)}</td><td class="small num">${esc(x.target || '')}</td><td class="small"><code class="logd">${esc((x.detail || '').slice(0, 160))}</code></td></tr>`).join('') || '<tr><td colspan="5" class="empty">Chưa có thao tác nào.</td></tr>'}
    </tbody></table></div>`;
}

// ---------- riders ----------
async function riders() {
  const list = await adminRiders();
  return `<div class="mhead"><h1>Người giao</h1><button class="btn" data-newrider>${S.newRider ? 'Đóng' : '+ Thêm người giao'}</button></div>
    ${S.newPin ? `<div class="pinbox"><b>Mã PIN của ${esc(S.newPin.name)}: <span class="num">${esc(S.newPin.pin)}</span></b><span class="small">Đọc mã này cho người giao. Mã chỉ hiện một lần, hệ thống chỉ lưu dạng mã hoá. Quên thì bấm “Đặt lại PIN”.</span>
      <span class="small">Người giao mở <b>${esc(location.origin)}/rider</b> trên điện thoại, đăng nhập bằng số điện thoại + PIN, rồi “Thêm vào màn hình chính”.</span><button class="btn ghost sm" data-pinok>Đã ghi lại</button></div>` : ''}
    ${S.newRider ? `<form id="riderform" class="panel"><h2>Người giao mới</h2><div class="two"><label class="field">Tên<input class="inp" name="name" required maxlength="40"></label>
      <label class="field">Số điện thoại<input class="inp num" name="phone" required inputmode="tel" placeholder="012 345 678"></label></div><button class="btn">Thêm và tạo PIN</button></form>` : ''}
    <div class="tablewrap"><table><thead><tr><th>Tên</th><th>Điện thoại</th><th>Ca</th><th>Giao hôm nay</th><th>TB / chuyến</th><th>Thất bại</th><th>Mất tín hiệu</th><th></th><th>Hoạt động</th></tr></thead><tbody>
      ${list.map((r) => `<tr><td><b>${esc(r.name)}</b>${r.locked_until && r.locked_until > new Date().toISOString() ? ' <span class="pill red">Đang khoá do sai PIN</span>' : ''}</td><td class="num">${esc(r.phone)}</td>
        <td>${r.shift_started_at ? `<span class="pill ok">Trong ca từ ${esc(timeOf(r.shift_started_at))}</span>` : '<span class="pill grey">Nghỉ</span>'}</td><td class="num">${r.delivered_today}</td><td class="num">${r.avg_trip_min == null ? '—' : r.avg_trip_min + ' phút'}</td>
        <td class="num">${r.failed_today}</td><td class="num">${r.signal_lost_s_today ? Math.round(r.signal_lost_s_today / 60) + ' phút' : '—'}</td>
        <td><button class="btn line sm" data-resetpin="${esc(r.id)}" data-name="${esc(r.name)}">${S.confirmPin === r.id ? 'Bấm lần nữa' : 'Đặt lại PIN'}</button></td>
        <td><button class="tg" role="switch" aria-checked="${!!r.is_active}" data-rideract="${esc(r.id)}" aria-label="Hoạt động: ${esc(r.name)}"></button></td></tr>`).join('') || '<tr><td colspan="9" class="empty">Chưa có người giao nào.</td></tr>'}
    </tbody></table></div>
    <p class="muted small">“Mất tín hiệu” là tổng thời gian app người giao không gửi vị trí trong lúc đang giao, thường do mở Google Maps toàn màn hình. Con số cao nghĩa là khách nhìn bản đồ đứng yên lâu. Tắt “Hoạt động” thì máy người đó bị đăng xuất ngay.</p>`;
}

// ---------- cash ----------
async function cash() {
  const [list, closes] = await Promise.all([adminShifts(S.cashRange), adminDayCloses()]);
  const conf = list.filter((s) => s.confirmed_at);
  const short = conf.reduce((a, s) => a + Math.min(0, (s.cash_received_cents || 0) - (s.cash_expected_cents || 0)), 0);
  return `<div class="mhead"><h1>Đối soát tiền mặt</h1><div class="filters">${[['week', '7 ngày'], ['month', '30 ngày']].map(([k, l]) => `<button class="chip" data-cashrange="${k}" aria-pressed="${S.cashRange === k}">${l}</button>`).join('')}</div></div>
    ${short ? `<div class="err">Tổng tiền thiếu trong khoảng này: <b class="num">${money(-short)}</b></div>` : ''}
    <div class="tablewrap"><table><thead><tr><th>Người giao</th><th>Ca</th><th>Đơn giao</th><th style="text-align:right">Phải nộp</th><th style="text-align:right">Đã nộp</th><th style="text-align:right">Chênh</th><th>Quầy xác nhận</th></tr></thead><tbody>
      ${list.map((s) => { const diff = s.confirmed_at ? (s.cash_received_cents || 0) - (s.cash_expected_cents || 0) : null; return `<tr><td><b>${esc(s.rider_name)}</b></td><td class="num">${esc(dateTimeOf(s.started_at))}${s.ended_at ? '–' + esc(timeOf(s.ended_at)) : ''}</td>
        <td class="num">${s.delivered}${s.failed ? ` <span class="muted small">(${s.failed} thất bại)</span>` : ''}</td><td class="num" style="text-align:right">${s.ended_at ? money(s.cash_expected_cents) : '<span class="muted">đang trong ca</span>'}</td>
        <td class="num" style="text-align:right">${s.confirmed_at ? money(s.cash_received_cents) : '<span class="muted">chưa nộp</span>'}</td>
        <td class="num" style="text-align:right">${diff === null ? '—' : diff === 0 ? '<span class="pill ok">khớp</span>' : `<span class="pill red">${diff > 0 ? '+' : '−'}${money(Math.abs(diff))}</span>`}</td>
        <td class="small">${s.confirmed_at ? esc(s.confirmed_by) + ' · ' + esc(timeOf(s.confirmed_at)) + (s.note ? ' · “' + esc(s.note) + '”' : '') : '—'}</td></tr>`; }).join('') || '<tr><td colspan="7" class="empty">Chưa có ca nào.</td></tr>'}
    </tbody></table></div><p class="muted small">“Phải nộp” do hệ thống tính từ các đơn đã giao thu tiền mặt. Quầy nhập số tiền thực nhận ở mục “Riders & cash” trên màn hình quầy.</p>
    <h2 style="margin-top:12px">Chốt két cuối ngày</h2>
    <div class="tablewrap"><table><thead><tr><th>Ngày</th><th style="text-align:right">Tự lấy (tiền mặt)</th><th style="text-align:right">Người giao nộp</th><th style="text-align:right">Hoàn tiền</th><th style="text-align:right">Phải có</th><th style="text-align:right">Đếm được</th><th style="text-align:right">Chênh</th><th>Người chốt</th></tr></thead><tbody>
      ${closes.map((c) => { const diff = c.counted_cents - c.expected_cents; return `<tr><td class="num">${esc(c.day)}</td><td class="num" style="text-align:right">${money(c.pickup_cash_cents)}</td><td class="num" style="text-align:right">${money(c.rider_cash_cents)}</td><td class="num" style="text-align:right">${c.refunds_cents ? '−' + money(c.refunds_cents) : '—'}</td>
        <td class="num" style="text-align:right">${money(c.expected_cents)}</td><td class="num" style="text-align:right">${money(c.counted_cents)}</td><td class="num" style="text-align:right">${diff === 0 ? '<span class="pill ok">khớp</span>' : `<span class="pill red">${diff > 0 ? '+' : '−'}${money(Math.abs(diff))}</span>`}</td><td class="small">${esc(c.closed_by)}${c.note ? ' · “' + esc(c.note) + '”' : ''}</td></tr>`; }).join('') || '<tr><td colspan="8" class="empty">Chưa chốt ngày nào. Quầy chốt ở “Riders & cash” → End of day.</td></tr>'}
    </tbody></table></div>`;
}

// ---------- delivery settings ----------
async function delivery() {
  S.store = await adminStore();
  const b = S.store, d = b.delivery_settings;
  const tiers = d.tiers.slice(0, 4); while (tiers.length < 4) tiers.push(['', '']);
  const riders = await adminRiders().catch(() => []);
  const onShift = riders.filter((r) => r.is_active && r.shift_started_at).length;
  const why = !b.accepts_delivery ? 'Giao hàng đang TẮT. Khách chỉ thấy “Pick up”. Tick “Bật giao hàng” bên dưới rồi bấm Lưu.'
    : !b.is_open ? 'Giao hàng đã bật nhưng cửa hàng đang tạm ngưng nhận đơn (mục Cửa hàng & giờ mở).'
    : !onShift ? 'Giao hàng đã bật nhưng chưa có người giao nào trong ca. Khách sẽ thấy “No rider available right now” cho tới khi một người bấm Start shift.' : '';
  return `<div class="mhead"><h1>Cài đặt giao hàng</h1></div>
    ${why ? `<div class="err">${why}</div>` : `<div class="pinbox" style="border-style:solid"><b>Khách đang chọn được Delivery</b><span class="small">${onShift} người giao trong ca.</span></div>`}
    <form id="delform" class="grid2">
      <div class="panel"><h2>Nhận đơn giao</h2>
        <div class="checks"><label><input type="checkbox" name="on" ${b.accepts_delivery ? 'checked' : ''}> Bật giao hàng</label></div>
        <span class="muted small">Dù đã bật, khách chỉ chọn được “Delivery” khi có ít nhất một người giao đang trong ca và còn trong giờ nhận đơn giao.</span>
        <div class="two"><label class="field">Bán kính tối đa (km đường đi)<input class="inp num" name="radius" inputmode="decimal" value="${d.radius_km}"></label>
          <label class="field">Đơn tối thiểu ($)<input class="inp num" name="min" inputmode="decimal" value="${dollars(d.min_cents)}"></label></div>
        <label class="field">Ngừng nhận đơn giao trước giờ đóng cửa (phút)<input class="inp num" name="cutoff" inputmode="numeric" value="${d.cutoff_min}"></label>
        <div class="two"><label class="field">Tiền công người giao mỗi chuyến ($)<input class="inp num" name="rpay" inputmode="decimal" value="${dollars(d.rider_pay_cents || 0)}"></label>
          <label class="field">Cộng thêm mỗi km ($)<input class="inp num" name="rkm" inputmode="decimal" value="${dollars(d.rider_pay_per_km_cents || 0)}"></label></div>
        <div class="field">Phí giao theo khoảng cách<div class="tiers">${tiers.map(([km, c], i) => `<div class="row small">đến <input class="inp num" name="tk${i}" inputmode="decimal" value="${km}" style="width:70px" aria-label="Đến km"> km · phí $<input class="inp num" name="tc${i}" inputmode="decimal" value="${c === '' ? '' : dollars(c)}" style="width:80px" aria-label="Phí"></div>`).join('')}</div>
          <span class="muted small">Để trống dòng không dùng. Khoảng cách = đường chim bay × 1,3.</span></div></div>
      <div class="panel"><h2>Vị trí cửa hàng</h2><span class="muted small">Đây là điểm tính khoảng cách và phí giao. Hiện đang là vị trí <b>gần đúng</b> (khu chợ Toul Tompoung). Kéo ghim đến đúng cửa quán rồi lưu.</span>
        <div id="storemap-slot" class="map"></div><span class="small num" id="storell">${S.storePin ? S.storePin.lat.toFixed(5) + ', ' + S.storePin.lng.toFixed(5) : (b.lat != null ? b.lat.toFixed(5) + ', ' + b.lng.toFixed(5) : 'chưa đặt')}</span></div>
      <div><button class="btn">Lưu cài đặt giao hàng</button></div></form>
    <p class="muted small">Link app người giao: <b>${esc(location.origin)}/rider</b></p>`;
}
async function mountStoreMap() {
  const slot = document.getElementById('storemap-slot'); if (!slot) return;
  const b = S.store; const start = S.storePin || { lat: b.lat ?? 11.544, lng: b.lng ?? 104.9165 };
  const el = document.createElement('div'); el.className = 'map'; slot.replaceWith(el);
  try {
    const { L, map } = await makeMap(el, start, 17);
    const mk = L.marker([start.lat, start.lng], { icon: icons(L).shop, draggable: true, title: 'Cửa hàng' }).addTo(map);
    const set = (ll) => { S.storePin = { lat: Number(ll.lat.toFixed(6)), lng: Number(ll.lng.toFixed(6)) }; mk.setLatLng(ll); const s = document.getElementById('storell'); if (s) s.textContent = S.storePin.lat.toFixed(5) + ', ' + S.storePin.lng.toFixed(5) + ' (chưa lưu)'; };
    mk.on('dragend', () => set(mk.getLatLng())); map.on('click', (e) => set(e.latlng));
  } catch (e) { el.innerHTML = '<p class="muted small" style="padding:12px">Không tải được bản đồ.</p>'; }
}

// ---------- menu ----------
async function ensureMenu(force) { if (!S.menu || force) S.menu = await adminMenu(); return S.menu; }
async function menu() {
  const m = await ensureMenu();
  const q = S.q.trim().toLowerCase();
  const rows = m.products.filter((p) => (S.cat === 'all' || p.category_id === S.cat) && (!q || tr(p.name).toLowerCase().includes(q)));
  const brandName = (c) => { const b = (m.brands || []).find((x) => x.id === c.brand_id); return (m.brands || []).length > 1 && b ? tr(b.name).split(' ')[0] + ' · ' : ''; };
  const catName = (id) => { const c = m.categories.find((x) => x.id === id); return c ? brandName(c) + tr(c.name) : '—'; };
  const large = m.groups.find((g) => tr(g.name) === 'Size');
  const largeDelta = large ? Math.max(0, ...large.options.map((o) => o.price_delta_cents)) : 0;
  return `<div class="mhead"><h1>Menu</h1><div class="row"><button class="btn line" data-pricecsv>Tải bảng giá để duyệt</button><button class="btn" data-new>+ Thêm món</button></div></div>
    <div class="filters"><input class="inp" id="mq" placeholder="Tìm món…" value="${esc(S.q)}" aria-label="Tìm món"><button class="chip" data-cat="all" aria-pressed="${S.cat === 'all'}">Tất cả · ${m.products.length}</button>${m.categories.map((c) => `<button class="chip" data-cat="${esc(c.id)}" aria-pressed="${S.cat === c.id}">${esc(brandName(c) + tr(c.name))}</button>`).join('')}</div>
    <div class="tablewrap"><table><thead><tr><th></th><th>Tên món</th><th>Nhóm</th><th>Small</th><th>Large</th><th>Trạng thái</th><th></th></tr></thead><tbody>
      ${rows.map((p) => `<tr><td><img class="th" src="${esc(p.image || '/icons/logo-mark.webp')}" alt="" loading="lazy"></td><td><b>${esc(tr(p.name))}</b>${p.is_best ? ' <span class="pill gold">Bán chạy</span>' : ''}${p.name.km ? `<div class="muted small km">${esc(p.name.km)}</div>` : ''}</td>
        <td>${esc(catName(p.category_id))}</td><td class="num">${money(p.base_price_cents)}</td><td class="num">${(m.productGroups[p.id] || []).includes(large && large.id) ? money(p.base_price_cents + largeDelta) : '—'}</td>
        <td>${p.is_active ? '<span class="pill ok">Đang bán</span>' : '<span class="pill grey">Đang ẩn</span>'}</td><td><button class="btn line sm" data-edit="${esc(p.id)}">Sửa</button></td></tr>`).join('') || '<tr><td colspan="7" class="empty">Không có món nào khớp.</td></tr>'}
    </tbody></table></div>
    <p class="muted small">Hết hàng trong ngày được bật/tắt ở màn hình quầy. Ở đây là ẩn hẳn khỏi menu.</p>`;
}
function editor() {
  const m = S.menu; const isNew = S.edit === 'new';
  const p = isNew ? { name: { en: '' }, category_id: m.categories[0] && m.categories[0].id, base_price_cents: 250, is_active: true, is_best: false, image: null, image_key: null } : m.products.find((x) => x.id === S.edit);
  const gsel = isNew ? m.groups.map((g) => g.id) : (m.productGroups[p.id] || []);
  const imgKey = S.pendingImage ? S.pendingImage.key : p.image_key; const imgUrl = S.pendingImage ? S.pendingImage.url : p.image;
  return `<div class="editor" data-close><aside aria-label="${isNew ? 'Thêm món' : 'Sửa món'}"><div class="spread"><h2 style="margin:0;font-family:var(--font-display)">${isNew ? 'Thêm món mới' : 'Sửa món'}</h2><button class="iconbtn" data-cancel aria-label="Đóng">✕</button></div>
    <form id="pform" class="stack" data-key="${esc(imgKey || '')}">
      <div class="upload"><img id="pimg" src="${esc(imgUrl || '/icons/logo-mark.webp')}" alt=""><div class="stack" style="gap:6px"><b>Ảnh món</b><span class="muted small">JPG, PNG hoặc WebP, tối đa 2 MB.</span><label class="btn line sm" style="justify-self:start">Chọn ảnh<input type="file" id="pfile" accept="image/jpeg,image/png,image/webp" hidden></label></div></div>
      <label class="field">Tên (English)<input class="inp" name="name" required maxlength="80" value="${esc(tr(p.name))}"></label>
      <label class="field">Tên (ខ្មែរ) <small>để trống thì khách thấy tên tiếng Anh</small><input class="inp km" name="name_km" maxlength="80" value="${esc(p.name.km || '')}"></label>
      <div class="two"><label class="field">Nhóm<select class="inp" name="category_id">${m.categories.map((c) => `<option value="${esc(c.id)}" ${c.id === p.category_id ? 'selected' : ''}>${esc(tr(c.name))}</option>`).join('')}</select></label>
        <label class="field">Giá Small (USD)<input class="inp num" name="price" inputmode="decimal" required value="${dollars(p.base_price_cents)}"></label></div>
      <div class="field">Khách được chọn<div class="checks">${m.groups.map((g) => `<label><input type="checkbox" name="g" value="${esc(g.id)}" ${gsel.includes(g.id) ? 'checked' : ''}> ${esc(tr(g.name))} <span class="muted small">(${g.options.length} lựa chọn${g.required ? ', bắt buộc' : ''})</span></label>`).join('')}</div></div>
      <div class="checks"><label><input type="checkbox" name="is_best" ${p.is_best ? 'checked' : ''}> Đánh dấu bán chạy (hiện ở đầu trang khách)</label><label><input type="checkbox" name="is_active" ${p.is_active ? 'checked' : ''}> Hiện trên menu của khách</label></div>
      <div class="row"><button class="btn grow">${isNew ? 'Thêm món' : 'Lưu thay đổi'}</button><button type="button" class="btn ghost" data-cancel>Huỷ</button></div>
      ${isNew ? '' : `<button type="button" class="btn danger" data-del>${S.confirmDel ? 'Bấm lần nữa để xoá vĩnh viễn' : 'Xoá món khỏi menu'}</button><span class="muted small">Đơn cũ vẫn giữ tên và giá đã bán.</span>`}
    </form></aside></div>`;
}

// ---------- options ----------
// ---------- brands ----------
// One app, several brands of the same shop. A brand is a group of menu categories with its own tab and, if needed, its own hours.
async function brands() {
  const m = await ensureMenu();
  const bs = m.brands || [];
  const hoursText = (h) => { if (!h) return 'Theo giờ cửa hàng'; const r = h.mon && h.mon[0]; return r ? `${r[0]} – ${r[1]}` : 'Đóng'; };
  return `<div class="mhead"><h1>Thương hiệu</h1></div>
    <p class="muted small">Khách thấy mỗi thương hiệu đang bật là một tab trong app. Thương hiệu đang tắt thì khách không thấy món nào của nó. Kiểm tra giá trong mục Menu trước khi bật.</p>
    ${bs.map((b) => { const cats = m.categories.filter((c) => c.brand_id === b.id); const n = m.products.filter((p) => cats.some((c) => c.id === p.category_id)).length;
      return `<div class="panel" style="border-top:4px solid ${esc(b.color || '#2f6b3a')}"><h2>${esc(tr(b.name))}<span class="row" style="gap:8px">${b.is_active ? '<span class="pill ok">Khách đang thấy</span>' : '<span class="pill grey">Đang ẩn</span>'}
        <button class="tg" role="switch" aria-checked="${b.is_active}" data-brandact="${esc(b.id)}" aria-label="Bật ${esc(tr(b.name))} cho khách"></button></span></h2>
      <form class="bform" data-brand="${esc(b.id)}"><div class="two"><label class="field">Tên<input class="inp" name="name" value="${esc(tr(b.name))}" maxlength="40" required></label>
        <label class="field">Dòng giới thiệu<input class="inp" name="tagline" value="${esc(b.tagline ? tr(b.tagline) : '')}" maxlength="80"></label></div>
        <div class="two"><label class="field">Giờ nhận đơn (mọi ngày)<span class="row" style="gap:6px"><select class="inp" name="hmode"><option value="shop" ${b.open_hours ? '' : 'selected'}>Theo giờ cửa hàng</option><option value="own" ${b.open_hours ? 'selected' : ''}>Giờ riêng</option></select>
          <input class="inp num" name="from" value="${esc(b.open_hours && b.open_hours.mon && b.open_hours.mon[0] ? b.open_hours.mon[0][0] : '09:00')}" placeholder="09:00" style="width:80px" aria-label="Mở"> – <input class="inp num" name="to" value="${esc(b.open_hours && b.open_hours.mon && b.open_hours.mon[0] ? b.open_hours.mon[0][1] : '20:30')}" placeholder="20:30" style="width:80px" aria-label="Đóng"></span></label>
        <label class="field">Màu tab<input class="inp" type="color" name="color" value="${esc(b.color || '#2f6b3a')}"></label></div>
        <div class="row"><button class="btn sm">Lưu</button><span class="muted small">Hiện tại: ${esc(hoursText(b.open_hours))} · ${n} món</span></div></form>
      <h3 class="small" style="margin-top:12px">Nhóm món</h3>
      <div class="tablewrap"><table><tbody>${cats.map((c) => `<tr><td><input class="inp" data-catname="${esc(c.id)}" value="${esc(tr(c.name))}" maxlength="40" aria-label="Tên nhóm"></td>
        <td class="num">${m.products.filter((p) => p.category_id === c.id).length} món</td>
        <td><select class="inp" data-catbrand="${esc(c.id)}" aria-label="Chuyển sang thương hiệu">${bs.map((x) => `<option value="${esc(x.id)}" ${x.id === b.id ? 'selected' : ''}>${esc(tr(x.name))}</option>`).join('')}</select></td>
        <td><button class="tg" role="switch" aria-checked="${!!c.is_active}" data-catact="${esc(c.id)}" aria-label="Hiện nhóm ${esc(tr(c.name))}"></button></td></tr>`).join('') || '<tr><td class="empty">Chưa có nhóm món.</td></tr>'}</tbody></table></div>
      <form class="row" data-newcat="${esc(b.id)}" style="margin-top:8px"><input class="inp" name="name" placeholder="Tên nhóm mới, ví dụ: Chè" maxlength="40" required><button class="btn line sm">+ Thêm nhóm</button></form></div>`; }).join('')}`;
}

async function options() {
  const m = await ensureMenu();
  return `<div class="mhead"><h1>Topping & tuỳ chọn</h1></div>
    ${m.groups.map((g) => `<div class="panel"><h2>${esc(tr(g.name))}<span class="muted small" style="font-weight:500">${g.kind === 'multi' ? `chọn tối đa ${g.max_select}` : 'chọn một'}${g.required ? ' · bắt buộc' : ''}</span></h2>
      <div class="opts">${g.options.map((o) => `<div><img src="${esc(o.image || '/icons/logo-mark.webp')}" alt="" loading="lazy"><span>${esc(tr(o.name))}${o.name.code ? ` <span class="muted small">${esc(o.name.code)}</span>` : ''}</span>
        <label class="row small" style="gap:4px">+$<input class="inp num" data-optprice="${esc(o.id)}" value="${dollars(o.price_delta_cents)}" inputmode="decimal" style="min-height:36px;width:74px" aria-label="Giá cộng thêm ${esc(tr(o.name))}"></label>
        <button class="tg" role="switch" aria-checked="${o.is_active}" data-optact="${esc(o.id)}" aria-label="Đang dùng: ${esc(tr(o.name))}"></button></div>`).join('')}</div></div>`).join('')}
    <p class="muted small">Đổi giá xong bấm ra ngoài ô để lưu. Tắt công tắc để ẩn lựa chọn vĩnh viễn; hết hàng trong ngày thì bật ở màn hình quầy.</p>`;
}

// ---------- promos ----------
async function promos() {
  S.promos = await adminPromos();
  const desc = (p) => (p.kind === 'percent' ? `${p.value}%${p.max_discount_cents != null ? `, tối đa ${money(p.max_discount_cents)}` : ''}` : money(p.value)) + (p.min_order_cents ? ` · đơn từ ${money(p.min_order_cents)}` : '');
  return `<div class="mhead"><h1>Mã khuyến mãi</h1><button class="btn" data-newpromo>${S.newPromo ? 'Đóng' : '+ Tạo mã'}</button></div>
    ${S.newPromo ? `<form id="promoform" class="panel"><h2>Mã mới</h2><div class="two"><label class="field">Mã<input class="inp" name="code" required maxlength="32" style="text-transform:uppercase" placeholder="VD: WELCOME"></label>
      <label class="field">Kiểu giảm<select class="inp" name="kind"><option value="percent">Giảm theo %</option><option value="amount">Giảm số tiền ($)</option></select></label></div>
      <div class="two"><label class="field">Mức giảm <small>% hoặc $</small><input class="inp num" name="value" required inputmode="decimal" value="10"></label><label class="field">Giảm tối đa ($) <small>chỉ cho kiểu %, để trống = không giới hạn</small><input class="inp num" name="max" inputmode="decimal"></label></div>
      <div class="two"><label class="field">Đơn tối thiểu ($)<input class="inp num" name="min" inputmode="decimal" value="0"></label><label class="field">Số lượt tối đa <small>để trống = không giới hạn</small><input class="inp num" name="uses" inputmode="numeric"></label></div>
      <label class="field">Hết hạn <small>để trống = không hết hạn</small><input class="inp" type="date" name="ends"></label><button class="btn">Lưu mã</button></form>` : ''}
    <div class="tablewrap"><table><thead><tr><th>Mã</th><th>Giảm</th><th>Đã dùng</th><th>Hết hạn</th><th>Đang chạy</th></tr></thead><tbody>
      ${S.promos.map((p) => `<tr><td><b>${esc(p.code)}</b></td><td>${esc(desc(p))}</td><td class="num">${p.used_count}${p.max_uses ? ' / ' + p.max_uses : ''}</td><td class="num">${p.ends_at ? esc(p.ends_at.slice(0, 10)) : '—'}</td><td><button class="tg" role="switch" aria-checked="${!!p.is_active}" data-promo="${esc(p.id)}" aria-label="Bật mã ${esc(p.code)}"></button></td></tr>`).join('') || '<tr><td colspan="5" class="empty">Chưa có mã nào.</td></tr>'}
    </tbody></table></div><p class="muted small">Mỗi khách (theo số điện thoại) dùng mỗi mã một lần.</p>`;
}

// ---------- staff ----------
async function staff() {
  S.staff = await adminStaff();
  const own = S.me.role === 'owner';
  const me = S.staff.find((s) => s.email === S.me.email) || {};
  return `<div class="mhead"><h1>Nhân viên</h1>${own ? `<button class="btn" data-newstaff>${S.newStaff ? 'Đóng' : '+ Thêm nhân viên'}</button>` : ''}</div>
    ${S.newStaff ? `<form id="staffform" class="panel"><h2>Nhân viên mới</h2><div class="two"><label class="field">Email<input class="inp" type="email" name="email" required></label><label class="field">Tên hiển thị<input class="inp" name="display_name" maxlength="60"></label></div>
      <label class="field">Vai trò<select class="inp" name="role"><option value="barista">Barista (màn quầy)</option><option value="manager">Quản lý (quầy + quản trị, trừ nhân viên)</option><option value="owner">Chủ quán (toàn quyền)</option></select></label>
      <span class="small muted">Sau khi thêm, bấm “Tạo mật khẩu tạm” ở dòng của người đó để họ đăng nhập.</span><button class="btn">Thêm</button></form>` : ''}
    ${S.staffPw ? `<div class="pinbox"><b>Mật khẩu tạm của ${esc(S.staffPw.email)}: <span class="num">${esc(S.staffPw.password)}</span></b><span class="small">Đưa trực tiếp cho người đó. Mật khẩu chỉ hiện một lần; họ nên tự đổi sau khi đăng nhập (Nhân viên → Mật khẩu của bạn).</span><button class="btn ghost sm" data-pwok>Đã ghi lại</button></div>` : ''}
    <form id="pwform" class="panel"><h2>Mật khẩu của bạn ${me.password_set_at ? `<span class="pill ok">đã đặt ${esc(dateTimeOf(me.password_set_at))}</span>` : '<span class="pill red">chưa đặt</span>'}</h2>
      <span class="small muted">Dùng để đăng nhập /admin và /store bằng email ${esc(S.me.email)} mà không cần trang Cloudflare. Ít nhất 10 ký tự.</span>
      ${me.password_set_at ? '<label class="field">Mật khẩu hiện tại<input class="inp" type="password" name="cur" autocomplete="current-password"></label>' : ''}
      <div class="two"><label class="field">Mật khẩu mới<input class="inp" type="password" name="pw" autocomplete="new-password" required minlength="10"></label>
      <label class="field">Nhập lại<input class="inp" type="password" name="pw2" autocomplete="new-password" required minlength="10"></label></div>
      <div><button class="btn">${me.password_set_at ? 'Đổi mật khẩu' : 'Đặt mật khẩu'}</button></div></form>
    <div class="tablewrap"><table><thead><tr><th>Email</th><th>Tên</th><th>Vai trò</th><th>Mật khẩu</th><th>Đang làm</th></tr></thead><tbody>
      ${S.staff.map((s) => `<tr><td>${esc(s.email)}${s.email === S.me.email ? ' <span class="pill gold">Bạn</span>' : ''}</td><td>${esc(s.display_name)}</td>
        <td>${own && s.email !== S.me.email ? `<select class="inp" data-role="${esc(s.id)}" style="min-height:36px;width:auto">${Object.entries(ROLES).map(([k, l]) => `<option value="${k}" ${s.role === k ? 'selected' : ''}>${l}</option>`).join('')}</select>` : esc(ROLES[s.role] || s.role)}</td>
        <td>${s.password_set_at ? '<span class="pill ok">đã đặt</span>' : '<span class="pill grey">chưa</span>'}${s.locked_until && s.locked_until > new Date().toISOString() ? ' <span class="pill red">đang khoá</span>' : ''}
          ${own && s.email !== S.me.email ? `<button class="btn ghost sm" data-resetpw="${esc(s.id)}" data-email="${esc(s.email)}">${S.confirmPw === s.id ? 'Bấm lần nữa' : 'Tạo mật khẩu tạm'}</button>` : ''}</td>
        <td>${own && s.email !== S.me.email ? `<button class="tg" role="switch" aria-checked="${!!s.is_active}" data-staffact="${esc(s.id)}" aria-label="Đang làm: ${esc(s.email)}"></button>` : (s.is_active ? '<span class="pill ok">Có</span>' : '<span class="pill grey">Nghỉ</span>')}</td></tr>`).join('')}
    </tbody></table></div>`;
}

// ---------- store ----------
async function store() {
  S.store = await adminStore();
  const b = S.store;
  return `<div class="mhead"><h1>Cửa hàng & giờ mở</h1></div>
    <form id="storeform" class="grid2">
      <div class="panel"><h2>Thông tin cửa hàng</h2><label class="field">Tên cửa hàng<input class="inp" name="name" required value="${esc(b.name)}"></label><label class="field">Địa chỉ<textarea class="inp" name="address" rows="2">${esc(b.address || '')}</textarea></label><label class="field">Số điện thoại<input class="inp num" name="phone" value="${esc(b.phone || '')}"></label>
        <div class="checks"><label><input type="checkbox" name="is_open" ${b.is_open ? 'checked' : ''}> Đang nhận đơn online <span class="muted small">(tắt = khách thấy quán đóng cửa)</span></label></div></div>
      <div class="panel"><h2>Giờ mở cửa <span class="muted small" style="font-weight:500">giờ Phnom Penh</span></h2><div class="hours">${DAYS.map(([k, l]) => { const r = (b.open_hours[k] || [])[0] || ['08:00', '22:00']; const open = (b.open_hours[k] || []).length > 0; return `<div><b class="small">${l}</b><input class="inp num" name="o_${k}" type="time" value="${r[0]}" aria-label="${l} mở"><input class="inp num" name="c_${k}" type="time" value="${r[1] === '24:00' ? '23:59' : r[1]}" aria-label="${l} đóng"><label class="small row" style="gap:4px"><input type="checkbox" name="d_${k}" ${open ? 'checked' : ''}> mở</label></div>`; }).join('')}</div>
        <span class="muted small">Ngoài giờ mở, khách vẫn xem được menu nhưng hệ thống không nhận đơn.</span></div>
      <div><button class="btn">Lưu cửa hàng</button></div></form>`;
}

function signIn(msg) {
  $layer.innerHTML = '';
  $app.innerHTML = `<form class="card signin stack" id="loginform"><img class="mark" src="/icons/logo-mark.webp" alt="" style="width:56px;height:56px"><h1 style="margin:0;font-family:var(--font-display)">Đăng nhập quản trị</h1>
    <label class="field">Email<input class="inp" id="lemail" type="email" autocomplete="username" required></label>
    <label class="field">Mật khẩu<input class="inp" id="lpass" type="password" autocomplete="current-password" required></label>
    ${msg ? `<div class="err" role="alert">${esc(msg)}</div>` : ''}<button class="btn block">Đăng nhập</button>
    <span class="muted small">Quên mật khẩu? Chủ quán đặt lại ở Nhân viên. Phiên đăng nhập giữ 30 ngày trên máy này.</span></form>`;
}

// ---------- events ----------
document.addEventListener('click', async (e) => {
  const crow = e.target.closest('tr[data-cust]');
  if (crow) {
    try { S.cdetail = S.cdetail && S.cdetail.id === crow.dataset.cust ? null : await adminCustomer(crow.dataset.cust); return render(); }
    catch (err) { if (err.key === 'access_redirect') return signIn(); return toast(viErr(err), true); }
  }
  const row = e.target.closest('tr[data-order]');
  if (row && !e.target.closest('button')) {
    try { S.odetail = S.odetail && S.odetail.id === row.dataset.order ? null : await adminOrder(row.dataset.order); return render(); }
    catch (err) { if (err.key === 'access_redirect') return signIn(); return toast(viErr(err), true); }
  }
  const t = e.target.closest('button, [data-close]'); if (!t) return;
  if (t.hasAttribute('data-close') && e.target === t) { S.edit = null; S.pendingImage = null; S.confirmDel = false; $layer.innerHTML = ''; return; }
  const d = t.dataset;
  try {
    if (d.sec) { S.sec = d.sec; S.edit = null; return render(); }
    if (d.range) { S.range = d.range; return render(); }
    if (d.cat) { S.cat = d.cat; return render(); }
    if (t.hasAttribute('data-new')) { S.edit = 'new'; S.pendingImage = null; return render(); }
    if (d.edit) { S.edit = d.edit; S.pendingImage = null; S.confirmDel = false; return render(); }
    if (t.hasAttribute('data-cancel')) { S.edit = null; S.pendingImage = null; S.confirmDel = false; $layer.innerHTML = ''; return; }
    if (t.hasAttribute('data-del')) {
      if (!S.confirmDel) { S.confirmDel = true; $layer.innerHTML = editor(); return; }
      await adminDeleteProduct(S.edit); S.edit = null; S.confirmDel = false; await ensureMenu(true); toast('Đã xoá món'); return render();
    }
    if (d.brandact) { const on = t.getAttribute('aria-checked') !== 'true'; await adminUpdateBrand(d.brandact, { is_active: on }); await ensureMenu(true); toast(on ? 'Khách đã thấy thương hiệu này' : 'Đã ẩn thương hiệu'); return render(); }
    if (d.catact) { const on = t.getAttribute('aria-checked') !== 'true'; await adminUpdateCategory(d.catact, { is_active: on }); await ensureMenu(true); toast(on ? 'Đã hiện nhóm món' : 'Đã ẩn nhóm món'); return render(); }
    if (d.optact) { const on = t.getAttribute('aria-checked') !== 'true'; await adminUpdateOption(d.optact, { is_active: on }); t.setAttribute('aria-checked', String(on)); await ensureMenu(true); toast(on ? 'Đã bật lựa chọn' : 'Đã ẩn lựa chọn'); return; }
    if (t.hasAttribute('data-newpromo')) { S.newPromo = !S.newPromo; return render(); }
    if (d.promo) { const on = t.getAttribute('aria-checked') !== 'true'; await adminUpdatePromo(d.promo, { is_active: on }); t.setAttribute('aria-checked', String(on)); toast(on ? 'Mã đang chạy' : 'Đã tắt mã'); return; }
    if (t.hasAttribute('data-newstaff')) { S.newStaff = !S.newStaff; return render(); }
    if (t.hasAttribute('data-csv')) { downloadCsv(); return; }
    if (t.hasAttribute('data-pricecsv')) { await priceCsv(); toast('Đã tải bảng giá. Ghi “đúng/sai” từng dòng rồi gửi lại để sửa.'); return; }
    if (d.orange) { S.of.range = d.orange; S.odetail = null; return render(); }
    if (t.hasAttribute('data-newrider')) { S.newRider = !S.newRider; return render(); }
    if (t.hasAttribute('data-pinok')) { S.newPin = null; return render(); }
    if (d.resetpin) {
      if (S.confirmPin !== d.resetpin) { S.confirmPin = d.resetpin; render(); setTimeout(() => { if (S.confirmPin === d.resetpin) { S.confirmPin = null; render(); } }, 4000); return; }
      S.confirmPin = null; const r = await adminUpdateRider(d.resetpin, { reset_pin: true }); S.newPin = { name: d.name, pin: r.pin }; toast('Đã đặt lại PIN, máy cũ bị đăng xuất'); return render();
    }
    if (d.rideract) { const on = t.getAttribute('aria-checked') !== 'true'; await adminUpdateRider(d.rideract, { is_active: on }); t.setAttribute('aria-checked', String(on)); toast(on ? 'Đã bật' : 'Đã tắt, máy người này bị đăng xuất'); return; }
    if (d.cashrange) { S.cashRange = d.cashrange; return render(); }
    if (d.chrange) { S.chRange = d.chrange; return render(); }
    if (t.hasAttribute('data-logout')) { await staffLogout().catch(() => {}); location.reload(); return; }
    if (t.hasAttribute('data-pwok')) { S.staffPw = null; return render(); }
    if (d.resetpw) {
      if (S.confirmPw !== d.resetpw) { S.confirmPw = d.resetpw; render(); setTimeout(() => { if (S.confirmPw === d.resetpw) { S.confirmPw = null; render(); } }, 4000); return; }
      S.confirmPw = null; const r = await adminUpdateStaff(d.resetpw, { reset_password: true }); S.staffPw = { email: d.email, password: r.password }; return render();
    }
    if (t.hasAttribute('data-tgsetup')) { t.disabled = true; const r = await adminTelegramDo('setup'); toast('Đã kết nối @' + r.bot); return render(); }
    if (d.tglink) { const r = await adminTelegramDo('link', { purpose: d.tglink }); S.tgCode = { purpose: d.tglink, code: r.code }; return render(); }
    if (d.tgtest) { await adminTelegramDo('test', { purpose: d.tgtest }); toast('Đã gửi tin thử'); return; }
    if (d.tgunlink) { await adminTelegramDo('unlink', { purpose: d.tgunlink }); toast('Đã bỏ liên kết'); return render(); }
    if (t.hasAttribute('data-backup')) { t.disabled = true; const r = await adminBackupNow(); toast(`Đã sao lưu ${r.rows} dòng`); return render(); }
    if (d.unblock) { await adminUnblock(d.unblock); toast('Đã bỏ chặn'); return render(); }
    if (t.hasAttribute('data-ocsv')) {
      saveCsv(`ancha-don-hang-${ppToday()}.csv`, [['Ma', 'Luc', 'Khach', 'Dien thoai', 'Kieu', 'Km', 'Nguoi giao', 'Trang thai', 'Ly do that bai', 'Tong USD', 'Phi giao USD'],
        ...S.olist.map((o) => [o.code, o.created_at, o.contact_name, o.contact_phone, o.mode, o.delivery_km ?? '', o.rider_name || '', o.status, o.fail_reason || '', dollars(o.total_cents), dollars(o.delivery_fee_cents)])]);
      return;
    }
    if (d.staffact) { const on = t.getAttribute('aria-checked') !== 'true'; await adminUpdateStaff(d.staffact, { is_active: on }); t.setAttribute('aria-checked', String(on)); toast('Đã lưu'); return; }
  } catch (err) { if (err.key === 'access_redirect') return signIn(); toast(viErr(err), true); }
});
document.addEventListener('change', async (e) => {
  const el = e.target;
  try {
    if (el.id === 'pfile' && el.files[0]) {
      const up = await adminUpload(el.files[0]);
      S.pendingImage = up; document.getElementById('pimg').src = up.url; document.getElementById('pform').dataset.key = up.key; toast('Đã tải ảnh lên');
    }
    if (el.dataset.optprice) { const c = toCents(el.value); if (Number.isNaN(c) || c < 0) { toast('Giá không hợp lệ', true); return; } await adminUpdateOption(el.dataset.optprice, { price_delta_cents: c }); el.value = dollars(c); await ensureMenu(true); toast('Đã lưu giá'); }
    if (el.dataset.catname) { const v = el.value.trim(); if (!v) return; await adminUpdateCategory(el.dataset.catname, { name: v }); await ensureMenu(true); toast('Đã đổi tên nhóm'); }
    if (el.dataset.catbrand) { await adminUpdateCategory(el.dataset.catbrand, { brand_id: el.value }); await ensureMenu(true); toast('Đã chuyển nhóm món'); return render(); }
    if (el.dataset.role) { await adminUpdateStaff(el.dataset.role, { role: el.value }); toast('Đã đổi vai trò'); }
  } catch (err) { toast(viErr(err), true); }
});
document.addEventListener('input', (e) => {
  if (e.target.id !== 'mq') return;
  S.q = e.target.value; const pos = e.target.selectionStart;
  render().then(() => { const q = document.getElementById('mq'); if (q) { q.focus(); q.setSelectionRange(pos, pos); } });
});
document.addEventListener('submit', async (e) => {
  const f = e.target; const F = f.elements; e.preventDefault();
  try {
    if (f.classList.contains('bform')) {
      const body = { name: F['name'].value, tagline: F['tagline'].value, color: F['color'].value };
      if (F['hmode'].value === 'shop') body.open_hours = null;
      else { const a = F['from'].value.trim(), b = F['to'].value.trim(); body.open_hours = Object.fromEntries(DAYS.map(([k]) => [k, [[a, b]]])); }
      await adminUpdateBrand(f.dataset.brand, body); await ensureMenu(true); toast('Đã lưu thương hiệu'); return render();
    }
    if (f.dataset.newcat) { await adminCreateCategory({ name: F['name'].value, brand_id: f.dataset.newcat }); await ensureMenu(true); toast('Đã thêm nhóm món'); return render(); }
    if (f.id === 'pform') {
      const price = toCents(F['price'].value);
      if (Number.isNaN(price) || price < 0) { toast('Giá không hợp lệ', true); return; }
      const body = { name: F['name'].value, name_km: F['name_km'].value, category_id: F['category_id'].value, base_price_cents: price,
        is_best: F['is_best'].checked, is_active: F['is_active'].checked, group_ids: [...f.querySelectorAll('input[name=g]:checked')].map((x) => x.value), image_key: f.dataset.key || null };
      if (S.edit === 'new') await adminCreateProduct(body); else await adminUpdateProduct(S.edit, body);
      S.edit = null; S.pendingImage = null; await ensureMenu(true); toast('Đã lưu. Menu của khách cập nhật ngay.'); return render();
    }
    if (f.id === 'promoform') {
      const kind = F['kind'].value; const raw = Number(String(F['value'].value).replace(',', '.'));
      const body = { code: F['code'].value, kind, value: kind === 'percent' ? Math.round(raw) : toCents(F['value'].value),
        max_discount_cents: F['max'].value ? toCents(F['max'].value) : null, min_order_cents: F['min'].value ? toCents(F['min'].value) : 0,
        max_uses: F['uses'].value ? Number(F['uses'].value) : null, ends_at: F['ends'].value ? new Date(F['ends'].value + 'T23:59:00+07:00').toISOString() : null };
      await adminCreatePromo(body); S.newPromo = false; toast('Đã tạo mã'); return render();
    }
    if (f.dataset.ticket) {
      const st = e.submitter && e.submitter.value; const refund = toCents(F['refund'].value || 0);
      if (Number.isNaN(refund) || refund < 0) { toast('Số tiền hoàn không hợp lệ', true); return; }
      await adminResolveTicket(f.dataset.ticket, { status: st, reply: F['reply'].value.trim() || null, refund_cents: st === 'resolved' ? refund : 0 });
      toast(st === 'resolved' ? 'Đã giải quyết' : 'Đã từ chối'); return render();
    }
    if (f.id === 'chform') {
      await adminSaveChannel({ day: F['day'].value, channel: F['channel'].value, orders: Math.round(Number(F['orders'].value)), gross_cents: toCents(F['gross'].value), net_cents: toCents(F['net'].value) });
      toast('Đã lưu'); return render();
    }
    if (f.id === 'blockform') { await adminBlock(F['phone'].value, F['reason'].value.trim() || 'blocked by the shop'); toast('Đã chặn'); return render(); }
    if (f.id === 'pwform') {
      if (F['pw'].value !== F['pw2'].value) { toast('Hai lần nhập mật khẩu không giống nhau', true); return; }
      await staffPassword(F['cur'] ? F['cur'].value : null, F['pw'].value); toast('Đã lưu mật khẩu. Các máy khác phải đăng nhập lại.'); return render();
    }
    if (f.id === 'cfilter') { S.cf = { q: F['q'].value.trim(), sort: F['sort'].value }; S.cdetail = null; return render(); }
    if (f.id === 'ofilter') { S.of = { ...S.of, q: F['q'].value.trim(), mode: F['mode'].value, status: F['status'].value }; S.odetail = null; return render(); }
    if (f.id === 'riderform') { const r = await adminAddRider({ name: F['name'].value, phone: F['phone'].value }); S.newRider = false; S.newPin = { name: F['name'].value, pin: r.pin }; toast('Đã thêm người giao'); return render(); }
    if (f.id === 'delform') {
      const tiers = [];
      for (let i = 0; F['tk' + i]; i++) { const km = F['tk' + i].value.trim(), c = F['tc' + i].value.trim(); if (!km && !c) continue; tiers.push([Number(km.replace(',', '.')), toCents(c)]); }
      const body = { accepts_delivery: F['on'].checked, delivery_settings: { radius_km: Number(String(F['radius'].value).replace(',', '.')), tiers, min_cents: toCents(F['min'].value), cutoff_min: Math.round(Number(F['cutoff'].value)),
        rider_pay_cents: toCents(F['rpay'].value || 0), rider_pay_per_km_cents: toCents(F['rkm'].value || 0) } };
      if (S.storePin) { body.lat = S.storePin.lat; body.lng = S.storePin.lng; }
      await adminUpdateStore(body); S.storePin = null; toast('Đã lưu cài đặt giao hàng'); return render();
    }
    if (f.id === 'staffform') { await adminAddStaff({ email: F['email'].value, display_name: F['display_name'].value, role: F['role'].value }); S.newStaff = false; toast('Đã thêm nhân viên'); return render(); }
    if (f.id === 'storeform') {
      const hours = {};
      for (const [k] of DAYS) { const o = F['o_' + k].value, c = F['c_' + k].value === '23:59' ? '24:00' : F['c_' + k].value; hours[k] = F['d_' + k].checked ? [[o, c]] : []; }
      await adminUpdateStore({ name: F['name'].value, address: F['address'].value, phone: F['phone'].value, is_open: F['is_open'].checked, open_hours: hours });
      toast('Đã lưu cửa hàng'); return render();
    }
  } catch (err) { if (err.key === 'access_redirect') return signIn(); toast(viErr(err), true); }
});
document.addEventListener('submit', async (e) => {
  if (e.target.id !== 'loginform') return;
  e.preventDefault();
  const btn = e.target.querySelector('button'); btn.disabled = true;
  try { await staffLogin(document.getElementById('lemail').value, document.getElementById('lpass').value); location.reload(); }
  catch (err) { signIn(viErr(err)); }
}, true);
window.addEventListener('hashchange', () => { const h = location.hash.replace('#', ''); if (h && h !== S.sec && SECS.some(([k]) => k === h)) { S.sec = h; render(); } });

(async function boot() {
  try { S.me = await adminMe(); if (!SECS.some(([k]) => k === S.sec)) S.sec = 'overview'; await render(); }
  catch (err) { if (err.key === 'access_redirect' || err instanceof TypeError) return signIn(); $app.innerHTML = `<div class="card signin"><b>Không tải được.</b><p class="muted">${esc(viErr(err))}</p></div>`; }
})();

// buttons that reload the page (no inline handlers: the page's CSP forbids them)
document.addEventListener('click', (e) => { if (e.target.closest('[data-reload]')) location.reload(); });
