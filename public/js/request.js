// Customer: send a repair request, then keep the private tracking link.
import { $, act, api, esc, toast, upload, where } from './common.js';

let pos = null;
const services = await api('GET', '/services').catch(() => []);
$('#service').insertAdjacentHTML('beforeend', services.map((s) => `<option value="${s.id}">${esc(s.name)}</option>`).join(''));

$('#loc').onclick = () =>
  act($('#loc'), async () => {
    pos = await where();
    $('#locmsg').textContent = pos ? 'Đã lấy vị trí ✓' : 'Không lấy được vị trí. Ghi rõ địa chỉ giúp.';
  });

$('#f').onsubmit = (ev) => {
  ev.preventDefault();
  act($('#send'), async () => {
    const fd = Object.fromEntries(new FormData($('#f')));
    const files = [...$('#photos').files].slice(0, 6);
    const r = await api('POST', '/jobs', {
      ...fd,
      service_id: fd.service_id ? Number(fd.service_id) : null,
      lat: pos && pos.lat,
      lng: pos && pos.lng
    });
    if (!r.token) return; // honeypot
    let failed = 0;
    for (const f of files) await upload(`/c/${r.token}/photos`, f).catch(() => failed++);
    const link = `${location.origin}/theo-doi#${r.token}`;
    localStorage.setItem('pl_jobs', JSON.stringify([{ code: r.code, token: r.token }, ...JSON.parse(localStorage.getItem('pl_jobs') || '[]')].slice(0, 10)));
    $('#f').classList.add('hidden');
    $('#sent').classList.remove('hidden');
    $('#sent').innerHTML = `
      <h2>Đã nhận yêu cầu ${esc(r.code)}</h2>
      <p>Văn phòng Phi Long sẽ gọi lại cho anh/chị. Báo giá và tình trạng việc xem ở đường link riêng dưới đây.
      <b>Hãy lưu link này</b>: ai có link đều xem được yêu cầu.</p>
      <div class="linkbox"><input readonly value="${esc(link)}" id="lnk"><button id="cp">Chép</button></div>
      ${failed ? `<p class="notice bad">${failed} ảnh chưa gửi được. Có thể gửi lại trong trang theo dõi.</p>` : ''}
      <p><a href="${esc(link)}">Mở trang theo dõi →</a></p>`;
    $('#cp').onclick = async () => {
      await navigator.clipboard.writeText(link).catch(() => $('#lnk').select());
      toast('Đã chép link');
    };
  });
};
