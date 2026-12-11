// Staff sign-in form shared by the office page and the technician app.
import { $, act, api } from './common.js';

export async function signedIn() {
  try {
    return await api('GET', '/auth/me');
  } catch {
    return null;
  }
}
export function loginForm(el, onDone, title) {
  el.innerHTML = `<form class="card" id="lf" style="max-width:420px;margin:40px auto">
    <h1>${title}</h1>
    <label for="lp">Số điện thoại</label><input id="lp" inputmode="tel" autocomplete="username" required>
    <label for="lw">Mật khẩu</label><input id="lw" type="password" autocomplete="current-password" required>
    <p></p><button class="big" id="lb">Đăng nhập</button></form>`;
  $('#lf').onsubmit = (ev) => {
    ev.preventDefault();
    act($('#lb'), async () => onDone(await api('POST', '/auth/login', { phone: $('#lp').value, password: $('#lw').value })));
  };
}
export function logoutButton(btn) {
  btn.classList.remove('hidden');
  btn.onclick = async () => {
    await api('POST', '/auth/logout').catch(() => {});
    location.reload();
  };
}
