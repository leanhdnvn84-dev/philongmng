// Staff sign-in (phone + password), sessions in a cookie, first-owner setup.
import {
  JSON_HEADERS,
  audit,
  clientIp,
  cookieValue,
  exec,
  fail,
  json,
  limited,
  now,
  passHash,
  phoneOf,
  queryOne,
  randHex,
  readJson,
  rule,
  sha256Hex,
  text
} from './lib.js';

export const COOKIE = 'pl_staff';
const DAYS = 30,
  MAX_TRIES = 5,
  LOCK_MIN = 15;
const cookie = (token, maxAge) => `${COOKIE}=${token}; Path=/api; HttpOnly; Secure; SameSite=Strict; Max-Age=${maxAge}`;

export function checkPassword(p) {
  if (typeof p !== 'string' || p.length < 8 || p.length > 200) rule('weak_password', 400);
  return p;
}
export async function hashNew(pass) {
  const salt = randHex(16);
  return { salt, hash: await passHash(pass, salt) };
}

// Returns the signed-in staff row, or throws 401/403. roles: list of allowed roles.
export async function staffAuth(request, env, roles) {
  const token = cookieValue(request, COOKIE);
  if (!token || !/^[0-9a-f]{64}$/.test(token)) rule('not_signed_in', 401);
  const s = await queryOne(
    env,
    `select s.* from sessions x join staff s on s.id = x.staff_id
     where x.token_hash = ? and x.expires_at > ? and s.is_active = 1`,
    await sha256Hex(token),
    now()
  );
  if (!s) rule('not_signed_in', 401);
  if (roles && !roles.includes(s.role)) rule('forbidden', 403);
  return s;
}
export const actorOf = (s) => `${s.role}:${s.id}:${s.name}`;

async function startSession(request, env, s) {
  const token = randHex(32);
  await env.DB.batch([
    env.DB.prepare(`update staff set failed_attempts = 0, locked_until = null where id = ?`).bind(s.id),
    env.DB.prepare(`delete from sessions where staff_id = ? and expires_at <= ?`).bind(s.id, now()),
    env.DB.prepare(`insert into sessions (token_hash, staff_id, expires_at) values (?, ?, ?)`).bind(
      await sha256Hex(token),
      s.id,
      new Date(Date.now() + DAYS * 86400000).toISOString()
    )
  ]);
  await audit(env, actorOf(s), 'sign in', null, 'from ' + clientIp(request));
  return json({ id: s.id, name: s.name, role: s.role }, 200, { 'set-cookie': cookie(token, DAYS * 86400) });
}

export async function authRoute(request, env, parts) {
  const m = request.method,
    what = parts[1];
  if (m === 'POST' && what === 'login') {
    if (await limited(env.RL_LOGIN, 'login:' + clientIp(request))) return fail(429, 'slow_down');
    const b = await readJson(request);
    let phone;
    try {
      phone = phoneOf(b.phone);
    } catch {
      return fail(401, 'bad_login');
    }
    const pass = String(b.password || '');
    const s = await queryOne(env, `select * from staff where phone = ? and is_active = 1`, phone);
    if (!s) {
      await passHash(pass || 'x', '00'.repeat(16)); // same work either way
      return fail(401, 'bad_login');
    }
    if (s.locked_until && s.locked_until > now()) return fail(429, 'locked', { until: s.locked_until });
    if ((await passHash(pass, s.pass_salt)) !== s.pass_hash) {
      const tries = s.failed_attempts + 1;
      if (tries >= MAX_TRIES)
        await exec(
          env,
          `update staff set failed_attempts = 0, locked_until = ? where id = ?`,
          new Date(Date.now() + LOCK_MIN * 60000).toISOString(),
          s.id
        );
      else await exec(env, `update staff set failed_attempts = ? where id = ?`, tries, s.id);
      await audit(env, actorOf(s), 'sign-in failed', null, 'from ' + clientIp(request));
      return fail(401, 'bad_login', { tries_left: Math.max(0, MAX_TRIES - tries) });
    }
    return startSession(request, env, s);
  }
  if (m === 'POST' && what === 'logout') {
    const token = cookieValue(request, COOKIE);
    if (token) await exec(env, `delete from sessions where token_hash = ?`, await sha256Hex(token));
    return new Response('{"ok":true}', { headers: { ...JSON_HEADERS, 'set-cookie': cookie('', 0) } });
  }
  if (m === 'GET' && what === 'me') {
    const s = await staffAuth(request, env);
    return json({ id: s.id, name: s.name, role: s.role });
  }
  if (m === 'POST' && what === 'password') {
    const s = await staffAuth(request, env);
    const b = await readJson(request);
    if ((await passHash(String(b.old_password || ''), s.pass_salt)) !== s.pass_hash) return fail(401, 'bad_login');
    const h = await hashNew(checkPassword(b.new_password));
    await env.DB.batch([
      env.DB.prepare(`update staff set pass_salt = ?, pass_hash = ? where id = ?`).bind(h.salt, h.hash, s.id),
      env.DB.prepare(`delete from sessions where staff_id = ?`).bind(s.id)
    ]);
    await audit(env, actorOf(s), 'change own password');
    return startSession(request, env, s);
  }
  // First owner: works only while there is no staff at all, with the SETUP_KEY secret.
  if (m === 'POST' && what === 'setup') {
    if (await limited(env.RL_LOGIN, 'login:' + clientIp(request))) return fail(429, 'slow_down');
    const b = await readJson(request);
    if (!env.SETUP_KEY || String(b.key || '') !== env.SETUP_KEY) return fail(403, 'forbidden');
    const any = await queryOne(env, `select id from staff limit 1`);
    if (any) return fail(409, 'already_set_up');
    const h = await hashNew(checkPassword(b.password));
    await exec(
      env,
      `insert into staff (name, phone, role, pass_salt, pass_hash, created_at) values (?, ?, 'owner', ?, ?, ?)`,
      text(b.name, 80, true, 'name'),
      phoneOf(b.phone),
      h.salt,
      h.hash,
      now()
    );
    const s = await queryOne(env, `select * from staff where phone = ?`, phoneOf(b.phone));
    await audit(env, actorOf(s), 'set up first owner');
    return startSession(request, env, s);
  }
  return fail(404, 'not_found');
}
