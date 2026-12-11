// Office and owner: jobs, quotes, offers to technicians, payment, staff, services, audit.
import { actorOf, checkPassword, hashNew, staffAuth } from './auth.js';
import {
  OPEN,
  cancelJob,
  createJob,
  decideQuote,
  expireOffers,
  jobById,
  jobDetail,
  jobFields,
  newLink,
  offerMinutes,
  photoResponse,
  sendQuote
} from './jobs.js';
import { tellOffice } from './notify.js';
import { bankOfficeRoute, transferReceived } from './bank.js';
import { cashRoute, fixJobCash } from './cash.js';
import { contractRoute } from './contracts.js';
import { BANKS, validAccount, validBin } from './vietqr.js';
import {
  audit,
  htmlEsc,
  event,
  exec,
  fail,
  json,
  money,
  newPassword,
  now,
  phoneOf,
  queryAll,
  queryOne,
  readJson,
  rule,
  text,
  vnd
} from './lib.js';

const STATUSES = ['new', 'assigned', 'in_progress', 'done', 'closed', 'cancelled'];

export async function officeRoute(request, env, parts) {
  if (parts[1] === 'bank') return bankOfficeRoute(request, env, parts);
  if (parts[1] === 'cash') return cashRoute(request, env, parts);
  if (parts[1] === 'contracts') return contractRoute(request, env, parts);
  const me = await staffAuth(request, env, ['owner', 'office']);
  const actor = actorOf(me),
    m = request.method,
    [, area, id, what, sub] = parts;
  const ownerOnly = () => me.role === 'owner' || rule('owner_only', 403);

  if (area === 'jobs' && !id && m === 'GET') {
    await expireOffers(env);
    const url = new URL(request.url);
    const st = url.searchParams.get('status');
    const q = (url.searchParams.get('q') || '').trim();
    const where = [],
      args = [];
    if (st === 'open') where.push(`j.status in ('new','assigned','in_progress')`);
    else if (STATUSES.includes(st)) where.push('j.status = ?') && args.push(st);
    if (q) {
      where.push('(j.code like ? or j.phone like ? or j.customer_name like ? or j.address like ?)');
      args.push(...Array(4).fill('%' + q.slice(0, 60) + '%'));
    }
    const rows = await queryAll(
      env,
      `select j.id, j.code, j.status, j.quote_state, j.quote_total, j.customer_name, j.phone, j.address, j.created_at,
         j.preferred_time, j.is_warranty, s.name tech_name, v.name service,
         (select count(*) from offers o where o.job_id = j.id and o.status = 'pending') pending_offers
       from jobs j left join staff s on s.id = j.tech_id left join services v on v.id = j.service_id
       ${where.length ? 'where ' + where.join(' and ') : ''} order by j.id desc limit 200`,
      ...args
    );
    return json(rows);
  }
  if (area === 'jobs' && !id && m === 'POST') {
    const b = await readJson(request);
    const { job, token } = await createJob(env, jobFields(b), { source: 'office', actor });
    return json({ id: job.id, code: job.code, token }, 201);
  }
  if (area === 'jobs' && id) {
    const job = await jobById(env, Number(id));
    if (!job) return fail(404, 'not_found');
    if (m === 'GET' && !what) {
      await expireOffers(env);
      return json(await jobDetail(env, await jobById(env, job.id)));
    }
    if (m === 'GET' && what === 'photos' && sub) return photoResponse(env, job.id, sub);
    const b = m === 'POST' || m === 'PUT' || m === 'PATCH' ? await readJson(request) : {};
    if (b.ver !== undefined && Number(b.ver) !== job.row_ver) rule('stale');
    if (m === 'PATCH' && !what) {
      if (!OPEN.includes(job.status)) rule('job_closed');
      const f = jobFields(b, { partial: true });
      const keys = Object.keys(f);
      if (!keys.length) rule('nothing_to_change', 400);
      if (f.service_id !== undefined && f.service_id !== null)
        (await queryOne(env, `select id from services where id = ?`, f.service_id)) || rule('bad_service', 400);
      await exec(
        env,
        `update jobs set ${keys.map((k) => k + ' = ?').join(', ')}, updated_at = ?, row_ver = row_ver + 1 where id = ?`,
        ...keys.map((k) => f[k]),
        now(),
        job.id
      );
      await event(env, job.id, actor, 'Sửa thông tin', { note: keys.join(', ') });
    } else if (m === 'PUT' && what === 'quote') {
      await sendQuote(env, job, b, actor);
    } else if (m === 'POST' && what === 'quote' && sub === 'approve') {
      // customer said yes on the phone: recorded with who and a required note
      if (!text(b.note, 500)) rule('missing_note', 400);
      await decideQuote(env, job, { ...b, decision: 'approve' }, actor, 'office');
    } else if (m === 'POST' && what === 'offer') {
      if (job.status !== 'new') rule('not_new');
      const tech = await queryOne(env, `select * from staff where id = ? and role = 'tech' and is_active = 1`, Number(b.tech_id));
      if (!tech) rule('bad_tech', 400);
      const t = now();
      await env.DB.batch([
        env.DB.prepare(`update offers set status = 'withdrawn', answered_at = ? where job_id = ? and status = 'pending'`).bind(
          t,
          job.id
        ),
        env.DB.prepare(`insert into offers (job_id, tech_id, created_at, expires_at) values (?, ?, ?, ?)`).bind(
          job.id,
          tech.id,
          t,
          new Date(Date.now() + (await offerMinutes(env)) * 60000).toISOString()
        )
      ]);
      await event(env, job.id, actor, 'Mời thợ', { note: tech.name });
    } else if (m === 'POST' && what === 'unassign') {
      const r = await exec(
        env,
        `update jobs set status = 'new', tech_id = null, updated_at = ?, row_ver = row_ver + 1 where id = ? and status = 'assigned'`,
        now(),
        job.id
      );
      if (!r.meta.changes) rule('not_assigned');
      await event(env, job.id, actor, 'Gỡ thợ', { pub: 1, note: text(b.reason, 300) });
    } else if (m === 'POST' && what === 'close') {
      if (job.status !== 'done') rule('not_done');
      const amount = money(b.amount);
      const method = ['cash', 'transfer'].includes(b.method) ? b.method : rule('bad_method', 400);
      const note = text(b.note, 500);
      if (amount !== job.quote_total && !note) rule('note_required_for_difference', 400);
      // with the bank feed on, a transfer is proven by the feed: closing without it needs a written reason
      if (method === 'transfer' && env.SEPAY_API_KEY && !note) {
        const got = await transferReceived(env, job.id);
        if (got < amount - (job.cash_collected || 0)) rule('transfer_not_received', 409, { received: got });
      }
      const t = now();
      const r = await exec(
        env,
        `update jobs set status = 'closed', paid_amount = ?, paid_method = ?, paid_note = ?, paid_at = ?, updated_at = ?,
           row_ver = row_ver + 1 where id = ? and status = 'done'`,
        amount,
        method,
        note,
        t,
        t,
        job.id
      );
      if (!r.meta.changes) rule('not_done');
      await event(env, job.id, actor, 'Đã thu tiền', {
        pub: 1,
        note: `${vnd(amount)} · ${method === 'cash' ? 'tiền mặt' : 'chuyển khoản'}${note ? ' · ' + note : ''}`
      });
      await audit(env, actor, 'close job', job.code, `${amount} ${method}${note ? ' ' + note : ''}`);
    } else if (m === 'POST' && what === 'cancel') {
      await cancelJob(env, job, text(b.reason, 500, true, 'reason'), actor);
      await audit(env, actor, 'cancel job', job.code, b.reason);
    } else if (m === 'POST' && what === 'cash') {
      await fixJobCash(env, job, b, actor);
    } else if (m === 'POST' && what === 'link') {
      const token = await newLink(env, job);
      await audit(env, actor, 'new customer link', job.code);
      return json({ token });
    } else return fail(404, 'not_found');
    return json(await jobDetail(env, await jobById(env, job.id)));
  }

  if (area === 'techs' && m === 'GET') {
    await expireOffers(env);
    return json(
      await queryAll(
        env,
        `select s.id, s.name, s.phone, s.last_lat, s.last_lng, s.last_seen_at,
           (select count(*) from jobs j where j.tech_id = s.id and j.status in ('assigned','in_progress')) active_jobs,
           (select count(*) from offers o where o.tech_id = s.id and o.status = 'pending') pending_offers
         from staff s where s.role = 'tech' and s.is_active = 1 order by s.name`
      )
    );
  }

  if (area === 'staff') {
    if (m === 'GET')
      return json(
        await queryAll(
          env,
          `select id, name, phone, role, is_active, locked_until, last_seen_at, created_at from staff order by is_active desc, role, name`
        )
      );
    ownerOnly();
    const b = await readJson(request);
    if (m === 'POST' && !id) {
      const role = ['office', 'tech', 'owner'].includes(b.role) ? b.role : rule('bad_role', 400);
      const phone = phoneOf(b.phone);
      if (await queryOne(env, `select id from staff where phone = ?`, phone)) rule('phone_taken');
      const pass = newPassword();
      const h = await hashNew(pass);
      await exec(
        env,
        `insert into staff (name, phone, role, pass_salt, pass_hash, created_at) values (?, ?, ?, ?, ?, ?)`,
        text(b.name, 80, true, 'name'),
        phone,
        role,
        h.salt,
        h.hash,
        now()
      );
      await audit(env, actor, 'add staff', phone, role);
      return json({ password: pass }, 201); // shown once
    }
    const s = id && (await queryOne(env, `select * from staff where id = ?`, Number(id)));
    if (!s) return fail(404, 'not_found');
    if (m === 'POST' && what === 'reset') {
      const pass = b.password ? checkPassword(b.password) : newPassword();
      const h = await hashNew(pass);
      await env.DB.batch([
        env.DB.prepare(`update staff set pass_salt = ?, pass_hash = ?, failed_attempts = 0, locked_until = null where id = ?`).bind(
          h.salt,
          h.hash,
          s.id
        ),
        env.DB.prepare(`delete from sessions where staff_id = ?`).bind(s.id)
      ]);
      await audit(env, actor, 'reset password', s.phone);
      return json({ password: pass });
    }
    if (m === 'PATCH') {
      if (s.id === me.id && (b.is_active === false || (b.role && b.role !== 'owner'))) rule('cannot_demote_self');
      const sets = [],
        args = [];
      if (b.name !== undefined) sets.push('name = ?') && args.push(text(b.name, 80, true, 'name'));
      if (b.role !== undefined) sets.push('role = ?') && args.push(['office', 'tech', 'owner'].includes(b.role) ? b.role : rule('bad_role', 400));
      if (b.is_active !== undefined) sets.push('is_active = ?') && args.push(b.is_active ? 1 : 0);
      if (!sets.length) rule('nothing_to_change', 400);
      await exec(env, `update staff set ${sets.join(', ')} where id = ?`, ...args, s.id);
      if (b.is_active === false) await exec(env, `delete from sessions where staff_id = ?`, s.id);
      await audit(env, actor, 'edit staff', s.phone, JSON.stringify(b));
      return json({ ok: true });
    }
    return fail(404, 'not_found');
  }

  if (area === 'services') {
    if (m === 'GET') return json(await queryAll(env, `select * from services order by sort, id`));
    ownerOnly();
    const b = await readJson(request);
    const days = b.warranty_days === undefined ? undefined : Number(b.warranty_days);
    if (days !== undefined && (!Number.isInteger(days) || days < 0 || days > 3650)) rule('bad_warranty_days', 400);
    if (m === 'POST' && !id) {
      await exec(
        env,
        `insert into services (name, warranty_days, sort) values (?, ?, ?)`,
        text(b.name, 100, true, 'name'),
        days ?? 90,
        Number(b.sort) || 0
      );
      await audit(env, actor, 'add service', b.name);
      return json({ ok: true }, 201);
    }
    if (m === 'PATCH' && id) {
      const sets = [],
        args = [];
      if (b.name !== undefined) sets.push('name = ?') && args.push(text(b.name, 100, true, 'name'));
      if (days !== undefined) sets.push('warranty_days = ?') && args.push(days);
      if (b.is_active !== undefined) sets.push('is_active = ?') && args.push(b.is_active ? 1 : 0);
      if (b.sort !== undefined) sets.push('sort = ?') && args.push(Number(b.sort) || 0);
      if (!sets.length) rule('nothing_to_change', 400);
      await exec(env, `update services set ${sets.join(', ')} where id = ?`, ...args, Number(id));
      await audit(env, actor, 'edit service', id, JSON.stringify(b));
      return json({ ok: true });
    }
    return fail(404, 'not_found');
  }

  if (area === 'settings') {
    if (m === 'GET')
      return json({
        ...Object.fromEntries((await queryAll(env, `select k, v from settings`)).map((r) => [r.k, r.v])),
        banks: BANKS,
        bank_feed: !!env.SEPAY_API_KEY
      });
    ownerOnly();
    const b = await readJson(request);
    if (b.offer_minutes !== undefined) {
      const v = Number(b.offer_minutes);
      if (!Number.isInteger(v) || v < 1 || v > 240) rule('bad_offer_minutes', 400);
      await exec(env, `insert into settings (k, v) values ('offer_minutes', ?) on conflict(k) do update set v = excluded.v`, String(v));
      await audit(env, actor, 'settings', 'offer_minutes', String(v));
    }
    if (b.contract_lead_days !== undefined) {
      const v = Number(b.contract_lead_days);
      if (!Number.isInteger(v) || v < 0 || v > 30) rule('bad_lead_days', 400);
      await exec(env, `insert into settings (k, v) values ('contract_lead_days', ?) on conflict(k) do update set v = excluded.v`, String(v));
      await audit(env, actor, 'settings', 'contract_lead_days', String(v));
    }
    if (b.bank_bin !== undefined || b.bank_account !== undefined || b.bank_holder !== undefined) {
      // the account customers pay into: a wrong or swapped number sends real money elsewhere
      const bin = String(b.bank_bin || '').trim(),
        acc = String(b.bank_account || '').trim(),
        holder = text(b.bank_holder, 60) || '';
      if (bin || acc) {
        if (!validBin(bin)) rule('bad_bank_bin', 400);
        if (!validAccount(acc)) rule('bad_bank_account', 400);
        if (!holder) rule('missing_bank_holder', 400);
      }
      const old = Object.fromEntries((await queryAll(env, `select k, v from settings where k like 'bank_%'`)).map((r) => [r.k, r.v]));
      for (const [k, v] of [['bank_bin', bin], ['bank_account', acc], ['bank_holder', holder.toUpperCase()]])
        await exec(env, `insert into settings (k, v) values (?, ?) on conflict(k) do update set v = excluded.v`, k, v);
      const desc = bin ? `${BANKS[bin] || bin} ${acc} ${holder.toUpperCase()}` : '(tắt)';
      await audit(env, actor, 'bank account', null, `${old.bank_bin || ''} ${old.bank_account || ''} -> ${desc}`);
      await tellOffice(env, `⚠️ Tài khoản nhận chuyển khoản vừa được đổi bởi ${htmlEsc(me.name)}:\n${htmlEsc(desc)}\nKhông phải anh/chị đổi? Kiểm tra ngay.`);
    }
    return json({ ok: true });
  }

  if (area === 'audit' && m === 'GET') {
    ownerOnly();
    return json(await queryAll(env, `select * from audit order by id desc limit 300`));
  }
  return fail(404, 'not_found');
}
