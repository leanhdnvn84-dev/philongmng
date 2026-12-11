// Customer tracking page: /theo-doi#<token>. The token stays in the hash so it never reaches server logs.
import { $, QUOTE, STATUS, act, api, day, esc, payBox, quoteTable, timeline, toast, upload, vnd, when } from './common.js';

const app = $('#app');
const token = location.hash.slice(1);
const ORDER = ['new', 'assigned', 'in_progress', 'done', 'closed'];

if (!/^[0-9a-f]{48}$/.test(token)) {
  const mine = JSON.parse(localStorage.getItem('pl_jobs') || '[]');
  app.innerHTML = `<div class="card"><h1>Theo dõi yêu cầu</h1>
    ${
      mine.length
        ? `<p>Các yêu cầu đã gửi từ máy này:</p><ul>${mine.map((j) => `<li><a href="/theo-doi#${esc(j.token)}">${esc(j.code)}</a></li>`).join('')}</ul>`
        : '<p>Mở đường link riêng anh/chị nhận được khi gửi yêu cầu (hoặc văn phòng gửi qua tin nhắn).</p>'
    }
    <p><a href="/">Gửi yêu cầu mới →</a></p></div>`;
} else {
  addEventListener('hashchange', () => location.reload());
  await load();
  setInterval(() => document.visibilityState === 'visible' && !document.activeElement.matches('textarea,input') && load(), 30000);
}

async function load() {
  let j;
  try {
    j = await api('GET', '/c/' + token);
  } catch (e) {
    app.innerHTML = `<div class="card"><h1>Không tìm thấy</h1><p>Link không đúng hoặc đã được đổi. Gọi văn phòng Phi Long để nhận link mới.</p></div>`;
    return;
  }
  render(j);
}

function render(j) {
  const step = ORDER.indexOf(j.status);
  const photo = (p) =>
    `<figure><a href="/api/c/${token}/photos/${p.id}" target="_blank"><img loading="lazy" src="/api/c/${token}/photos/${p.id}" alt="Ảnh ${p.kind}"></a><figcaption>${{ request: 'Khách gửi', before: 'Trước', after: 'Sau' }[p.kind]}</figcaption></figure>`;
  app.innerHTML = `
    <div class="card">
      <div class="section-title"><h1>${esc(j.code)}${j.is_warranty ? ' · Bảo hành' : ''}</h1><span class="pill ${j.status}">${STATUS[j.status]}</span></div>
      ${j.status !== 'cancelled' ? `<div class="steps">${ORDER.map((_, i) => `<div class="${i <= step ? 'on' : ''}"></div>`).join('')}</div>` : ''}
      <p class="muted">${esc(j.service || '')} · ${esc(j.address)}</p>
      <p>${esc(j.description)}</p>
      ${j.tech ? `<div class="notice ok">Thợ phụ trách: <b>${esc(j.tech.name)}</b> · <a href="tel:${esc(j.tech.phone)}">${esc(j.tech.phone)}</a></div>` : ''}
      ${j.status === 'cancelled' ? `<div class="notice bad">Đã huỷ: ${esc(j.cancel_reason || '')}</div>` : ''}
    </div>
    ${quoteCard(j)}
    ${
      j.status === 'done' || j.status === 'closed'
        ? `<div class="card"><h2>Hoàn thành</h2>
           <p>Xong lúc ${when(j.done_at)}, người ký nhận: <b>${esc(j.signed_name || '')}</b>.</p>
           ${j.transfer_received && j.status !== 'closed' ? `<p class="notice ok">Phi Long đã nhận chuyển khoản <b>${vnd(j.transfer_received)}</b>.</p>` : ''}
           ${j.status === 'closed' ? `<p>Đã thanh toán: <b>${vnd(j.paid_amount)}</b></p>` : `<p>Số tiền theo báo giá: <b>${vnd(j.quote_total)}</b></p>${payBox(j.pay, j.pay && j.pay.amount < j.quote_total ? 'Phần còn lại: chuyển khoản' : 'Thanh toán bằng chuyển khoản')}`}
           ${j.warranty_until ? `<p class="notice ok">Bảo hành đến hết ngày <b>${day(j.warranty_until)}</b>.</p>` : ''}
           ${j.can_claim_warranty ? warrantyForm() : ''}</div>`
        : ''
    }
    <div class="card"><h2>Ảnh</h2>
      ${j.photos.length ? `<div class="photos">${j.photos.map(photo).join('')}</div>` : '<p class="muted">Chưa có ảnh.</p>'}
      ${j.status === 'new' ? `<p></p><label class="filebtn ghost button"><button type="button" class="ghost">+ Thêm ảnh chỗ hư</button><input type="file" accept="image/*" multiple id="addph"></label>` : ''}
    </div>
    <div class="card"><h2>Diễn biến</h2>${timeline(j.events)}</div>
    ${j.can_cancel ? `<div class="card"><details><summary>Huỷ yêu cầu</summary><label for="cr">Lý do</label><input id="cr" maxlength="500"><p></p><button class="bad" id="cancel">Huỷ yêu cầu</button></details></div>` : ''}`;

  const on = (id, fn) => $(id) && ($(id).onclick = fn);
  on('#qok', () => decide('approve'));
  on('#qno', () => decide('reject'));
  on('#cancel', () =>
    act($('#cancel'), async () => {
      if (!confirm('Huỷ yêu cầu này?')) return;
      render(await api('POST', `/c/${token}/cancel`, { reason: $('#cr').value }));
    })
  );
  on('#wsend', () =>
    act($('#wsend'), async () => {
      const r = await api('POST', `/c/${token}/warranty`, { description: $('#wd').value });
      const mine = JSON.parse(localStorage.getItem('pl_jobs') || '[]');
      localStorage.setItem('pl_jobs', JSON.stringify([{ code: r.code, token: r.token }, ...mine].slice(0, 10)));
      location.hash = r.token;
    })
  );
  if ($('#addph'))
    $('#addph').onchange = (ev) =>
      act(null, async () => {
        for (const f of [...ev.target.files].slice(0, 6)) await upload(`/c/${token}/photos`, f);
        toast('Đã gửi ảnh');
        load();
      });

  async function decide(decision) {
    const btn = $(decision === 'approve' ? '#qok' : '#qno');
    await act(btn, async () => {
      if (decision === 'approve' && !confirm(`Đồng ý báo giá ${vnd(j.quote_total)}?`)) return;
      render(await api('POST', `/c/${token}/quote`, { decision, version: j.quote_version, note: $('#qn') ? $('#qn').value : '' }));
      toast(decision === 'approve' ? 'Đã duyệt báo giá. Cảm ơn anh/chị!' : 'Đã gửi ý kiến cho văn phòng');
    });
  }
}

function quoteCard(j) {
  if (j.quote_state === 'none') return j.status === 'cancelled' ? '' : `<div class="card"><h2>Báo giá</h2><p class="muted">Văn phòng đang xem yêu cầu, sẽ báo giá sớm.</p></div>`;
  return `<div class="card"><div class="section-title"><h2>Báo giá</h2><span class="pill q-${j.quote_state}">${QUOTE[j.quote_state]}</span></div>
    ${quoteTable(j.items, j.quote_total)}
    ${j.quote_note ? `<p>${esc(j.quote_note)}</p>` : ''}
    ${
      j.quote_state === 'sent'
        ? `<label for="qn">Ý kiến <small class="muted">(không bắt buộc)</small></label><input id="qn" maxlength="500">
           <p></p><div class="row"><button class="ok" id="qok">Đồng ý báo giá</button><button class="bad" id="qno">Không đồng ý</button></div>
           <p class="muted"><small>Thợ chỉ bắt đầu làm sau khi anh/chị đồng ý. Nếu phát sinh thêm, Phi Long sẽ gửi báo giá mới để anh/chị duyệt lại.</small></p>`
        : ''
    }</div>`;
}
function warrantyForm() {
  return `<details><summary><b>Báo lỗi bảo hành</b></summary>
    <label for="wd">Lỗi gặp lại thế nào?</label><textarea id="wd" maxlength="2000"></textarea>
    <p></p><button id="wsend">Gửi yêu cầu bảo hành</button></details>`;
}
