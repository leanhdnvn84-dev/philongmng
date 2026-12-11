// Technician app: offers, own jobs, arrive / start / finish with photos, materials and signature.
import { actorOf, staffAuth } from './auth.js';
import { tellOffice, jobLine } from './notify.js';
import { cashHeld } from './cash.js';
import { expireOffers, jobById, jobDetail, photoResponse, putPhoto, sendQuote } from './jobs.js';
import { coord, event, exec, fail, json, money, now, queryAll, queryOne, readJson, rule, text, htmlEsc } from './lib.js';

const DAY = 86400000;

function techView(d) {
  const { offers, ...rest } = d;
  return rest;
}

export async function techRoute(request, env, parts) {
  const me = await staffAuth(request, env, ['tech']);
  const actor = actorOf(me),
    m = request.method,
    [, area, id, what, sub] = parts;

  if (area === 'home' && m === 'GET') {
    await expireOffers(env);
    const offers = await queryAll(
      env,
      `select o.id, o.expires_at, j.code, j.address, j.description, j.preferred_time, v.name service
       from offers o join jobs j on j.id = o.job_id left join services v on v.id = j.service_id
       where o.tech_id = ? and o.status = 'pending' and j.status = 'new' order by o.id`,
      me.id
    );
    const jobs = await queryAll(
      env,
      `select j.id, j.code, j.status, j.quote_state, j.customer_name, j.phone, j.address, j.preferred_time, v.name service
       from jobs j left join services v on v.id = j.service_id
       where j.tech_id = ? and j.status in ('assigned','in_progress') order by j.id`,
      me.id
    );
    const done = await queryAll(
      env,
      `select id, code, status, address, done_at from jobs where tech_id = ? and status in ('done','closed')
       and done_at >= ? order by done_at desc`,
      me.id,
      new Date(Date.now() - 7 * DAY).toISOString()
    );
    const cash = await cashHeld(env, me.id);
    return json({ me: { id: me.id, name: me.name }, offers, jobs, done, cash, server_time: now() });
  }
  if (area === 'ping' && m === 'POST') {
    const b = await readJson(request);
    const [lat, lng] = coord(b.lat, b.lng);
    if (lat === null) rule('bad_location', 400);
    await exec(env, `update staff set last_lat = ?, last_lng = ?, last_seen_at = ? where id = ?`, lat, lng, now(), me.id);
    return json({ ok: true });
  }
  if (area === 'offers' && id && m === 'POST') {
    await expireOffers(env);
    const b = await readJson(request);
    const o = await queryOne(env, `select * from offers where id = ? and tech_id = ?`, Number(id), me.id);
    if (!o) return fail(404, 'not_found');
    if (o.status !== 'pending') rule('offer_' + o.status);
    const t = now();
    if (b.accept) {
      const r = await exec(
        env,
        `update jobs set status = 'assigned', tech_id = ?, updated_at = ?, row_ver = row_ver + 1 where id = ? and status = 'new'`,
        me.id,
        t,
        o.job_id
      );
      if (!r.meta.changes) {
        await exec(env, `update offers set status = 'withdrawn', answered_at = ? where id = ?`, t, o.id);
        rule('job_taken');
      }
      await env.DB.batch([
        env.DB.prepare(`update offers set status = 'accepted', answered_at = ? where id = ?`).bind(t, o.id),
        env.DB.prepare(`update offers set status = 'withdrawn', answered_at = ? where job_id = ? and status = 'pending'`).bind(
          t,
          o.job_id
        )
      ]);
      await event(env, o.job_id, actor, 'Thợ nhận việc', { pub: 1, note: me.name });
      return json({ ok: true, job_id: o.job_id });
    }
    await exec(env, `update offers set status = 'declined', answered_at = ? where id = ?`, t, o.id);
    const reason = text(b.reason, 300);
    await event(env, o.job_id, actor, 'Thợ từ chối', { note: reason });
    const job = await jobById(env, o.job_id);
    await tellOffice(env, `↩️ ${htmlEsc(me.name)} từ chối việc${reason ? ': ' + htmlEsc(reason) : ''}\n${jobLine(job)}`);
    return json({ ok: true });
  }
  if (area === 'jobs' && id) {
    const job = await jobById(env, Number(id));
    if (!job || job.tech_id !== me.id) return fail(404, 'not_found');
    if (m === 'GET' && !what) return json(techView(await jobDetail(env, job)));
    if (m === 'GET' && what === 'photos' && sub) return photoResponse(env, job.id, sub);
    const active = ['assigned', 'in_progress'].includes(job.status);
    if (m === 'POST' && what === 'photos') {
      if (!active) rule('job_not_active');
      const kind = new URL(request.url).searchParams.get('kind');
      if (!['before', 'after', 'signature'].includes(kind)) rule('bad_kind', 400);
      if (kind !== 'before' && job.status !== 'in_progress') rule('not_started');
      return json(await putPhoto(env, job, kind, request, me.id), 201);
    }
    const b = m === 'POST' || m === 'PUT' ? await readJson(request) : {};
    const [lat, lng] = coord(b.lat, b.lng);
    if (m === 'POST' && what === 'arrive') {
      if (!active) rule('job_not_active');
      await exec(env, `update jobs set arrived_at = coalesce(arrived_at, ?), updated_at = ? where id = ?`, now(), now(), job.id);
      await event(env, job.id, actor, 'Thợ đã đến', { pub: 1, lat, lng });
    } else if (m === 'PUT' && what === 'quote') {
      if (!active) rule('job_not_active');
      await sendQuote(env, job, b, actor);
    } else if (m === 'POST' && what === 'start') {
      if (job.status !== 'assigned') rule('not_assigned');
      if (job.quote_state !== 'approved') rule('quote_not_approved');
      const n = await queryOne(env, `select count(*) n from photos where job_id = ? and kind = 'before'`, job.id);
      if (!n.n) rule('need_before_photo');
      const t = now();
      await exec(
        env,
        `update jobs set status = 'in_progress', started_at = ?, arrived_at = coalesce(arrived_at, ?), updated_at = ?,
           row_ver = row_ver + 1 where id = ? and status = 'assigned'`,
        t,
        t,
        t,
        job.id
      );
      await event(env, job.id, actor, 'Bắt đầu sửa', { pub: 1, lat, lng });
    } else if (m === 'POST' && what === 'materials' && !sub) {
      if (!active) rule('job_not_active');
      const qty = Number(b.qty);
      if (!Number.isFinite(qty) || qty <= 0 || qty > 10000) rule('bad_qty', 400);
      await exec(
        env,
        `insert into materials_used (job_id, name, qty, unit, note, staff_id, created_at) values (?, ?, ?, ?, ?, ?, ?)`,
        job.id,
        text(b.name, 200, true, 'name'),
        Math.round(qty * 100) / 100,
        text(b.unit, 20),
        text(b.note, 300),
        me.id,
        now()
      );
    } else if (m === 'POST' && what === 'materials' && sub === 'delete') {
      if (!active) rule('job_not_active');
      await exec(env, `delete from materials_used where id = ? and job_id = ?`, Number(b.id), job.id);
    } else if (m === 'POST' && what === 'done') {
      if (job.status !== 'in_progress') rule('not_started');
      if (job.quote_state !== 'approved') rule('quote_not_approved');
      const c = await queryOne(
        env,
        `select sum(kind = 'after') after, sum(kind = 'signature') sig from photos where job_id = ?`,
        job.id
      );
      if (!c.after) rule('need_after_photo');
      if (!c.sig) rule('need_signature');
      const signed = text(b.signed_name, 80, true, 'signed_name');
      const cash = b.cash_collected === undefined || b.cash_collected === null || b.cash_collected === '' ? null : money(b.cash_collected, 'cash');
      const svc = job.service_id ? await queryOne(env, `select warranty_days from services where id = ?`, job.service_id) : null;
      const days = svc ? svc.warranty_days : 30;
      const t = now();
      const r = await exec(
        env,
        `update jobs set status = 'done', done_at = ?, signed_name = ?, work_note = ?, cash_collected = ?, warranty_until = ?,
           updated_at = ?, row_ver = row_ver + 1 where id = ? and status = 'in_progress'`,
        t,
        signed,
        text(b.work_note, 2000),
        cash,
        days ? new Date(Date.now() + days * DAY).toISOString() : null,
        t,
        job.id
      );
      if (!r.meta.changes) rule('not_started');
      await event(env, job.id, actor, 'Hoàn thành, khách ký nhận', { pub: 1, note: signed, lat, lng });
      await tellOffice(
        env,
        `✔️ Xong việc (${htmlEsc(me.name)})${cash !== null ? ' · thợ đã thu ' + cash.toLocaleString('vi-VN') + ' đ' : ''}\n${jobLine(job)}`
      );
    } else return fail(404, 'not_found');
    return json(techView(await jobDetail(env, await jobById(env, job.id))));
  }
  return fail(404, 'not_found');
}
