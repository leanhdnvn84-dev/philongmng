// Date chạy theo giờ Việt Nam (UTC+7, không có giờ mùa hè), giống múi giờ của dự án Apps Script.
// Workers luôn chạy UTC; Code.gs dùng getHours()/new Date(y, m, d) như giờ địa phương nên cần lớp này.
const OFFSET = 7 * 3600000;
const RealDate = Date;

function localToUtc(y, m, d, h, mi, s, ms) {
  return RealDate.UTC(y, m, d == null ? 1 : d, h || 0, mi || 0, s || 0, ms || 0) - OFFSET;
}

export class VNDate extends RealDate {
  constructor(...args) {
    if (args.length === 0) super();
    else if (args.length === 1) {
      const v = args[0];
      if (typeof v === 'string' && /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}(:\d{2}(\.\d+)?)?$/.test(v)) super(localToUtc(...isoParts(v)));
      else super(v instanceof RealDate ? v.getTime() : v);
    } else super(localToUtc(...args));
  }
  static now() { return RealDate.now(); }
  static parse(s) { return new VNDate(s).getTime(); }
  static UTC(...a) { return RealDate.UTC(...a); }
  _l() { return new RealDate(this.getTime() + OFFSET); }
  getFullYear() { return this._l().getUTCFullYear(); }
  getMonth() { return this._l().getUTCMonth(); }
  getDate() { return this._l().getUTCDate(); }
  getDay() { return this._l().getUTCDay(); }
  getHours() { return this._l().getUTCHours(); }
  getMinutes() { return this._l().getUTCMinutes(); }
  getSeconds() { return this._l().getUTCSeconds(); }
  getMilliseconds() { return this._l().getUTCMilliseconds(); }
  getTimezoneOffset() { return -420; }
  _set(fn) { const l = this._l(); fn(l); this.setTime(l.getTime() - OFFSET); return this.getTime(); }
  setFullYear(y, m, d) { return this._set(l => l.setUTCFullYear(y, m == null ? l.getUTCMonth() : m, d == null ? l.getUTCDate() : d)); }
  setMonth(m, d) { return this._set(l => l.setUTCMonth(m, d == null ? l.getUTCDate() : d)); }
  setDate(d) { return this._set(l => l.setUTCDate(d)); }
  setHours(h, mi, s, ms) { return this._set(l => l.setUTCHours(h, mi == null ? l.getUTCMinutes() : mi, s == null ? l.getUTCSeconds() : s, ms == null ? l.getUTCMilliseconds() : ms)); }
  setMinutes(mi, s, ms) { return this._set(l => l.setUTCMinutes(mi, s == null ? l.getUTCSeconds() : s, ms == null ? l.getUTCMilliseconds() : ms)); }
  setSeconds(s, ms) { return this._set(l => l.setUTCSeconds(s, ms == null ? l.getUTCMilliseconds() : ms)); }
  toLocaleDateString() { return fmtDate(this, 'dd/MM/yyyy'); }
}

function isoParts(v) {
  const m = v.match(/^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2})(?::(\d{2}))?/);
  return [+m[1], +m[2] - 1, +m[3], +m[4], +m[5], +(m[6] || 0), 0];
}

const pad = n => String(n).padStart(2, '0');
/** Định dạng như Utilities.formatDate với các mẫu Code.gs dùng (yyyy, MM, dd, HH, mm, ss). */
export function fmtDate(d, f) {
  const l = new RealDate(d.getTime() + OFFSET);
  return String(f || 'dd/MM/yyyy HH:mm:ss')
    .replace('yyyy', l.getUTCFullYear()).replace('MM', pad(l.getUTCMonth() + 1)).replace('dd', pad(l.getUTCDate()))
    .replace('HH', pad(l.getUTCHours())).replace('mm', pad(l.getUTCMinutes())).replace('ss', pad(l.getUTCSeconds()));
}

/** Chuỗi hiển thị dd/MM/yyyy[ HH:mm[:ss]] → VNDate (giữ định dạng gốc để ghi lại không đổi). */
export function parseDisplayDate(s) {
  const m = /^(\d{2})\/(\d{2})\/(\d{4})(?: (\d{2}):(\d{2})(?::(\d{2}))?)?$/.exec(s);
  if (!m) return null;
  const d = new VNDate(+m[3], +m[2] - 1, +m[1], +(m[4] || 0), +(m[5] || 0), +(m[6] || 0));
  d.__fmt = m[6] ? 'dd/MM/yyyy HH:mm:ss' : m[4] ? 'dd/MM/yyyy HH:mm' : 'dd/MM/yyyy';
  return d;
}
