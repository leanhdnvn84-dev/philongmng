// Cash technicians collect from customers and hand back to the office.
// Held = cash reported on finished jobs - cash handed over. Only office/owner records a handover.
import { actorOf, staffAuth } from './auth.js';
import { tellOffice } from './notify.js';
import { audit, event, exec, fail, htmlEsc, json, money, now, queryAll, queryOne, readJson, rule, text, vnd } from './lib.js';

export async function cashHeld(env, techId) {
  const r = await queryOne(
    env,
    `select
       (select coalesce(sum(cash_collected), 0) from jobs where tech_id = ? and status in ('done','closed')) collected,
       (select coalesce(sum(amount), 0) from cash_handovers where tech_id = ?) handed,
       (select max(received_at) from cash_handovers where tech_id = ?) last_handover`,
    techId,
    techId,
    techId
  );
  return { collected: r.collected, handed: r.handed, held: r.collected - r.handed, last_handover: r.last_handover };
}

export async function cashRoute(request, env, parts) {
  const me = await staffAuth(request, env, ['owner', 'office']);
  const actor = actorOf(me),
    m = request.method,
    [, , id] = parts;
  if (m === 'GET' && !id) {
    const techs = await queryAll(env, `select id, name, phone, is_active from staff where role = 'tech' order by is_active desc, name`);
    const out = [];
    for (const t of techs) {
      const c = await cashHeld(env, t.id);
      if (t.is_active || c.held) out.push({ ...t, ...c });
    }
    return json(out);
  }
  const tech = id && (await queryOne(env, `select id, name, phone from staff where id = ? and role = 'tech'`, Number(id)));
  if (!tech) return fail(404, 'not_found');
  if (m === 'GET') {
    const [jobs, handovers] = await Promise.all([
      queryAll(
        env,
        `select id, code, customer_name, done_at, quote_total, cash_collected, status from jobs
         where tech_id = ? and cash_collected is not null and status in ('done','closed') order by done_at desc limit 100`,
        tech.id
      ),
      queryAll(env, `select * from cash_handovers where tech_id = ? order by id desc limit 100`, tech.id)
    ]);
    return json({ tech, ...(await cashHeld(env, tech.id)), jobs, handovers });
  }
  if (m === 'POST') {
    const b = await readJson(request);
    const amount = money(b.amount);
    if (amount <= 0) rule('bad_amount', 400);
    const c = await cashHeld(env, tech.id);
    if (amount > c.held) rule('more_than_held', 409, { held: c.held });
    const note = text(b.note, 300);
    await exec(
      env,
      `insert into cash_handovers (tech_id, amount, received_by, received_at, note) values (?, ?, ?, ?, ?)`,
      tech.id,
      amount,
      actor,
      now(),
      note
    );
    await audit(env, actor, 'cash handover', tech.name, `${amount}${note ? ' ' + note : ''}`);
    await tellOffice(env, `💵 ${htmlEsc(me.name)} nhận ${vnd(amount)} tiền mặt từ ${htmlEsc(tech.name)}. Thợ còn giữ ${vnd(c.held - amount)}.`);
    return json({ ok: true, ...(await cashHeld(env, tech.id)) });
  }
  return fail(404, 'not_found');
}

// Office fixes the cash a technician reported on a finished job (typo, partial payment), with a reason.
export async function fixJobCash(env, job, b, actor) {
  if (job.status !== 'done') rule('not_done');
  const v = b.cash_collected === null || b.cash_collected === '' ? null : money(b.cash_collected, 'cash');
  const why = text(b.note, 300, true, 'note');
  await exec(env, `update jobs set cash_collected = ?, updated_at = ?, row_ver = row_ver + 1 where id = ?`, v, now(), job.id);
  await event(env, job.id, actor, 'Sửa tiền mặt thợ thu', { note: `${vnd(job.cash_collected || 0)} → ${vnd(v || 0)} · ${why}` });
  await audit(env, actor, 'fix job cash', job.code, `${job.cash_collected} -> ${v}: ${why}`);
}
