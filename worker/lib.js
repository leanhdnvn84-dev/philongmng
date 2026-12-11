// Shared helpers: responses, D1, hashing, rules. Imports nothing.
export const JSON_HEADERS = { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store' };
export const now = () => new Date().toISOString();
export const json = (body, status = 200, headers = {}) =>
  new Response(JSON.stringify(body), { status, headers: { ...JSON_HEADERS, ...headers } });
export const fail = (status, error, extra = {}) => json({ error, ...extra }, status);

export const queryOne = (env, sql, ...a) =>
  env.DB.prepare(sql)
    .bind(...a)
    .first();
export const queryAll = async (env, sql, ...a) =>
  (
    await env.DB.prepare(sql)
      .bind(...a)
      .all()
  ).results;
export const exec = (env, sql, ...a) =>
  env.DB.prepare(sql)
    .bind(...a)
    .run();

// A broken business rule: the router turns it into a JSON error with the status below.
export class RuleError extends Error {
  constructor(key, status = 409, extra = {}) {
    super(key);
    this.key = key;
    this.status = status;
    this.extra = extra;
  }
}
export const rule = (key, status = 409, extra = {}) => {
  throw new RuleError(key, status, extra);
};

export async function readJson(request, max = 64 * 1024) {
  const t = await request.text();
  if (t.length > max) rule('too_large', 413);
  if (!t) return {};
  try {
    const v = JSON.parse(t);
    return v && typeof v === 'object' && !Array.isArray(v) ? v : rule('bad_json', 400);
  } catch {
    rule('bad_json', 400);
  }
}

// Text field: trimmed, length-checked. Empty -> null (or error when required).
export function text(v, max, required = false, name = 'field') {
  const s = v === undefined || v === null ? '' : String(v).trim();
  if (!s) return required ? rule('missing_' + name, 400) : null;
  if (s.length > max) rule('too_long_' + name, 400);
  return s;
}
export function phoneOf(v) {
  const s = String(v || '').replace(/[\s.\-()]/g, '');
  if (!/^\+?\d{8,15}$/.test(s)) rule('bad_phone', 400);
  return s;
}
export function money(v, name = 'amount') {
  const n = Number(v);
  if (!Number.isInteger(n) || n < 0 || n > 10_000_000_000) rule('bad_' + name, 400);
  return n;
}
export function coord(lat, lng) {
  const a = Number(lat),
    b = Number(lng);
  if (lat === undefined || lat === null || lng === undefined || lng === null) return [null, null];
  if (!Number.isFinite(a) || !Number.isFinite(b) || Math.abs(a) > 90 || Math.abs(b) > 180) return [null, null];
  return [Math.round(a * 1e6) / 1e6, Math.round(b * 1e6) / 1e6];
}

const hex = (buf) => [...new Uint8Array(buf)].map((b) => b.toString(16).padStart(2, '0')).join('');
export const randHex = (bytes) => hex(crypto.getRandomValues(new Uint8Array(bytes)));
export const sha256Hex = async (s) => hex(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(s)));
export async function passHash(pass, saltHex) {
  const key = await crypto.subtle.importKey('raw', new TextEncoder().encode(pass), 'PBKDF2', false, ['deriveBits']);
  const salt = new Uint8Array(saltHex.match(/../g).map((h) => parseInt(h, 16)));
  return hex(await crypto.subtle.deriveBits({ name: 'PBKDF2', hash: 'SHA-256', salt, iterations: 100000 }, key, 256));
}
export function newPassword() {
  const abc = 'abcdefghjkmnpqrstuvwxyzABCDEFGHJKLMNPQRSTUVWXYZ23456789'; // no look-alikes
  return [...crypto.getRandomValues(new Uint8Array(12))].map((b) => abc[b % abc.length]).join('');
}

export const clientIp = (request) => request.headers.get('CF-Connecting-IP') || 'unknown';
export function cookieValue(request, name) {
  const c = request.headers.get('cookie') || '';
  for (const part of c.split(';')) {
    const [k, ...v] = part.trim().split('=');
    if (k === name) return v.join('=');
  }
  return null;
}
// Cloudflare rate-limit binding; missing binding (tests, local dev) = no limit.
export async function limited(binding, key) {
  if (!binding) return false;
  const { success } = await binding.limit({ key });
  return !success;
}

export async function getSetting(env, k, dflt = null) {
  const r = await queryOne(env, `select v from settings where k = ?`, k);
  return r ? r.v : dflt;
}
export async function audit(env, actor, action, target = null, note = null) {
  await exec(
    env,
    `insert into audit (at, actor, action, target, note) values (?, ?, ?, ?, ?)`,
    now(),
    actor,
    action,
    target,
    note
  );
}
export async function event(env, jobId, actor, action, { note = null, pub = 0, lat = null, lng = null } = {}) {
  await exec(
    env,
    `insert into events (job_id, at, actor, action, note, public, lat, lng) values (?, ?, ?, ?, ?, ?, ?, ?)`,
    jobId,
    now(),
    actor,
    action,
    note,
    pub ? 1 : 0,
    lat,
    lng
  );
}

export const VN_MS = 7 * 3600000; // UTC+7 all year (Vietnam, Cambodia)
export const vnd = (n) => Number(n || 0).toLocaleString('vi-VN') + ' đ';
export const htmlEsc = (s) =>
  String(s ?? '').replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
