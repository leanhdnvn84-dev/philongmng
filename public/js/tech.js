// Technician app: offers with a countdown, own jobs, on-site steps (arrive, photos, quote, start, materials, sign, done).
import { $, $$, QUOTE, STATUS, act, api, esc, mapLink, payBox, quoteEditor, quoteTable, timeline, toast, upload, vnd, when, where } from './common.js';
import { loginForm, logoutButton, signedIn } from './login.js';

const app = $('#app');
let me = await signedIn(),
  openId = null,
  home = null,
  skew = 0;
window.onSignedOut = () => location.reload();

if (!me) loginForm(app, (u) => ((me = u), start()), 'Thợ Phi Long');
else start();

function start() {
  if (me.role !== 'tech') {
    app.innerHTML = `<div class="card"><p>Đây là app cho thợ. Văn phòng dùng <a href="/van-phong">/van-phong</a>.</p></div>`;
    return;
  }
  logoutButton($('#out'));
  addEventListener('hashchange', route);
  route();
  setInterval(() => document.visibilityState === 'visible' && !openId && loadHome(), 20000);
  setInterval(tick, 1000);
  setInterval(ping, 60000);
}
function route() {
  const m = location.hash.match(/^#job\/(\d+)$/);
  openId = m ? Number(m[1]) : null;
  openId ? loadJob(openId) : loadHome();
}

// position while the app is open and there is work (the office sees where the technician is)
async function ping() {
  if (!home || !home.jobs.length || document.visibilityState !== 'visible') return;
  const p = await where();
  if (p) api('POST', '/tech/ping', p).catch(() => {});
}
function tick() {
  $$('[data-exp]').forEach((el) => {
    const left = Math.max(0, Math.round((new Date(el.dataset.exp) - Date.now() - skew) / 1000));
    el.textContent = left ? `${Math.floor(left / 60)}:${String(left % 60).padStart(2, '0')}` : 'hết hạn';
  });
}

async function loadHome() {
  home = await api('GET', '/tech/home').catch(() => null);
  if (!home || openId) return;
  skew = Date.now() - new Date(home.server_time).getTime();
  app.innerHTML = `
    <h1>Chào ${esc(home.me.name)}</h1>
    ${home.cash.held > 0 ? `<div class="notice">Tiền mặt bạn đang giữ: <b>${vnd(home.cash.held)}</b>. Nộp lại văn phòng${home.cash.last_handover ? ' (lần nộp trước: ' + when(home.cash.last_handover) + ')' : ''}.</div>` : ''}
    ${home.offers.length ? '<h2>Việc mới mời bạn</h2>' : ''}
    ${home.offers
      .map(
        (o) => `<div class="card offer"><div class="section-title"><b>${esc(o.code)} · ${esc(o.service || '')}</b><span>còn <span class="count" data-exp="${o.expires_at}"></span></span></div>
      <p>${esc(o.address)}</p><p class="muted">${esc(o.description)}</p>${o.preferred_time ? `<p>Khách muốn: <b>${esc(o.preferred_time)}</b></p>` : ''}
      <div class="row"><button class="ok" data-acc="${o.id}">Nhận việc</button><button class="bad" data-dec="${o.id}">Từ chối</button></div></div>`
      )
      .join('')}
    <h2>Việc của tôi</h2>
    ${
      home.jobs.length
        ? home.jobs
            .map(
              (j) => `<a class="card" style="display:block;text-decoration:none;color:inherit" href="#job/${j.id}">
      <div class="section-title"><b>${esc(j.code)}</b><span class="pill ${j.status}">${STATUS[j.status]}</span></div>
      <div>${esc(j.customer_name)} · ${esc(j.address)}</div><div class="muted"><small>${esc(j.service || '')}${j.preferred_time ? ' · ' + esc(j.preferred_time) : ''} · ${QUOTE[j.quote_state]}</small></div></a>`
            )
            .join('')
        : '<p class="muted">Chưa có việc.</p>'
    }
    ${home.done.length ? `<h2>Đã xong 7 ngày qua</h2><ul>${home.done.map((d) => `<li>${esc(d.code)} · ${esc(d.address)} · ${when(d.done_at)}</li>`).join('')}</ul>` : ''}`;
  tick();
  $$('[data-acc]').forEach(
    (b) =>
      (b.onclick = () =>
        act(b, async () => {
          const r = await api('POST', `/tech/offers/${b.dataset.acc}`, { accept: true });
          toast('Đã nhận việc');
          location.hash = 'job/' + r.job_id;
        }))
  );
  $$('[data-dec]').forEach(
    (b) =>
      (b.onclick = () =>
        act(b, async () => {
          const reason = prompt('Lý do từ chối (không bắt buộc):');
          if (reason === null) return;
          await api('POST', `/tech/offers/${b.dataset.dec}`, { accept: false, reason });
          loadHome();
        }))
  );
}

async function loadJob(id) {
  const j = await api('GET', '/tech/jobs/' + id).catch(() => null);
  if (!j) {
    toast('Không mở được việc', true);
    location.hash = '';
    return;
  }
  renderJob(j);
}

function renderJob(j) {
  const active = ['assigned', 'in_progress'].includes(j.status);
  const count = (k) => j.photos.filter((p) => p.kind === k).length;
  const photos = (kind) =>
    `<div class="photos">${j.photos
      .filter((p) => p.kind === kind)
      .map((p) => `<figure><img loading="lazy" src="/api/tech/jobs/${j.id}/photos/${p.id}" alt=""></figure>`)
      .join('')}</div>`;
  const addPhoto = (kind, label) =>
    active ? `<label class="filebtn"><button type="button" class="ghost">📷 ${label}</button><input type="file" accept="image/*" capture="environment" multiple data-kind="${kind}"></label>` : '';
  const check = (on, txt) => `<div class="check ${on ? 'on' : ''}"><b>${on ? '✓' : ''}</b>${txt}</div>`;
  const quoteOk = j.quote_state === 'approved';

  app.innerHTML = `
    <p><a href="#">← Danh sách việc</a></p>
    <div class="card">
      <div class="section-title"><h1>${esc(j.code)}${j.is_warranty ? ' · Bảo hành' : ''}</h1><span class="pill ${j.status}">${STATUS[j.status]}</span></div>
      <p><b>${esc(j.customer_name)}</b> · <a href="tel:${esc(j.phone)}">📞 ${esc(j.phone)}</a></p>
      <p>${esc(j.address)} · <a target="_blank" rel="noopener" href="${mapLink(j.lat, j.lng, j.address)}">🗺 Chỉ đường</a></p>
      <p class="muted">${esc(j.service ? j.service.name : '')}${j.preferred_time ? ' · khách muốn ' + esc(j.preferred_time) : ''}</p>
      <p>${esc(j.description)}</p>
      ${j.photos.some((p) => p.kind === 'request') ? '<h3>Ảnh khách gửi</h3>' + photos('request') : ''}
      ${active && !j.arrived_at ? '<p></p><button class="big" id="arrive">Tôi đã đến nơi</button>' : j.arrived_at ? `<p class="muted">Đến lúc ${when(j.arrived_at)}</p>` : ''}
    </div>

    <div class="card">
      <div class="section-title"><h2>Báo giá</h2><span class="pill q-${j.quote_state}">${QUOTE[j.quote_state]}</span></div>
      ${j.quote_state !== 'none' ? quoteTable(j.items, j.quote_total) : '<p class="muted">Chưa có báo giá.</p>'}
      ${j.quote_state === 'sent' ? '<p class="notice">Chờ khách duyệt trên điện thoại của khách (link theo dõi), hoặc văn phòng ghi nhận khách đồng ý.</p>' : ''}
      ${j.quote_state === 'rejected' ? '<p class="notice bad">Khách chưa đồng ý. Gọi văn phòng trước khi làm tiếp.</p>' : ''}
      ${active ? `<details><summary>${j.quote_state === 'none' ? 'Lập báo giá tại chỗ' : 'Báo giá lại (phát sinh)'}</summary><div id="qe"></div><label for="qnote">Ghi chú cho khách</label><input id="qnote" maxlength="1000"><p></p><button id="qsend">Gửi báo giá cho khách</button></details>` : ''}
    </div>

    <div class="card">
      <h2>Trước khi sửa</h2>
      ${photos('before')}<p>${addPhoto('before', 'Chụp ảnh TRƯỚC')}</p>
      ${
        j.status === 'assigned'
          ? `${check(quoteOk, 'Báo giá đã được duyệt')}${check(count('before') > 0, 'Có ảnh trước khi sửa')}<p></p><button class="big ok" id="start" ${quoteOk && count('before') ? '' : 'disabled'}>Bắt đầu sửa</button>`
          : j.started_at
            ? `<p class="muted">Bắt đầu lúc ${when(j.started_at)}</p>`
            : ''
      }
    </div>

    ${
      j.status !== 'assigned'
        ? `<div class="card">
      <h2>Vật tư đã dùng</h2>
      <ul>${j.materials.map((m) => `<li>${esc(m.name)}: ${esc(m.qty)} ${esc(m.unit || '')}${m.note ? ' · ' + esc(m.note) : ''} ${active ? `<button class="ghost" data-mdel="${m.id}" aria-label="Xoá">✕</button>` : ''}</li>`).join('') || '<li class="muted">Chưa ghi.</li>'}</ul>
      ${active ? `<div class="row"><input id="mn" placeholder="Tên vật tư"><input id="mq" type="number" inputmode="decimal" placeholder="SL" style="max-width:80px"><input id="mu" placeholder="Đơn vị" style="max-width:100px"><button id="madd">Ghi</button></div>` : ''}
    </div>
    <div class="card">
      <h2>Sau khi sửa</h2>
      ${photos('after')}<p>${addPhoto('after', 'Chụp ảnh SAU')}</p>
    </div>`
        : ''
    }

    ${
      j.status === 'in_progress'
        ? `<div class="card">
      <h2>Khách ký nhận</h2>
      ${check(quoteOk, 'Báo giá hiện tại đã được duyệt')}${check(count('after') > 0, 'Có ảnh sau khi sửa')}${check(count('signature') > 0, 'Khách đã ký')}
      <p class="muted">Đưa máy cho khách ký vào khung dưới:</p>
      <canvas class="sign" id="sig"></canvas>
      <div class="row"><button class="ghost" id="sclear">Ký lại</button><button id="ssave">Lưu chữ ký</button></div>
      <label for="sn">Tên người ký nhận</label><input id="sn" value="${esc(j.customer_name)}" maxlength="80">
      <label for="wn">Ghi chú công việc</label><textarea id="wn" maxlength="2000" placeholder="Đã làm gì, lưu ý cho khách"></textarea>
      <label for="cc">Tiền mặt đã thu của khách <small class="muted">(để trống nếu chưa thu / khách chuyển khoản)</small></label>
      <input id="cc" type="number" inputmode="numeric" placeholder="${j.quote_total}">
      <details><summary>Khách muốn chuyển khoản? Cho khách quét mã</summary>${j.pay ? payBox(j.pay, 'Mã QR ' + vnd(j.pay.amount)) : '<p class="muted">Chưa cài tài khoản ngân hàng (chủ cài trong Văn phòng → Dịch vụ & cài đặt).</p>'}</details>
      <p></p><button class="big ok" id="done">Hoàn thành việc</button>
    </div>`
        : ''
    }
    ${j.status === 'done' || j.status === 'closed' ? `<div class="card notice ok">Đã xong lúc ${when(j.done_at)}, khách ký: ${esc(j.signed_name || '')}${j.cash_collected != null ? ' · bạn đã thu ' + vnd(j.cash_collected) : ''}${j.status === 'done' && j.pay ? payBox(j.pay, 'Khách còn phải trả ' + vnd(j.pay.amount)) : ''}</div>` : ''}
    <div class="card"><h2>Diễn biến</h2>${timeline(j.events)}</div>`;

  const q = active ? quoteEditor($('#qe'), j.items) : null;
  const on = (id, fn) => $(id) && ($(id).onclick = () => act($(id), fn));
  const post = async (path, body, method = 'POST') => renderJob(await api(method, `/tech/jobs/${j.id}${path}`, body));
  on('#arrive', async () => post('/arrive', (await where()) || {}));
  on('#start', async () => post('/start', (await where()) || {}));
  on('#qsend', async () => {
    const items = q.read();
    if (!confirm(`Gửi báo giá ${vnd(items.reduce((s, it) => s + Math.round(it.qty * it.unit_price), 0))} cho khách?`)) return;
    await post('/quote', { items, note: $('#qnote').value }, 'PUT');
    toast('Đã gửi. Nhờ khách mở link để duyệt.');
  });
  on('#madd', () => post('/materials', { name: $('#mn').value, qty: Number($('#mq').value), unit: $('#mu').value }));
  $$('[data-mdel]').forEach((b) => (b.onclick = () => act(b, () => post('/materials/delete', { id: Number(b.dataset.mdel) }))));
  $$('input[type=file][data-kind]').forEach(
    (inp) =>
      (inp.onchange = () =>
        act(null, async () => {
          for (const f of inp.files) await upload(`/tech/jobs/${j.id}/photos?kind=${inp.dataset.kind}`, f);
          toast('Đã lưu ảnh');
          loadJob(j.id);
        }))
  );
  if ($('#sig')) {
    const pad = signaturePad($('#sig'));
    $('#sclear').onclick = pad.clear;
    on('#ssave', async () => {
      if (pad.empty()) return toast('Khách chưa ký', true);
      const blob = await pad.blob();
      await api('POST', `/tech/jobs/${j.id}/photos?kind=signature`, undefined, { raw: blob, type: 'image/png' });
      toast('Đã lưu chữ ký');
      loadJob(j.id);
    });
    on('#done', async () => {
      if (!confirm('Xác nhận hoàn thành việc?')) return;
      const cc = $('#cc').value.trim();
      await post('/done', { signed_name: $('#sn').value, work_note: $('#wn').value, cash_collected: cc === '' ? null : Number(cc), ...((await where()) || {}) });
      toast('Đã hoàn thành. Cảm ơn!');
    });
  }
}

function signaturePad(c) {
  const ratio = devicePixelRatio || 1;
  c.width = c.clientWidth * ratio;
  c.height = c.clientHeight * ratio;
  const g = c.getContext('2d');
  g.scale(ratio, ratio);
  g.lineWidth = 2.5;
  g.lineCap = 'round';
  g.strokeStyle = '#111';
  let drawing = false,
    strokes = 0;
  const xy = (e) => {
    const r = c.getBoundingClientRect();
    return [e.clientX - r.left, e.clientY - r.top];
  };
  c.onpointerdown = (e) => {
    drawing = true;
    strokes++;
    c.setPointerCapture(e.pointerId);
    g.beginPath();
    g.moveTo(...xy(e));
  };
  c.onpointermove = (e) => {
    if (!drawing) return;
    g.lineTo(...xy(e));
    g.stroke();
  };
  c.onpointerup = c.onpointercancel = () => (drawing = false);
  return {
    clear: () => {
      g.clearRect(0, 0, c.width, c.height);
      strokes = 0;
    },
    empty: () => strokes === 0,
    blob: () => new Promise((ok) => c.toBlob(ok, 'image/png'))
  };
}
