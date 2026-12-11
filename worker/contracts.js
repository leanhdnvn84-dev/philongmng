// Periodic maintenance contracts: each one creates a priced job when its visit is due (daily cron or office button).
import { actorOf, staffAuth } from './auth.js';
import { createJob } from './jobs.js';
import { tellOffice } from './notify.js';
import {
  VN_MS,
  audit,
  coord,
  exec,
  fail,
  getSetting,
  htmlEsc,
  json,
  money,
  now,
  phoneOf,
  queryAll,
  queryOne,
  readJson,
  rule,
  text
} from './lib.js';

export const vnToday = (ms = Date.now()) => new Date(ms + VN_MS).toISOString().slice(0, 10);
const isDate = (s) => /^\d{4}-\d{2}-\d{2}$/.test(s || '') && !isNaN(Date.parse(s + 'T00:00:00Z'));
export function addMonths(day, n) {
  const [y, m, d] = day.split('-').map(Number);
  const first = new Date(Date.UTC(y, m - 1 + n, 1));
  const last = new Date(Date.UTC(first.getUTCFullYear(), first.getUTCMonth() + 1, 0)).getUTCDate();
  first.setUTCDate(Math.min(d, last)); // 31 Jan + 1 month = 28/29 Feb
  return first.toISOString().slice(0, 10);
}
function addDays(day, n) {
  return new Date(Date.parse(day + 'T00:00:00Z') + n * 86400000).toISOString().slice(0, 10);
}

function contractFields(b, partial) {
  const f = {};
  const want = (k) => !partial || b[k] !== undefined;
  if (want('customer_name')) f.customer_name = text(b.customer_name, 80, true, 'name');
  if (want('company')) f.company = text(b.company, 120);
  if (want('phone')) f.phone = phoneOf(b.phone);
  if (want('address')) f.address = text(b.address, 300, true, 'address');
  if (want('scope')) f.scope = text(b.scope, 2000, true, 'scope');
  if (want('note')) f.note = text(b.note, 1000);
  if (want('service_id')) f.service_id = b.service_id ? Number(b.service_id) : null;
  if (want('lat') || want('lng')) [f.lat, f.lng] = coord(b.lat, b.lng);
  if (want('interval_months')) {
    const n = Number(b.interval_months);
    if (!Number.isInteger(n) || n < 1 || n > 24) rule('bad_interval', 400);
    f.interval_months = n;
  }
  if (want('visit_price')) f.visit_price = money(b.visit_price ?? 0, 'price');
  if (want('next_due')) f.next_due = isDate(b.next_due) ? b.next_due : rule('bad_date', 400);
  if (want('end_date')) f.end_date = b.end_date ? (isDate(b.end_date) ? b.end_date : rule('bad_date', 400)) : null;
  return f;
}

// Create the jobs that are due (within the lead days). A contract with a visit still open is skipped and retried later.
export async function runDue(env, actor, today = vnToday()) {
  const lead = Math.max(0, Math.min(30, Number(await getSetting(env, 'contract_lead_days', '3')) || 0));
  const due = await queryAll(
    env,
    `select * from contracts where status = 'active' and next_due <= ? order by next_due, id`,
    addDays(today, lead)
  );
  const created = [],
    skipped = [];
  for (const c of due) {
    if (c.end_date && c.next_due > c.end_date) {
      await exec(env, `update contracts set status = 'ended', updated_at = ? where id = ?`, now(), c.id);
      continue;
    }
    const open = await queryOne(
      env,
      `select code from jobs where contract_id = ? and status in ('new','assigned','in_progress')`,
      c.id
    );
    if (open) {
      skipped.push({ contract: c.code, open_job: open.code });
      continue;
    }
    const { job } = await createJob(
      env,
      {
        customer_name: c.company ? `${c.customer_name} (${c.company})` : c.customer_name,
        phone: c.phone,
        address: c.address,
        lat: c.lat,
        lng: c.lng,
        service_id: c.service_id,
        description: c.scope,
        preferred_time: 'Hạn bảo trì ' + c.next_due.split('-').reverse().join('/')
      },
      { source: 'office', actor, contract: c }
    );
    const next = addMonths(c.next_due, c.interval_months);
    const ended = c.end_date && next > c.end_date;
    // only advance if nobody else did it at the same time (cron and button together)
    await exec(
      env,
      `update contracts set next_due = ?, status = ?, updated_at = ?, row_ver = row_ver + 1 where id = ? and next_due = ?`,
      next,
      ended ? 'ended' : 'active',
      now(),
      c.id,
      c.next_due
    );
    created.push({ contract: c.code, job: job.code, due: c.next_due });
  }
  if (skipped.length)
    await tellOffice(
      env,
      `🗓 Đến hạn bảo trì nhưng lần trước chưa xong:\n${skipped.map((s) => `${htmlEsc(s.contract)} (việc ${htmlEsc(s.open_job)} còn mở)`).join('\n')}`
    );
  return { created, skipped };
}

export async function contractRoute(request, env, parts) {
  const me = await staffAuth(request, env, ['owner', 'office']);
  const actor = actorOf(me),
    m = request.method,
    [, , id, what] = parts;
  const ownerOnly = () => me.role === 'owner' || rule('owner_only', 403); // contracts carry prices

  if (m === 'GET' && !id)
    return json(
      await queryAll(
        env,
        `select c.*, v.name service,
           (select code from jobs j where j.contract_id = c.id and j.status in ('new','assigned','in_progress') limit 1) open_job,
           (select max(done_at) from jobs j where j.contract_id = c.id) last_done,
           (select count(*) from jobs j where j.contract_id = c.id and j.status in ('done','closed')) visits_done
         from contracts c left join services v on v.id = c.service_id
         order by c.status = 'active' desc, c.next_due`
      )
    );
  if (m === 'POST' && id === 'run') {
    const r = await runDue(env, actor);
    await audit(env, actor, 'run due contracts', null, `${r.created.length} created, ${r.skipped.length} skipped`);
    return json(r);
  }
  if (m === 'POST' && !id) {
    ownerOnly();
    const b = await readJson(request);
    const f = contractFields({ interval_months: 3, ...b }, false);
    if (f.service_id && !(await queryOne(env, `select id from services where id = ?`, f.service_id))) rule('bad_service', 400);
    const t = now();
    const row = await queryOne(
      env,
      `insert into contracts (customer_name, company, phone, address, lat, lng, service_id, scope, interval_months, visit_price,
         start_date, next_due, end_date, note, created_at, updated_at)
       values (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?) returning id`,
      f.customer_name,
      f.company,
      f.phone,
      f.address,
      f.lat ?? null,
      f.lng ?? null,
      f.service_id,
      f.scope,
      f.interval_months,
      f.visit_price,
      f.next_due,
      f.next_due,
      f.end_date,
      f.note,
      t,
      t
    );
    const code = 'HD-' + String(row.id).padStart(4, '0');
    await exec(env, `update contracts set code = ? where id = ?`, code, row.id);
    await audit(env, actor, 'add contract', code, `${f.visit_price}/visit every ${f.interval_months} months from ${f.next_due}`);
    return json({ id: row.id, code }, 201);
  }
  const c = id && (await queryOne(env, `select * from contracts where id = ?`, Number(id)));
  if (!c) return fail(404, 'not_found');
  if (m === 'PATCH' && !what) {
    ownerOnly();
    const b = await readJson(request);
    if (b.ver !== undefined && Number(b.ver) !== c.row_ver) rule('stale');
    const f = contractFields(b, true);
    if (b.status !== undefined) f.status = ['active', 'paused', 'ended'].includes(b.status) ? b.status : rule('bad_status', 400);
    const keys = Object.keys(f);
    if (!keys.length) rule('nothing_to_change', 400);
    await exec(
      env,
      `update contracts set ${keys.map((k) => k + ' = ?').join(', ')}, updated_at = ?, row_ver = row_ver + 1 where id = ?`,
      ...keys.map((k) => f[k]),
      now(),
      c.id
    );
    await audit(env, actor, 'edit contract', c.code, JSON.stringify(f));
    return json({ ok: true });
  }
  return fail(404, 'not_found');
}
