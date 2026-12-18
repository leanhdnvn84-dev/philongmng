// Thay google.script.run (Apps Script) bằng gọi HTTP tới Worker: /api/<tên hàm>.
// Giữ nguyên cách gọi withSuccessHandler/withFailureHandler để không phải sửa Index.html.
window.PLHR_PLATFORM = 'cloudflare';
(function () {
  function runner(ok, fail, user) {
    return new Proxy({}, {
      get: function (_, name) {
        if (name === 'withSuccessHandler') return function (h) { return runner(h, fail, user); };
        if (name === 'withFailureHandler') return function (h) { return runner(ok, h, user); };
        if (name === 'withUserObject') return function (u) { return runner(ok, fail, u); };
        return function () {
          var args = Array.prototype.slice.call(arguments);
          fetch('/api/' + encodeURIComponent(String(name)), {
            method: 'POST', credentials: 'same-origin',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ args: args })
          }).then(function (res) {
            return res.json().catch(function () { throw new Error('Máy chủ trả về dữ liệu không hợp lệ (' + res.status + ').'); });
          }).then(function (data) {
            if (data && Object.prototype.hasOwnProperty.call(data, 'err')) { if (fail) fail(new Error(data.err), user); }
            else if (ok) ok(data ? data.ok : null, user);
          }, function (error) {
            if (fail) fail(new Error(error && error.message && !/fetch/i.test(error.message) ? error.message : 'Không kết nối được máy chủ. Kiểm tra mạng rồi thử lại.'), user);
          });
        };
      }
    });
  }
  window.google = window.google || {};
  window.google.script = { run: runner(null, null, null), host: { close: function () {}, setHeight: function () {} }, history: { push: function () {}, replace: function () {}, setChangeHandler: function () {} } };
})();
