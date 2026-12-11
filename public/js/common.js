// Shared browser helpers for every page.
export const $ = (s, el = document) => el.querySelector(s);
export const $$ = (s, el = document) => [...el.querySelectorAll(s)];
export const esc = (s) =>
  String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
export const vnd = (n) => Number(n || 0).toLocaleString('vi-VN') + ' đ';
export const when = (iso) =>
  iso
    ? new Date(iso).toLocaleString('vi-VN', { hour: '2-digit', minute: '2-digit', day: '2-digit', month: '2-digit', year: 'numeric' })
    : '';
export const day = (iso) => (iso ? new Date(iso).toLocaleDateString('vi-VN') : '');

export const STATUS = {
  new: 'Chờ xếp thợ',
  assigned: 'Đã có thợ',
  in_progress: 'Đang sửa',
  done: 'Đã xong, chờ thanh toán',
  closed: 'Hoàn tất',
  cancelled: 'Đã huỷ'
};
export const QUOTE = { none: 'Chưa báo giá', sent: 'Chờ khách duyệt', approved: 'Khách đã duyệt', rejected: 'Khách từ chối' };
export const KIND = { labor: 'Công', material: 'Vật tư', other: 'Khác' };

const ERR = {
  bad_login: 'Sai số điện thoại hoặc mật khẩu.',
  locked: 'Sai quá nhiều lần. Thử lại sau 15 phút.',
  slow_down: 'Thao tác quá nhanh, chờ một chút rồi thử lại.',
  not_signed_in: 'Phiên đăng nhập đã hết, đăng nhập lại.',
  forbidden: 'Bạn không có quyền làm việc này.',
  owner_only: 'Chỉ chủ mới làm được việc này.',
  bad_phone: 'Số điện thoại không đúng.',
  missing_name: 'Thiếu tên.',
  missing_address: 'Thiếu địa chỉ.',
  missing_description: 'Hãy mô tả hư hỏng.',
  missing_reason: 'Hãy ghi lý do.',
  missing_note: 'Hãy ghi chú (ai đồng ý, lúc nào).',
  missing_signed_name: 'Hãy ghi tên người ký nhận.',
  missing_item_name: 'Có dòng báo giá chưa có tên.',
  bad_items: 'Báo giá cần từ 1 đến 50 dòng.',
  bad_qty: 'Số lượng không đúng.',
  bad_price: 'Đơn giá không đúng.',
  bad_amount: 'Số tiền không đúng.',
  bad_cash: 'Số tiền đã thu không đúng.',
  bad_image: 'Chỉ nhận ảnh JPG, PNG hoặc WebP.',
  too_large: 'Ảnh quá lớn.',
  too_many_photos: 'Đã đủ số ảnh cho mục này.',
  too_many_open: 'Số điện thoại này đang có nhiều yêu cầu chưa xong. Gọi văn phòng giúp.',
  quote_changed: 'Báo giá vừa thay đổi. Tải lại để xem bản mới.',
  no_quote_to_decide: 'Không có báo giá chờ duyệt.',
  quote_not_approved: 'Báo giá chưa được khách duyệt.',
  need_before_photo: 'Cần ít nhất 1 ảnh TRƯỚC khi sửa.',
  need_after_photo: 'Cần ít nhất 1 ảnh SAU khi sửa.',
  need_signature: 'Cần chữ ký của khách.',
  not_started: 'Việc chưa bắt đầu.',
  not_assigned: 'Việc chưa có thợ.',
  not_new: 'Việc đã có thợ hoặc đã đóng.',
  not_done: 'Việc chưa xong.',
  job_closed: 'Việc đã đóng.',
  job_not_active: 'Việc không còn mở.',
  job_taken: 'Việc đã được giao cho người khác.',
  job_started: 'Thợ đã bắt đầu, không thêm ảnh được nữa.',
  offer_expired: 'Lời mời đã hết hạn.',
  offer_withdrawn: 'Văn phòng đã rút lời mời.',
  offer_accepted: 'Bạn đã nhận việc này rồi.',
  offer_declined: 'Bạn đã từ chối việc này.',
  cannot_cancel: 'Không huỷ được ở bước này.',
  no_warranty: 'Hết hạn bảo hành.',
  warranty_open: 'Đang có một yêu cầu bảo hành chưa xong.',
  note_required_for_difference: 'Số tiền khác báo giá: hãy ghi lý do.',
  stale: 'Người khác vừa sửa việc này. Tải lại rồi làm lại.',
  phone_taken: 'Số điện thoại đã có người dùng.',
  weak_password: 'Mật khẩu cần ít nhất 8 ký tự.',
  bad_bank_bin: 'Mã ngân hàng (BIN) phải có 6 chữ số.',
  bad_bank_account: 'Số tài khoản không đúng.',
  missing_bank_holder: 'Thiếu tên chủ tài khoản.',
  transfer_not_received: 'Chưa thấy đủ tiền chuyển khoản về (theo SePay). Nếu đã kiểm tra sao kê, ghi lý do vào ô ghi chú.',
  already_matched: 'Khoản này đã gắn với một việc.',
  bad_job_code: 'Không có việc với mã này.',
  job_cancelled: 'Việc đã huỷ.',
  more_than_held: 'Số tiền lớn hơn số thợ đang giữ.',
  bad_interval: 'Chu kỳ phải từ 1 đến 24 tháng.',
  bad_date: 'Ngày không đúng.',
  missing_scope: 'Ghi nội dung bảo trì.',
  bad_lead_days: 'Số ngày phải từ 0 đến 30.',
  bad_location: 'Không lấy được vị trí.',
  cannot_demote_self: 'Không thể tự khoá hoặc hạ quyền mình.',
  bad_tech: 'Chọn thợ.',
  server_error: 'Lỗi máy chủ. Thử lại sau.'
};
export const errText = (e) => ERR[e] || 'Lỗi: ' + e;

export class ApiError extends Error {
  constructor(status, data) {
    super(data && data.error ? data.error : 'http_' + status);
    this.status = status;
    this.data = data;
  }
}
export async function api(method, path, body, { raw, type } = {}) {
  const opts = { method, headers: {}, credentials: 'same-origin' };
  if (raw) {
    opts.body = raw;
    opts.headers['content-type'] = type;
  } else if (body !== undefined) {
    opts.body = JSON.stringify(body);
    opts.headers['content-type'] = 'application/json';
  }
  let res;
  try {
    res = await fetch('/api' + path, opts);
  } catch {
    throw new ApiError(0, { error: 'Mất mạng. Kiểm tra kết nối rồi thử lại.' });
  }
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new ApiError(res.status, data);
  return data;
}

let toastTimer;
export function toast(msg, bad = false) {
  let t = $('#toast');
  if (!t) {
    t = document.createElement('div');
    t.id = 'toast';
    t.setAttribute('role', 'status');
    document.body.append(t);
  }
  t.textContent = msg;
  t.className = 'show' + (bad ? ' bad' : '');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => (t.className = ''), 3500);
}
// run an action from a button: disables it, shows errors
export async function act(btn, fn) {
  if (btn) btn.disabled = true;
  try {
    return await fn();
  } catch (e) {
    toast(e instanceof ApiError ? errText(e.message) : String(e.message || e), true);
    if (e instanceof ApiError && e.status === 401 && typeof window.onSignedOut === 'function') window.onSignedOut();
  } finally {
    if (btn) btn.disabled = false;
  }
}

// Shrink a photo before upload (phone photos are 3-8 MB): longest side 1600 px, JPEG.
export async function shrink(file, max = 1600) {
  const img = await createImageBitmap(file).catch(() => null);
  if (!img) return file;
  const k = Math.min(1, max / Math.max(img.width, img.height));
  const c = document.createElement('canvas');
  c.width = Math.round(img.width * k);
  c.height = Math.round(img.height * k);
  c.getContext('2d').drawImage(img, 0, 0, c.width, c.height);
  return new Promise((ok) => c.toBlob((b) => ok(b || file), 'image/jpeg', 0.82));
}
export async function upload(path, file) {
  const blob = await shrink(file);
  return api('POST', path, undefined, { raw: blob, type: blob.type || 'image/jpeg' });
}

export function where() {
  return new Promise((ok) => {
    if (!navigator.geolocation) return ok(null);
    navigator.geolocation.getCurrentPosition(
      (p) => ok({ lat: p.coords.latitude, lng: p.coords.longitude }),
      () => ok(null),
      { enableHighAccuracy: true, timeout: 10000, maximumAge: 60000 }
    );
  });
}
export const mapLink = (lat, lng, address) =>
  lat != null && lng != null
    ? `https://www.google.com/maps/search/?api=1&query=${lat},${lng}`
    : `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(address || '')}`;

// Quote editor rows: shared by office and technician.
export function quoteEditor(el, items) {
  const row = (it = { kind: 'labor', name: '', qty: 1, unit_price: 0 }) => {
    const tr = document.createElement('div');
    tr.className = 'qrow';
    tr.innerHTML = `
      <select aria-label="Loại">${Object.entries(KIND).map(([k, v]) => `<option value="${k}" ${k === it.kind ? 'selected' : ''}>${v}</option>`).join('')}</select>
      <input aria-label="Tên" class="qname" placeholder="Nội dung" value="${esc(it.name)}">
      <input aria-label="Số lượng" class="qqty" type="number" inputmode="decimal" min="0" step="any" value="${esc(it.qty)}">
      <input aria-label="Đơn giá" class="qprice" type="number" inputmode="numeric" min="0" step="1000" value="${esc(it.unit_price)}">
      <button type="button" class="ghost qdel" aria-label="Xoá dòng">✕</button>`;
    tr.querySelector('.qdel').onclick = () => {
      tr.remove();
      sum();
    };
    tr.oninput = sum;
    list.append(tr);
  };
  el.innerHTML = `<div class="qhead"><span>Loại</span><span>Nội dung</span><span>SL</span><span>Đơn giá</span><span></span></div>
    <div class="qlist"></div>
    <div class="qfoot"><button type="button" class="ghost qadd">+ Thêm dòng</button><b class="qsum"></b></div>`;
  const list = el.querySelector('.qlist');
  const read = () =>
    $$('.qrow', list).map((r) => ({
      kind: r.querySelector('select').value,
      name: r.querySelector('.qname').value.trim(),
      qty: Number(r.querySelector('.qqty').value),
      unit_price: Math.round(Number(r.querySelector('.qprice').value))
    }));
  const sum = () => {
    el.querySelector('.qsum').textContent = 'Tổng: ' + vnd(read().reduce((s, it) => s + Math.round((it.qty || 0) * (it.unit_price || 0)), 0));
  };
  el.querySelector('.qadd').onclick = () => {
    row();
    sum();
  };
  (items && items.length ? items : [undefined]).forEach(row);
  sum();
  return { read };
}

export function quoteTable(items, total) {
  if (!items || !items.length) return '<p class="muted">Không có dòng nào.</p>';
  return `<table class="quote"><thead><tr><th>Nội dung</th><th>SL</th><th>Đơn giá</th><th>Thành tiền</th></tr></thead><tbody>
    ${items
      .map(
        (it) =>
          `<tr><td>${esc(it.name)} <small class="muted">${KIND[it.kind] || ''}</small></td><td>${esc(it.qty)}</td><td>${vnd(it.unit_price)}</td><td>${vnd(Math.round(it.qty * it.unit_price))}</td></tr>`
      )
      .join('')}
    </tbody><tfoot><tr><td colspan="3">Tổng cộng</td><td>${vnd(total)}</td></tr></tfoot></table>`;
}

export function timeline(events) {
  return `<ol class="timeline">${events
    .map((e) => `<li><time>${when(e.at)}</time> <b>${esc(e.action)}</b>${e.note ? ' · ' + esc(e.note) : ''}</li>`)
    .join('')}</ol>`;
}

// VietQR box: the QR (drawn locally by vendor/qrcode.js) plus the same data as text, for customers who type it in.
export function payBox(pay, title = 'Chuyển khoản bằng mã QR') {
  if (!pay) return '';
  let qr = '';
  if (window.qrcode) {
    const q = window.qrcode(0, 'M');
    q.addData(pay.payload);
    q.make();
    qr = q.createSvgTag({ cellSize: 4, margin: 4, scalable: true, alt: 'Mã VietQR' });
  }
  return `<div class="paybox"><h3>${esc(title)}</h3>
    <div class="qr">${qr}</div>
    <dl class="kv">
      <dt>Ngân hàng</dt><dd>${esc(pay.bank)}</dd>
      <dt>Số tài khoản</dt><dd><b>${esc(pay.account)}</b></dd>
      <dt>Chủ tài khoản</dt><dd>${esc(pay.holder)}</dd>
      <dt>Số tiền</dt><dd><b>${vnd(pay.amount)}</b></dd>
      <dt>Nội dung</dt><dd><b>${esc(pay.note)}</b></dd>
    </dl>
    <p class="muted"><small>Mở app ngân hàng, quét mã. Giữ nguyên nội dung <b>${esc(pay.note)}</b> để Phi Long đối chiếu. Việc chỉ được đóng khi văn phòng thấy tiền về tài khoản.</small></p></div>`;
}
