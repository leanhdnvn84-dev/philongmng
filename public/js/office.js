// Office page: jobs (quote, offer to technician, payment), technicians, staff, services, audit.
import { $, $$, KIND, QUOTE, STATUS, act, api, day, esc, mapLink, quoteEditor, quoteTable, timeline, toast, vnd, when } from './common.js';
import { loginForm, logoutButton, signedIn } from './login.js';

const app = $('#app');
let me = null,
  current = null,
  filter = 'open',
  search = '',
  techs = [];
window.onSignedOut = () => location.reload();

me = await signedIn();
if (!me) loginForm(app, (u) => ((me = u), start()), 'Văn phòng Phi Long');
else start();

function start() {
  if (!['owner', 'office'].includes(me.role)) {
    app.innerHTML = `<div class="card"><p>Tài khoản thợ dùng trang <a href="/tho">/tho</a>.</p></div>`;
    return;
  }
  $('#who').textContent = me.name;
  logoutButton($('#out'));
  const tabs = [
    ['jobs', 'Việc'],
    ['bank', 'Tiền vào'],
    ['cash', 'Tiền mặt thợ'],
    ['contracts', 'Hợp đồng'],
    ['techs', 'Thợ'],
    ['staff', 'Nhân viên'],
    ['services', 'Dịch vụ & cài đặt'],
    ...(me.role === 'owner' ? [['audit', 'Nhật ký']] : [])
  ];
  app.innerHTML = `<nav class="tabs" role="tablist">${tabs.map(([k, v]) => `<button role="tab" data-t="${k}">${v}</button>`).join('')}</nav><div id="view"></div>`;
  $$('.tabs button').forEach((b) => (b.onclick = () => show(b.dataset.t)));
  show('jobs');
  setInterval(() => document.visibilityState === 'visible' && $('#jl') && !busy() && loadList(), 30000);
}
const busy = () => document.activeElement && document.activeElement.matches('input,textarea,select');

function show(tab) {
  $$('.tabs button').forEach((b) => b.setAttribute('aria-selected', String(b.dataset.t === tab)));
  ({ jobs: jobsView, bank: bankView, cash: () => cashView(), contracts: contractsView, techs: techsView, staff: staffView, services: servicesView, audit: auditView })[tab]();
}

// ---------------- jobs ----------------
function jobsView() {
  $('#view').innerHTML = `<div class="split">
    <div>
      <div class="card" style="padding:10px">
        <div class="row">
          <select id="flt" aria-label="Lọc">${[['open', 'Đang mở'], ...Object.entries(STATUS), ['', 'Tất cả']].map(([k, v]) => `<option value="${k}" ${k === filter ? 'selected' : ''}>${v}</option>`).join('')}</select>
          <input id="q" placeholder="Tìm mã, tên, SĐT, địa chỉ" value="${esc(search)}">
        </div>
        <p style="margin:8px 0 0"><button class="ghost" id="newjob" style="width:100%">+ Tạo việc (khách gọi điện)</button></p>
      </div>
      <div class="card joblist" id="jl"></div>
    </div>
    <div id="detail"><div class="card muted">Chọn một việc bên trái.</div></div>
  </div>`;
  $('#flt').onchange = () => ((filter = $('#flt').value), loadList());
  let t;
  $('#q').oninput = () => {
    clearTimeout(t);
    t = setTimeout(() => ((search = $('#q').value.trim()), loadList()), 300);
  };
  $('#newjob').onclick = newJobForm;
  loadList();
  if (current) openJob(current);
}
async function loadList() {
  const rows = await api('GET', `/office/jobs?status=${encodeURIComponent(filter)}&q=${encodeURIComponent(search)}`).catch(() => null);
  if (!rows || !$('#jl')) return;
  $('#jl').innerHTML = rows.length
    ? rows
        .map(
          (j) => `<button class="job" data-id="${j.id}" aria-current="${j.id === current}">
      <div class="top"><span class="code">${esc(j.code)}${j.is_warranty ? ' 🛡' : ''}</span><span class="pill ${j.status}">${STATUS[j.status]}</span></div>
      <div>${esc(j.customer_name)} · ${esc(j.phone)}</div>
      <div class="muted"><small>${esc(j.service || '')} · ${esc(j.address)}</small></div>
      <div class="muted"><small>${when(j.created_at)}${j.tech_name ? ' · ' + esc(j.tech_name) : ''}${j.pending_offers ? ' · đang mời thợ' : ''} · ${QUOTE[j.quote_state]}${j.quote_total ? ' ' + vnd(j.quote_total) : ''}</small></div>
    </button>`
        )
        .join('')
    : '<p class="muted" style="padding:14px">Không có việc nào.</p>';
  $$('#jl .job').forEach((b) => (b.onclick = () => openJob(Number(b.dataset.id))));
}

async function openJob(id) {
  current = id;
  $$('#jl .job').forEach((b) => b.setAttribute('aria-current', String(Number(b.dataset.id) === id)));
  const [j, ts] = await Promise.all([api('GET', '/office/jobs/' + id), api('GET', '/office/techs')]).catch((e) => {
    toast('Không tải được việc', true);
    return [];
  });
  if (!j) return;
  techs = ts;
  renderJob(j);
}

function renderJob(j) {
  const open = ['new', 'assigned', 'in_progress'].includes(j.status);
  const ph = (p) =>
    `<figure><a href="/api/office/jobs/${j.id}/photos/${p.id}" target="_blank"><img loading="lazy" src="/api/office/jobs/${j.id}/photos/${p.id}" alt=""></a><figcaption>${{ request: 'Khách gửi', before: 'Trước', after: 'Sau', signature: 'Chữ ký' }[p.kind]} · ${when(p.created_at)}</figcaption></figure>`;
  const offers = j.offers
    .slice(0, 5)
    .map((o) => `<li>${esc(o.tech_name)}: ${{ pending: 'đang chờ trả lời, hết hạn ' + when(o.expires_at), accepted: 'đã nhận', declined: 'từ chối', expired: 'hết hạn', withdrawn: 'đã rút' }[o.status]}</li>`)
    .join('');
  $('#detail').innerHTML = `
  <div class="card">
    <div class="section-title"><h2>${esc(j.code)}${j.is_warranty ? ' · Bảo hành' : ''}</h2><span class="pill ${j.status}">${STATUS[j.status]}</span></div>
    <dl class="kv">
      <dt>Khách</dt><dd>${esc(j.customer_name)} · <a href="tel:${esc(j.phone)}">${esc(j.phone)}</a></dd>
      <dt>Địa chỉ</dt><dd>${esc(j.address)} · <a target="_blank" rel="noopener" href="${mapLink(j.lat, j.lng, j.address)}">bản đồ</a></dd>
      <dt>Dịch vụ</dt><dd>${esc(j.service ? j.service.name : '—')}</dd>
      <dt>Hư hỏng</dt><dd>${esc(j.description)}</dd>
      <dt>Thời gian khách muốn</dt><dd>${esc(j.preferred_time || '—')}</dd>
      <dt>Nguồn</dt><dd>${j.source === 'web' ? 'Khách gửi trên web' : 'Văn phòng nhập'} · ${when(j.created_at)}</dd>
      ${j.parent_job_id ? `<dt>Bảo hành cho</dt><dd>việc #${j.parent_job_id}</dd>` : ''}
      ${j.contract ? `<dt>Hợp đồng</dt><dd>${esc(j.contract.code)}${j.contract.company ? ' · ' + esc(j.contract.company) : ''} · bảo trì ${j.contract.interval_months} tháng/lần</dd>` : ''}
    </dl>
    <p class="row">${open ? '<button class="ghost" id="edit">Sửa thông tin</button>' : ''}<button class="ghost" id="link">Tạo link mới cho khách</button></p>
    <div id="editbox"></div><div id="linkbox"></div>
  </div>

  <div class="card">
    <div class="section-title"><h2>Báo giá ${j.quote_version ? 'v' + j.quote_version : ''}</h2><span class="pill q-${j.quote_state}">${QUOTE[j.quote_state]}</span></div>
    ${j.quote_state !== 'none' ? quoteTable(j.items, j.quote_total) : ''}
    ${j.quote_note ? `<p>${esc(j.quote_note)}</p>` : ''}
    ${j.quote_decided_at ? `<p class="muted"><small>${j.quote_state === 'approved' ? 'Duyệt' : 'Quyết định'} lúc ${when(j.quote_decided_at)} bởi ${j.quote_decided_by === 'office' ? 'văn phòng (qua điện thoại)' : 'khách'}</small></p>` : ''}
    ${
      j.quote_state === 'sent' && open
        ? `<details><summary>Khách đồng ý qua điện thoại?</summary><label for="pn">Ghi chú (ai đồng ý, lúc nào)</label><input id="pn" maxlength="500"><p></p><button class="ok" id="papprove">Ghi nhận khách đồng ý</button></details>`
        : ''
    }
    ${open ? `<details ${j.quote_state === 'none' ? 'open' : ''}><summary><b>${j.quote_state === 'none' ? 'Lập báo giá' : 'Gửi báo giá mới'}</b></summary><div id="qe"></div><label for="qnote">Ghi chú cho khách</label><input id="qnote" maxlength="1000" value="${esc(j.quote_note || '')}"><p></p><button id="qsend">Gửi báo giá cho khách</button>
      ${j.status === 'in_progress' ? '<p class="muted"><small>Đang sửa: gửi báo giá mới thì thợ phải chờ khách duyệt lại mới hoàn thành được.</small></p>' : ''}</details>` : ''}
  </div>

  <div class="card">
    <h2>Thợ</h2>
    ${j.tech ? `<p><b>${esc(j.tech.name)}</b> · <a href="tel:${esc(j.tech.phone)}">${esc(j.tech.phone)}</a>${j.tech.last_seen_at ? ` · vị trí lúc ${when(j.tech.last_seen_at)} <a target="_blank" rel="noopener" href="${mapLink(j.tech.last_lat, j.tech.last_lng)}">xem</a>` : ''}</p>` : ''}
    ${
      j.status === 'new'
        ? `<div class="row"><select id="tsel" aria-label="Chọn thợ"><option value="">Chọn thợ…</option>${techs.map((t) => `<option value="${t.id}">${esc(t.name)} · ${t.active_jobs} việc đang làm</option>`).join('')}</select><button id="offer">Mời thợ</button></div>`
        : ''
    }
    ${j.status === 'assigned' ? '<p><button class="bad" id="unassign">Gỡ thợ khỏi việc</button></p>' : ''}
    ${offers ? `<ul class="muted">${offers}</ul>` : ''}
  </div>

  <div class="card">
    <h2>Thi công</h2>
    <dl class="kv">
      <dt>Đến nơi</dt><dd>${when(j.arrived_at) || '—'}</dd>
      <dt>Bắt đầu</dt><dd>${when(j.started_at) || '—'}</dd>
      <dt>Hoàn thành</dt><dd>${when(j.done_at) || '—'}${j.signed_name ? ' · khách ký: ' + esc(j.signed_name) : ''}</dd>
      ${j.work_note ? `<dt>Ghi chú thợ</dt><dd>${esc(j.work_note)}</dd>` : ''}
      ${j.cash_collected != null ? `<dt>Thợ đã thu</dt><dd><b>${vnd(j.cash_collected)}</b></dd>` : ''}
      ${j.warranty_until ? `<dt>Bảo hành đến</dt><dd>${day(j.warranty_until)}</dd>` : ''}
    </dl>
    ${j.materials.length ? `<h3>Vật tư đã dùng</h3><ul>${j.materials.map((m) => `<li>${esc(m.name)}: ${esc(m.qty)} ${esc(m.unit || '')}${m.note ? ' · ' + esc(m.note) : ''}</li>`).join('')}</ul>` : ''}
    ${j.photos.length ? `<div class="photos">${j.photos.map(ph).join('')}</div>` : '<p class="muted">Chưa có ảnh.</p>'}
  </div>

  ${
    j.status === 'done'
      ? `<div class="card"><h2>Thu tiền & đóng việc</h2>
      <div class="grid2"><div><label for="pa">Số tiền đã nhận</label><input id="pa" type="number" inputmode="numeric" value="${j.quote_total}"></div>
      <div><label for="pm">Hình thức</label><select id="pm"><option value="cash">Tiền mặt</option><option value="transfer" ${j.transfer_received ? 'selected' : ''}>Chuyển khoản</option></select></div></div>
      <label for="pnote">Ghi chú <small class="muted">(bắt buộc nếu khác báo giá ${vnd(j.quote_total)})</small></label><input id="pnote" maxlength="500">
      ${j.transfers.length ? `<div class="notice ok">Chuyển khoản đã về (SePay xác nhận): <b>${vnd(j.transfer_received)}</b><ul>${j.transfers.map((t) => `<li>${vnd(t.amount)} · ${esc(t.txn_at || when(t.received_at))} · ${esc(t.content || '')}${t.note ? ' · ' + esc(t.note) : ''}</li>`).join('')}</ul></div>` : ''}
      ${j.cash_collected != null ? `<p>Thợ báo đã thu tiền mặt: <b>${vnd(j.cash_collected)}</b>. Nhận lại tiền từ thợ trước khi xác nhận.</p>` : ''}
      ${j.pay ? `<p class="notice">Nếu khách chuyển khoản: tìm trong sao kê khoản <b>${vnd(j.pay.amount)}</b> với nội dung <b>${esc(j.pay.note)}</b> vào tài khoản ${esc(j.pay.bank)} ${esc(j.pay.account)}. Chưa thấy tiền về thì chưa bấm xác nhận.</p>` : ''}
      <p></p><button class="ok" id="close">Xác nhận đã nhận tiền</button>
      <details><summary>Sửa số tiền mặt thợ đã thu</summary><div class="row"><input id="fc" type="number" inputmode="numeric" placeholder="Số đúng" value="${j.cash_collected ?? ''}" style="max-width:180px"><input id="fcn" placeholder="Lý do (bắt buộc)"><button class="ghost" id="fcsave">Lưu</button></div></details></div>`
      : ''
  }
  ${j.status === 'closed' ? `<div class="card"><h2>Đã thu tiền</h2><p>${vnd(j.paid_amount)} · ${j.paid_method === 'cash' ? 'tiền mặt' : 'chuyển khoản'} · ${when(j.paid_at)}${j.paid_note ? ' · ' + esc(j.paid_note) : ''}</p></div>` : ''}
  ${j.status === 'cancelled' ? `<div class="card notice bad">Đã huỷ: ${esc(j.cancel_reason || '')}</div>` : ''}

  <div class="card"><h2>Diễn biến</h2>${timeline(j.events)}</div>
  ${open ? `<div class="card"><details><summary>Huỷ việc</summary><label for="cr">Lý do</label><input id="cr" maxlength="500"><p></p><button class="bad" id="cancel">Huỷ việc</button></details></div>` : ''}`;

  const q = open ? quoteEditor($('#qe'), j.items) : null;
  const on = (id, fn) => $(id) && ($(id).onclick = () => act($(id), fn));
  const post = async (path, body, method = 'POST') => renderJob(await api(method, `/office/jobs/${j.id}${path}`, body));
  on('#qsend', async () => {
    const items = q.read();
    if (!confirm(`Gửi báo giá ${vnd(items.reduce((s, it) => s + Math.round(it.qty * it.unit_price), 0))} cho khách?`)) return;
    await post('/quote', { items, note: $('#qnote').value }, 'PUT');
    toast('Đã gửi báo giá. Nhớ báo khách mở link để duyệt.');
    loadList();
  });
  on('#papprove', () => post('/quote/approve', { version: j.quote_version, note: $('#pn').value }));
  on('#offer', async () => {
    if (!$('#tsel').value) return toast('Chọn thợ', true);
    await post('/offer', { tech_id: Number($('#tsel').value) });
    toast('Đã mời thợ. Chờ thợ nhận trên app.');
    loadList();
  });
  on('#unassign', async () => confirm('Gỡ thợ khỏi việc này?') && post('/unassign', {}));
  on('#fcsave', async () => {
    const v = $('#fc').value.trim();
    await post('/cash', { cash_collected: v === '' ? null : Number(v), note: $('#fcn').value });
    toast('Đã sửa');
  });
  on('#close', async () => {
    await post('/close', { amount: Number($('#pa').value), method: $('#pm').value, note: $('#pnote').value });
    toast('Đã đóng việc');
    loadList();
  });
  on('#cancel', async () => {
    if (!confirm('Huỷ việc này?')) return;
    await post('/cancel', { reason: $('#cr').value });
    loadList();
  });
  on('#link', async () => {
    if (!confirm('Tạo link mới? Link cũ của khách sẽ không mở được nữa.')) return;
    const r = await api('POST', `/office/jobs/${j.id}/link`, {});
    const url = `${location.origin}/theo-doi#${r.token}`;
    $('#linkbox').innerHTML = `<div class="notice">Gửi link này cho khách (Zalo/SMS):<div class="linkbox"><input readonly value="${esc(url)}" id="lk"><button id="lkc">Chép</button></div></div>`;
    $('#lkc').onclick = async () => (await navigator.clipboard.writeText(url).catch(() => $('#lk').select()), toast('Đã chép'));
  });
  on('#edit', async () => {
    $('#editbox').innerHTML = jobForm(j) + '<p></p><button id="esave">Lưu</button>';
    on('#esave', async () => {
      await post('', { ...readJobForm(), ver: j.row_ver }, 'PATCH');
      toast('Đã lưu');
      loadList();
    });
  });
}

let services = null;
const svcList = async () => (services = services || (await api('GET', '/office/services')));
function jobForm(j = {}) {
  return `<div class="grid2">
    <div><label for="jn">Tên khách</label><input id="jn" value="${esc(j.customer_name || '')}"></div>
    <div><label for="jp">Số điện thoại</label><input id="jp" inputmode="tel" value="${esc(j.phone || '')}"></div></div>
    <label for="ja">Địa chỉ</label><input id="ja" value="${esc(j.address || '')}">
    <label for="js">Dịch vụ</label><select id="js"><option value="">—</option>${(services || [])
      .filter((s) => s.is_active || s.id === (j.service && j.service.id))
      .map((s) => `<option value="${s.id}" ${j.service && j.service.id === s.id ? 'selected' : ''}>${esc(s.name)}</option>`)
      .join('')}</select>
    <label for="jd">Hư hỏng</label><textarea id="jd">${esc(j.description || '')}</textarea>
    <label for="jt">Thời gian khách muốn</label><input id="jt" value="${esc(j.preferred_time || '')}">`;
}
const readJobForm = () => ({
  customer_name: $('#jn').value,
  phone: $('#jp').value,
  address: $('#ja').value,
  service_id: $('#js').value ? Number($('#js').value) : null,
  description: $('#jd').value,
  preferred_time: $('#jt').value
});
async function newJobForm() {
  await svcList();
  $('#detail').innerHTML = `<div class="card"><h2>Tạo việc từ cuộc gọi</h2>${jobForm()}<p></p><button id="jcreate">Tạo việc</button></div>`;
  $('#jcreate').onclick = () =>
    act($('#jcreate'), async () => {
      const r = await api('POST', '/office/jobs', readJobForm());
      await loadList();
      await openJob(r.id);
      const url = `${location.origin}/theo-doi#${r.token}`;
      $('#linkbox').innerHTML = `<div class="notice">Đã tạo ${esc(r.code)}. Gửi link theo dõi cho khách:<div class="linkbox"><input readonly value="${esc(url)}"></div></div>`;
    });
}
svcList().catch(() => {});

// ---------------- incoming transfers (SePay) ----------------
let bankFilter = 'unmatched';
async function bankView() {
  const rows = await api('GET', '/office/bank?state=' + bankFilter);
  const ST = { matched: 'Đã khớp', unmatched: 'Chưa khớp', ignored: 'Bỏ qua' };
  $('#view').innerHTML = `<div class="card"><div class="section-title"><h2>Tiền chuyển khoản về</h2>
    <select id="bf" style="max-width:200px">${[['unmatched', 'Chưa khớp'], ['matched', 'Đã khớp'], ['ignored', 'Bỏ qua'], ['', 'Tất cả']].map(([k, v]) => `<option value="${k}" ${k === bankFilter ? 'selected' : ''}>${v}</option>`).join('')}</select></div>
    <p class="muted"><small>SePay báo về mỗi khi tài khoản công ty có tiền vào. Khoản có mã việc (PLxxxxx) tự khớp. Khoản chưa khớp: gọi khách hỏi rồi gắn vào đúng việc, hoặc bỏ qua nếu không phải tiền sửa chữa.</small></p>
    <table><thead><tr><th>Lúc</th><th>Số tiền</th><th>Nội dung</th><th>Trạng thái</th><th></th></tr></thead><tbody>
    ${rows
      .map(
        (t) => `<tr data-id="${t.id}"><td>${esc(t.txn_at || when(t.received_at))}</td><td><b>${vnd(t.amount)}</b></td><td>${esc(t.content || '')}<br><small class="muted">${esc(t.reference || '')}${t.note ? ' · ' + esc(t.note) : ''}</small></td>
      <td>${ST[t.state]}${t.job_code ? ' · ' + esc(t.job_code) : ''}</td>
      <td>${t.state === 'unmatched' ? `<div class="row"><input class="bc" placeholder="Mã việc, vd PL-00012" style="min-width:140px"><input class="bn" placeholder="Lý do / ai xác nhận"><button class="ghost ba">Gắn</button><button class="ghost bi">Bỏ qua</button></div>` : ''}</td></tr>`
      )
      .join('') || '<tr><td colspan="5" class="muted">Không có khoản nào.</td></tr>'}</tbody></table></div>`;
  $('#bf').onchange = () => ((bankFilter = $('#bf').value), bankView());
  $$('#view tr[data-id]').forEach((tr) => {
    const go = (btn, what, body) =>
      act(btn, async () => {
        await api('POST', `/office/bank/${tr.dataset.id}/${what}`, body);
        toast('Đã lưu');
        bankView();
      });
    const a = tr.querySelector('.ba'),
      i = tr.querySelector('.bi');
    if (a) a.onclick = () => go(a, 'attach', { code: tr.querySelector('.bc').value, note: tr.querySelector('.bn').value });
    if (i) i.onclick = () => go(i, 'ignore', { note: tr.querySelector('.bn').value });
  });
}

// ---------------- technician cash ----------------
async function cashView(techId = null) {
  const rows = await api('GET', '/office/cash');
  const d = techId ? await api('GET', '/office/cash/' + techId) : null;
  $('#view').innerHTML = `<div class="split"><div class="card"><h2>Tiền mặt thợ đang giữ</h2>
    <table><thead><tr><th>Thợ</th><th>Đang giữ</th><th>Nộp lần cuối</th></tr></thead><tbody>
    ${rows.map((t) => `<tr><td><a href="#" data-tech="${t.id}">${esc(t.name)}</a>${t.is_active ? '' : ' <small class="muted">(đã khoá)</small>'}</td><td><b style="color:${t.held > 0 ? 'var(--bad)' : 'inherit'}">${vnd(t.held)}</b></td><td>${when(t.last_handover) || '—'}</td></tr>`).join('') || '<tr><td colspan="3" class="muted">Chưa có thợ.</td></tr>'}
    </tbody></table><p class="muted"><small>Đang giữ = tiền mặt thợ báo đã thu ở các việc đã xong − tiền thợ đã nộp lại văn phòng.</small></p></div>
    <div>${
      d
        ? `<div class="card"><h2>${esc(d.tech.name)}: đang giữ ${vnd(d.held)}</h2>
      <p class="muted">Đã thu ${vnd(d.collected)} · đã nộp ${vnd(d.handed)}</p>
      ${d.held > 0 ? `<div class="row"><input id="ha" type="number" inputmode="numeric" value="${d.held}" style="max-width:180px"><input id="hn" placeholder="Ghi chú (không bắt buộc)"><button class="ok" id="hsave">Đã nhận tiền từ thợ</button></div>` : '<p class="notice ok">Thợ không giữ tiền nào.</p>'}
      </div>
      <div class="card"><h3>Việc thợ thu tiền mặt</h3><table><thead><tr><th>Việc</th><th>Xong lúc</th><th>Báo giá</th><th>Thợ thu</th></tr></thead><tbody>
      ${d.jobs.map((j) => `<tr><td>${esc(j.code)} · ${esc(j.customer_name)}</td><td>${when(j.done_at)}</td><td>${vnd(j.quote_total)}</td><td><b>${vnd(j.cash_collected)}</b></td></tr>`).join('') || '<tr><td colspan="4" class="muted">Chưa có.</td></tr>'}</tbody></table></div>
      <div class="card"><h3>Các lần nộp</h3><ul>${d.handovers.map((h) => `<li>${when(h.received_at)}: <b>${vnd(h.amount)}</b> · ${esc(h.received_by.split(':').slice(2).join(':'))}${h.note ? ' · ' + esc(h.note) : ''}</li>`).join('') || '<li class="muted">Chưa nộp lần nào.</li>'}</ul></div>`
        : '<div class="card muted">Chọn một thợ để xem chi tiết và ghi nhận tiền nộp.</div>'
    }</div></div>`;
  $$('[data-tech]').forEach((a) => (a.onclick = (e) => (e.preventDefault(), cashView(Number(a.dataset.tech)))));
  if ($('#hsave'))
    $('#hsave').onclick = () =>
      act($('#hsave'), async () => {
        const amount = Number($('#ha').value);
        if (!confirm(`Xác nhận đã nhận ${vnd(amount)} tiền mặt từ ${d.tech.name}?`)) return;
        await api('POST', '/office/cash/' + techId, { amount, note: $('#hn').value });
        toast('Đã ghi nhận');
        cashView(techId);
      });
}

// ---------------- maintenance contracts ----------------
async function contractsView() {
  const rows = await api('GET', '/office/contracts');
  await svcList();
  const owner = me.role === 'owner';
  const ST = { active: 'Đang chạy', paused: 'Tạm dừng', ended: 'Đã kết thúc' };
  const d2 = (s) => (s ? s.split('-').reverse().join('/') : '—');
  $('#view').innerHTML = `<div class="card"><div class="section-title"><h2>Hợp đồng bảo trì định kỳ</h2><button class="ghost" id="crun">Tạo việc đến hạn ngay</button></div>
    <p class="muted"><small>Mỗi sáng hệ thống tự tạo việc cho hợp đồng sắp đến hạn (trước số ngày cài ở "Dịch vụ & cài đặt"). Việc tạo ra đã có giá theo hợp đồng và coi như khách đã duyệt; văn phòng chỉ cần mời thợ.</small></p>
    <table><thead><tr><th>Mã</th><th>Khách</th><th>Chu kỳ</th><th>Giá / lần</th><th>Lần tới</th><th>Trạng thái</th>${owner ? '<th></th>' : ''}</tr></thead><tbody>
    ${rows
      .map(
        (c) => `<tr><td>${esc(c.code)}</td><td>${esc(c.customer_name)}${c.company ? ' · ' + esc(c.company) : ''}<br><small class="muted">${esc(c.address)} · ${esc(c.service || '')}</small></td>
      <td>${c.interval_months} tháng</td><td>${c.visit_price ? vnd(c.visit_price) : 'Trả trước'}</td><td>${d2(c.next_due)}${c.end_date ? `<br><small class="muted">hết HĐ ${d2(c.end_date)}</small>` : ''}</td>
      <td>${ST[c.status]}${c.open_job ? `<br><small>đang có việc ${esc(c.open_job)}</small>` : ''}<br><small class="muted">${c.visits_done} lần đã làm</small></td>
      ${owner ? `<td class="row"><button class="ghost" data-cedit="${c.id}">Sửa</button>${c.status === 'active' ? `<button class="ghost" data-cst="${c.id}" data-to="paused">Tạm dừng</button>` : c.status === 'paused' ? `<button class="ghost" data-cst="${c.id}" data-to="active">Chạy lại</button>` : ''}</td>` : ''}</tr>`
      )
      .join('') || `<tr><td colspan="7" class="muted">Chưa có hợp đồng.</td></tr>`}</tbody></table></div>
    ${owner ? `<div class="card" id="cform"></div>` : '<p class="muted">Chỉ chủ thêm hoặc sửa hợp đồng (có giá tiền).</p>'}`;
  const form = (c = {}) => {
    $('#cform').innerHTML = `<h2>${c.id ? 'Sửa hợp đồng ' + esc(c.code) : 'Thêm hợp đồng'}</h2>
      <div class="grid2"><div><label for="kn">Người liên hệ</label><input id="kn" value="${esc(c.customer_name || '')}"></div><div><label for="kc">Công ty / toà nhà</label><input id="kc" value="${esc(c.company || '')}"></div></div>
      <div class="grid2"><div><label for="kp">Số điện thoại</label><input id="kp" inputmode="tel" value="${esc(c.phone || '')}"></div><div><label for="ks">Dịch vụ</label><select id="ks"><option value="">—</option>${services.map((s) => `<option value="${s.id}" ${s.id === c.service_id ? 'selected' : ''}>${esc(s.name)}</option>`).join('')}</select></div></div>
      <label for="ka">Địa chỉ</label><input id="ka" value="${esc(c.address || '')}">
      <label for="kw">Nội dung mỗi lần bảo trì</label><textarea id="kw" placeholder="Ví dụ: vệ sinh 6 máy lạnh tầng 2, kiểm tra gas, đo dòng">${esc(c.scope || '')}</textarea>
      <div class="grid2"><div><label for="ki">Chu kỳ (tháng)</label><input id="ki" type="number" min="1" max="24" value="${c.interval_months || 3}"></div><div><label for="kv">Giá mỗi lần (0 = khách đã trả trước)</label><input id="kv" type="number" inputmode="numeric" value="${c.visit_price ?? 0}"></div></div>
      <div class="grid2"><div><label for="kd">Lần bảo trì tới</label><input id="kd" type="date" value="${esc(c.next_due || '')}"></div><div><label for="ke">Ngày hết hợp đồng (không bắt buộc)</label><input id="ke" type="date" value="${esc(c.end_date || '')}"></div></div>
      <label for="kx">Ghi chú nội bộ</label><input id="kx" value="${esc(c.note || '')}">
      <p class="row"><button id="ksave">${c.id ? 'Lưu' : 'Thêm hợp đồng'}</button>${c.id ? '<button class="ghost" id="knew">Thêm hợp đồng mới</button>' : ''}</p>`;
    $('#ksave').onclick = () =>
      act($('#ksave'), async () => {
        const body = {
          customer_name: $('#kn').value, company: $('#kc').value, phone: $('#kp').value, address: $('#ka').value,
          service_id: $('#ks').value ? Number($('#ks').value) : null, scope: $('#kw').value,
          interval_months: Number($('#ki').value), visit_price: Number($('#kv').value),
          next_due: $('#kd').value, end_date: $('#ke').value || null, note: $('#kx').value
        };
        if (c.id) await api('PATCH', '/office/contracts/' + c.id, { ...body, ver: c.row_ver });
        else await api('POST', '/office/contracts', body);
        toast('Đã lưu hợp đồng');
        contractsView();
      });
    if ($('#knew')) $('#knew').onclick = () => form();
  };
  if (owner) form();
  $('#crun').onclick = () =>
    act($('#crun'), async () => {
      const r = await api('POST', '/office/contracts/run', {});
      toast(r.created.length ? `Đã tạo ${r.created.length} việc: ${r.created.map((x) => x.job).join(', ')}` : r.skipped.length ? 'Hợp đồng đến hạn còn việc lần trước chưa xong' : 'Chưa có hợp đồng nào đến hạn');
      contractsView();
    });
  $$('[data-cedit]').forEach((b) => (b.onclick = () => (form(rows.find((c) => c.id === Number(b.dataset.cedit))), $('#cform').scrollIntoView())));
  $$('[data-cst]').forEach(
    (b) =>
      (b.onclick = () =>
        act(b, async () => {
          await api('PATCH', '/office/contracts/' + b.dataset.cst, { status: b.dataset.to });
          contractsView();
        }))
  );
}

// ---------------- technicians ----------------
async function techsView() {
  const ts = await api('GET', '/office/techs');
  $('#view').innerHTML = `<div class="card"><h2>Thợ đang hoạt động</h2><table><thead><tr><th>Tên</th><th>SĐT</th><th>Việc đang làm</th><th>Đang được mời</th><th>Vị trí gần nhất</th></tr></thead><tbody>
    ${ts.map((t) => `<tr><td>${esc(t.name)}</td><td><a href="tel:${esc(t.phone)}">${esc(t.phone)}</a></td><td>${t.active_jobs}</td><td>${t.pending_offers}</td><td>${t.last_seen_at ? `${when(t.last_seen_at)} · <a target="_blank" rel="noopener" href="${mapLink(t.last_lat, t.last_lng)}">bản đồ</a>` : '—'}</td></tr>`).join('')}
    </tbody></table><p class="muted"><small>Vị trí chỉ cập nhật khi thợ đang mở app và có việc.</small></p></div>`;
}

// ---------------- staff ----------------
async function staffView() {
  const rows = await api('GET', '/office/staff');
  const owner = me.role === 'owner';
  const ROLE = { owner: 'Chủ', office: 'Văn phòng', tech: 'Thợ' };
  $('#view').innerHTML = `<div class="card"><h2>Nhân viên</h2><table><thead><tr><th>Tên</th><th>SĐT</th><th>Vai trò</th><th>Trạng thái</th>${owner ? '<th></th>' : ''}</tr></thead><tbody>
    ${rows
      .map(
        (s) => `<tr><td>${esc(s.name)}</td><td>${esc(s.phone)}</td><td>${ROLE[s.role]}</td><td>${s.is_active ? 'Đang làm' : 'Đã khoá'}${s.locked_until && s.locked_until > new Date().toISOString() ? ' · tạm khoá do sai mật khẩu' : ''}</td>
      ${owner ? `<td class="row"><button class="ghost" data-reset="${s.id}">Đặt lại mật khẩu</button>${s.id !== me.id ? `<button class="ghost" data-toggle="${s.id}" data-on="${s.is_active}">${s.is_active ? 'Khoá' : 'Mở lại'}</button>` : ''}</td>` : ''}</tr>`
      )
      .join('')}</tbody></table></div>
    ${
      owner
        ? `<div class="card"><h2>Thêm nhân viên</h2><div class="grid2"><div><label for="sn">Tên</label><input id="sn"></div><div><label for="sp">SĐT</label><input id="sp" inputmode="tel"></div></div>
      <label for="sr">Vai trò</label><select id="sr"><option value="tech">Thợ</option><option value="office">Văn phòng</option><option value="owner">Chủ</option></select>
      <p></p><button id="sadd">Thêm</button><div id="spass"></div></div>`
        : ''
    }`;
  const showPass = (name, p) =>
    ($('#spass') || $('#view')).insertAdjacentHTML(
      'beforeend',
      `<div class="notice">Mật khẩu của ${esc(name)}: <b style="font-family:monospace;font-size:1.1rem">${esc(p)}</b><br><small>Chỉ hiện một lần. Đưa trực tiếp cho người đó; không gửi vào nhóm chat.</small></div>`
    );
  if ($('#sadd'))
    $('#sadd').onclick = () =>
      act($('#sadd'), async () => {
        const r = await api('POST', '/office/staff', { name: $('#sn').value, phone: $('#sp').value, role: $('#sr').value });
        const name = $('#sn').value;
        await staffView();
        showPass(name, r.password);
      });
  $$('[data-reset]').forEach(
    (b) =>
      (b.onclick = () =>
        act(b, async () => {
          if (!confirm('Đặt lại mật khẩu? Người này sẽ bị đăng xuất.')) return;
          const r = await api('POST', `/office/staff/${b.dataset.reset}/reset`, {});
          showPass(rows.find((s) => s.id === Number(b.dataset.reset)).name, r.password);
        }))
  );
  $$('[data-toggle]').forEach(
    (b) =>
      (b.onclick = () =>
        act(b, async () => {
          await api('PATCH', `/office/staff/${b.dataset.toggle}`, { is_active: b.dataset.on !== '1' });
          staffView();
        }))
  );
}

// ---------------- services & settings ----------------
async function servicesView() {
  services = await api('GET', '/office/services');
  const st = await api('GET', '/office/settings');
  const owner = me.role === 'owner';
  $('#view').innerHTML = `<div class="card"><h2>Dịch vụ</h2><table><thead><tr><th>Tên</th><th>Bảo hành (ngày)</th><th>Hiện cho khách</th>${owner ? '<th></th>' : ''}</tr></thead><tbody>
    ${services
      .map(
        (s) => `<tr data-id="${s.id}"><td>${owner ? `<input class="vn" value="${esc(s.name)}">` : esc(s.name)}</td><td>${owner ? `<input class="vd" type="number" min="0" value="${s.warranty_days}" style="width:90px">` : s.warranty_days}</td>
      <td>${owner ? `<input class="va" type="checkbox" ${s.is_active ? 'checked' : ''} style="width:auto">` : s.is_active ? 'Có' : 'Không'}</td>${owner ? '<td><button class="ghost vs">Lưu</button></td>' : ''}</tr>`
      )
      .join('')}</tbody></table>
    ${owner ? `<h3 style="margin-top:14px">Thêm dịch vụ</h3><div class="row"><input id="nvn" placeholder="Tên dịch vụ"><input id="nvd" type="number" placeholder="Bảo hành (ngày)" value="90" style="max-width:160px"><button id="nvadd">Thêm</button></div>` : ''}</div>
    <div class="card"><h2>Cài đặt</h2>
    <label for="cl">Tạo việc bảo trì trước hạn bao nhiêu ngày</label>
    <div class="row"><input id="cl" type="number" min="0" max="30" value="${esc(st.contract_lead_days ?? 3)}" ${owner ? '' : 'disabled'} style="max-width:160px">${owner ? '<button id="clsave">Lưu</button>' : ''}</div>
    <label for="om">Thời gian thợ được trả lời lời mời (phút)</label>
    <div class="row"><input id="om" type="number" min="1" max="240" value="${esc(st.offer_minutes || 10)}" ${owner ? '' : 'disabled'} style="max-width:160px">${owner ? '<button id="omsave">Lưu</button>' : ''}</div></div>
    <div class="card"><h2>Tài khoản nhận chuyển khoản (VietQR)</h2>
    <p class="muted"><small>Khách quét mã QR sẽ chuyển vào tài khoản này. Mỗi lần đổi đều ghi nhật ký và báo vào nhóm Telegram văn phòng.</small></p>
    <label for="bb">Ngân hàng</label><select id="bb" ${owner ? '' : 'disabled'}><option value="">— Không dùng QR —</option>${Object.entries(st.banks).map(([bin, name]) => `<option value="${bin}" ${bin === st.bank_bin ? 'selected' : ''}>${esc(name)} (${bin})</option>`).join('')}${st.bank_bin && !st.banks[st.bank_bin] ? `<option value="${esc(st.bank_bin)}" selected>${esc(st.bank_bin)}</option>` : ''}</select>
    <div class="grid2"><div><label for="ba">Số tài khoản</label><input id="ba" inputmode="numeric" value="${esc(st.bank_account || '')}" ${owner ? '' : 'disabled'}></div>
    <div><label for="bh">Chủ tài khoản (không dấu)</label><input id="bh" value="${esc(st.bank_holder || '')}" ${owner ? '' : 'disabled'}></div></div>
    ${owner ? '<p></p><button id="bsave">Lưu tài khoản</button>' : ''}
    <h3 style="margin-top:16px">Tự động đối soát qua SePay: ${st.bank_feed ? '<span class="pill q-approved">đang bật</span>' : '<span class="pill">chưa bật</span>'}</h3>
    <p class="muted"><small>${st.bank_feed ? 'Trong SePay, webhook trỏ về' : 'Cách bật: tạo webhook trong SePay (sự kiện "Có tiền vào", xác thực API Key) trỏ về'} <code>${esc(location.origin)}/api/bank/sepay</code>${st.bank_feed ? '.' : ', rồi khai báo cùng khoá đó làm secret SEPAY_API_KEY trên Cloudflare. Nên đặt tiền tố mã thanh toán là PL.'}</small></p></div>`;
  if ($('#bsave'))
    $('#bsave').onclick = () =>
      act($('#bsave'), async () => {
        if (!confirm('Đổi tài khoản nhận tiền? Kiểm tra lại số tài khoản thật kỹ.')) return;
        await api('PUT', '/office/settings', { bank_bin: $('#bb').value, bank_account: $('#ba').value.trim(), bank_holder: $('#bh').value });
        toast('Đã lưu tài khoản');
      });
  $$('.vs').forEach(
    (b) =>
      (b.onclick = () =>
        act(b, async () => {
          const tr = b.closest('tr');
          await api('PATCH', `/office/services/${tr.dataset.id}`, {
            name: tr.querySelector('.vn').value,
            warranty_days: Number(tr.querySelector('.vd').value),
            is_active: tr.querySelector('.va').checked
          });
          toast('Đã lưu');
        }))
  );
  if ($('#nvadd'))
    $('#nvadd').onclick = () =>
      act($('#nvadd'), async () => {
        await api('POST', '/office/services', { name: $('#nvn').value, warranty_days: Number($('#nvd').value) });
        servicesView();
      });
  if ($('#clsave')) $('#clsave').onclick = () => act($('#clsave'), async () => (await api('PUT', '/office/settings', { contract_lead_days: Number($('#cl').value) }), toast('Đã lưu')));
  if ($('#omsave')) $('#omsave').onclick = () => act($('#omsave'), async () => (await api('PUT', '/office/settings', { offer_minutes: Number($('#om').value) }), toast('Đã lưu')));
}

// ---------------- audit ----------------
async function auditView() {
  const rows = await api('GET', '/office/audit');
  $('#view').innerHTML = `<div class="card"><h2>Nhật ký thao tác (300 dòng gần nhất)</h2><table><thead><tr><th>Lúc</th><th>Ai</th><th>Việc</th><th>Đối tượng</th><th>Ghi chú</th></tr></thead><tbody>
    ${rows.map((a) => `<tr><td>${when(a.at)}</td><td>${esc(a.actor.split(':').slice(2).join(':'))}</td><td>${esc(a.action)}</td><td>${esc(a.target || '')}</td><td><small>${esc(a.note || '')}</small></td></tr>`).join('')}</tbody></table></div>`;
}
