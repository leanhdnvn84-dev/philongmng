// Job rules shared by the customer link, the office and the technician app.
import { tellOffice, jobLine } from './notify.js';
import { BANKS, transferNote, vietqrPayload } from './vietqr.js';
import { transferReceived } from './bank.js';
import {
  coord,
  event,
  exec,
  fail,
  getSetting,
  json,
  limited,
  clientIp,
  money,
  now,
  phoneOf,
  queryAll,
  queryOne,
  randHex,
  readJson,
  rule,
  sha256Hex,
  text,
  vnd,
  htmlEsc
} from './lib.js';

export const OPEN = ['new', 'assigned', 'in_progress'];
const MAX_PHOTO = 6 * 1024 * 1024;
const PHOTO_TYPES = ['image/jpeg', 'image/png', 'image/webp'];
const PHOTO_LIMIT = { request: 6, before: 20, after: 20, signature: 5 };

// ---------- create ----------
export function jobFields(b, { partial = false } = {}) {
  const f = {};
  const want = (k) => !partial || b[k] !== undefined;
  if (want('customer_name')) f.customer_name = text(b.customer_name, 80, true, 'name');
  if (want('phone')) f.phone = phoneOf(b.phone);
  if (want('address')) f.address = text(b.address, 300, true, 'address');
  if (want('description')) f.description = text(b.description, 2000, true, 'description');
  if (want('preferred_time')) f.preferred_time = text(b.preferred_time, 120);
  if (want('service_id')) f.service_id = b.service_id ? Number(b.service_id) : null;
  if (want('lat') || want('lng')) [f.lat, f.lng] = coord(b.lat, b.lng);
  return f;
}
async function checkService(env, id) {
  if (id === null || id === undefined) return;
  if (!Number.isInteger(id) || !(await queryOne(env, `select id from services where id = ? and is_active = 1`, id)))
    rule('bad_service', 400);
}

// contract: { id, code, visit_price } -> a periodic visit, already priced by the signed contract
export async function createJob(env, f, { source, actor, parent = null, contract = null }) {
  await checkService(env, f.service_id);
  const token = randHex(24),
    t = now();
  const warranty = parent ? 1 : 0;
  const row = await queryOne(
    env,
    `insert into jobs (token_hash, parent_job_id, is_warranty, source, customer_name, phone, address, lat, lng,
       service_id, description, preferred_time, quote_state, quote_version, created_at, updated_at)
     values (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?) returning id`,
    await sha256Hex(token),
    parent ? parent.id : null,
    warranty,
    source,
    f.customer_name,
    f.phone,
    f.address,
    f.lat ?? null,
    f.lng ?? null,
    f.service_id ?? null,
    f.description,
    f.preferred_time ?? null,
    warranty ? 'approved' : 'none', // warranty work starts at no charge; a new quote replaces it if not covered
    warranty ? 1 : 0,
    t,
    t
  );
  const code = 'PL-' + String(row.id).padStart(5, '0');
  await exec(env, `update jobs set code = ? where id = ?`, code, row.id);
  if (contract) {
    const price = contract.visit_price;
    await env.DB.batch([
      env.DB.prepare(
        `update jobs set contract_id = ?, quote_state = 'approved', quote_version = 1, quote_total = ?, quote_note = ?,
           quote_sent_at = ?, quote_decided_at = ?, quote_decided_by = 'contract' where id = ?`
      ).bind(contract.id, price, 'Theo hợp đồng ' + contract.code + (price ? '' : ' (đã trả trước)'), t, t, row.id),
      ...(price
        ? [
            env.DB.prepare(`insert into quote_items (job_id, kind, name, qty, unit_price, sort) values (?, 'labor', ?, 1, ?, 0)`).bind(
              row.id,
              'Bảo trì định kỳ theo HĐ ' + contract.code,
              price
            )
          ]
        : [])
    ]);
  }
  await event(env, row.id, actor, contract ? 'Bảo trì định kỳ' : warranty ? 'Yêu cầu bảo hành' : 'Tạo yêu cầu', {
    pub: 1,
    note: parent ? 'Bảo hành cho ' + parent.code : contract ? 'Hợp đồng ' + contract.code : null
  });
  const job = await jobById(env, row.id);
  await tellOffice(
    env,
    `${contract ? '🗓 Bảo trì định kỳ ' + htmlEsc(contract.code) : warranty ? '🛡 Bảo hành' : '🆕 Yêu cầu mới'} (${source})\n${jobLine(job)}\n${htmlEsc(f.description)}`
  );
  return { job, token };
}

export const jobById = (env, id) => queryOne(env, `select * from jobs where id = ?`, id);
export async function jobByToken(env, token) {
  if (!/^[0-9a-f]{48}$/.test(token || '')) return null;
  return queryOne(env, `select * from jobs where token_hash = ?`, await sha256Hex(token));
}
export async function newLink(env, job) {
  const token = randHex(24);
  await exec(env, `update jobs set token_hash = ? where id = ?`, await sha256Hex(token), job.id);
  return token;
}

// ---------- quote ----------
const KINDS = ['labor', 'material', 'other'];
export function quoteItems(list) {
  if (!Array.isArray(list) || list.length < 1 || list.length > 50) rule('bad_items', 400);
  return list.map((it, i) => {
    const qty = Number(it.qty);
    if (!Number.isFinite(qty) || qty <= 0 || qty > 10000) rule('bad_qty', 400);
    return {
      kind: KINDS.includes(it.kind) ? it.kind : rule('bad_kind', 400),
      name: text(it.name, 200, true, 'item_name'),
      qty: Math.round(qty * 100) / 100,
      unit_price: money(it.unit_price, 'price'),
      sort: i
    };
  });
}
export async function sendQuote(env, job, b, actor) {
  if (!OPEN.includes(job.status)) rule('job_closed');
  const items = quoteItems(b.items);
  const total = items.reduce((s, it) => s + Math.round(it.qty * it.unit_price), 0);
  const note = text(b.note, 1000);
  const t = now();
  await env.DB.batch([
    env.DB.prepare(`delete from quote_items where job_id = ?`).bind(job.id),
    ...items.map((it) =>
      env.DB.prepare(
        `insert into quote_items (job_id, kind, name, qty, unit_price, sort) values (?, ?, ?, ?, ?, ?)`
      ).bind(job.id, it.kind, it.name, it.qty, it.unit_price, it.sort)
    ),
    env.DB.prepare(
      `update jobs set quote_state = 'sent', quote_version = quote_version + 1, quote_total = ?, quote_note = ?,
         quote_sent_at = ?, quote_decided_at = null, quote_decided_by = null, updated_at = ?, row_ver = row_ver + 1
       where id = ?`
    ).bind(total, note, t, t, job.id)
  ]);
  await event(env, job.id, actor, 'Gửi báo giá', { pub: 1, note: vnd(total) });
  if (!actor.startsWith('office') && !actor.startsWith('owner'))
    await tellOffice(env, `💬 Thợ gửi báo giá ${vnd(total)}\n${jobLine(job)}`);
  return jobById(env, job.id);
}
// decision by the customer (link) or recorded by the office (phone approval)
export async function decideQuote(env, job, b, actor, by) {
  if (!OPEN.includes(job.status)) rule('job_closed');
  if (job.quote_state !== 'sent') rule('no_quote_to_decide');
  if (Number(b.version) !== job.quote_version) rule('quote_changed', 409, { version: job.quote_version });
  const ok = b.decision === 'approve' ? true : b.decision === 'reject' ? false : rule('bad_decision', 400);
  const note = text(b.note, 500);
  const t = now();
  const r = await exec(
    env,
    `update jobs set quote_state = ?, quote_decided_at = ?, quote_decided_by = ?, updated_at = ?, row_ver = row_ver + 1
     where id = ? and quote_state = 'sent' and quote_version = ?`,
    ok ? 'approved' : 'rejected',
    t,
    by,
    t,
    job.id,
    job.quote_version
  );
  if (!r.meta.changes) rule('quote_changed');
  await event(env, job.id, actor, ok ? 'Duyệt báo giá' : 'Từ chối báo giá', {
    pub: 1,
    note: [vnd(job.quote_total), by === 'office' ? 'qua điện thoại' : null, note].filter(Boolean).join(' · ')
  });
  await tellOffice(
    env,
    `${ok ? '✅ Khách duyệt' : '❌ Khách từ chối'} báo giá ${vnd(job.quote_total)}${note ? ': ' + htmlEsc(note) : ''}\n${jobLine(job)}`
  );
  return jobById(env, job.id);
}

// ---------- photos (R2) ----------
export async function putPhoto(env, job, kind, request, staffId) {
  if (!PHOTO_LIMIT[kind]) rule('bad_kind', 400);
  const type = (request.headers.get('content-type') || '').split(';')[0].trim();
  if (!PHOTO_TYPES.includes(type)) rule('bad_image', 415);
  const len = Number(request.headers.get('content-length') || 0);
  if (len > MAX_PHOTO) rule('too_large', 413);
  const buf = await request.arrayBuffer();
  if (!buf.byteLength) rule('bad_image', 400);
  if (buf.byteLength > MAX_PHOTO) rule('too_large', 413);
  const n = await queryOne(env, `select count(*) n from photos where job_id = ? and kind = ?`, job.id, kind);
  if (n.n >= PHOTO_LIMIT[kind]) rule('too_many_photos');
  const key = `jobs/${job.id}/${kind}-${randHex(8)}`;
  await env.PHOTOS.put(key, buf, { httpMetadata: { contentType: type } });
  const row = await queryOne(
    env,
    `insert into photos (job_id, kind, r2_key, content_type, staff_id, created_at) values (?, ?, ?, ?, ?, ?) returning id`,
    job.id,
    kind,
    key,
    type,
    staffId,
    now()
  );
  return { id: row.id, kind };
}
export async function photoResponse(env, jobId, photoId, kinds = null) {
  const p = await queryOne(env, `select * from photos where id = ? and job_id = ?`, Number(photoId), jobId);
  if (!p || (kinds && !kinds.includes(p.kind))) return fail(404, 'not_found');
  const obj = await env.PHOTOS.get(p.r2_key);
  if (!obj) return fail(404, 'not_found');
  return new Response(obj.body, {
    headers: { 'content-type': p.content_type, 'cache-control': 'private, max-age=86400' }
  });
}

// ---------- bank transfer (VietQR) ----------
// What is still owed by transfer: quote total minus cash the technician says they took and transfers already
// received. null = nothing to show.
export async function paymentInfo(env, job, received = null) {
  if (!['in_progress', 'done'].includes(job.status) || job.quote_state !== 'approved') return null;
  const st = Object.fromEntries(
    (await queryAll(env, `select k, v from settings where k in ('bank_bin','bank_account','bank_holder')`)).map((r) => [r.k, r.v])
  );
  if (!st.bank_bin || !st.bank_account) return null;
  if (received === null) received = await transferReceived(env, job.id);
  const amount = job.quote_total - (job.cash_collected || 0) - received;
  if (amount <= 0) return null;
  const note = transferNote(job.code);
  return {
    bank: BANKS[st.bank_bin] || st.bank_bin,
    account: st.bank_account,
    holder: st.bank_holder || '',
    amount,
    note,
    payload: vietqrPayload({ bin: st.bank_bin, account: st.bank_account, amount, note })
  };
}

// ---------- views ----------
export async function jobDetail(env, job) {
  const [items, materials, photos, events, offers, tech, service, transfers, contract] = await Promise.all([
    queryAll(env, `select * from quote_items where job_id = ? order by sort`, job.id),
    queryAll(env, `select * from materials_used where job_id = ? order by id`, job.id),
    queryAll(env, `select id, kind, created_at from photos where job_id = ? order by id`, job.id),
    queryAll(env, `select * from events where job_id = ? order by id`, job.id),
    queryAll(
      env,
      `select o.*, s.name tech_name from offers o join staff s on s.id = o.tech_id where job_id = ? order by o.id desc`,
      job.id
    ),
    job.tech_id ? queryOne(env, `select id, name, phone, last_lat, last_lng, last_seen_at from staff where id = ?`, job.tech_id) : null,
    job.service_id ? queryOne(env, `select * from services where id = ?`, job.service_id) : null,
    queryAll(env, `select id, amount, content, reference, txn_at, received_at, note from bank_txns where job_id = ? and state = 'matched' order by id`, job.id),
    job.contract_id ? queryOne(env, `select id, code, company, interval_months from contracts where id = ?`, job.contract_id) : null
  ]);
  const { token_hash, ...j } = job;
  const transfer_received = transfers.reduce((s, t) => s + t.amount, 0);
  return {
    ...j, items, materials, photos, events, offers, tech, service, transfers, transfer_received, contract,
    pay: await paymentInfo(env, job, transfer_received)
  };
}
export async function customerView(env, job) {
  const d = await jobDetail(env, job);
  return {
    code: d.code,
    status: d.status,
    is_warranty: d.is_warranty,
    customer_name: d.customer_name,
    phone: d.phone,
    address: d.address,
    description: d.description,
    preferred_time: d.preferred_time,
    service: d.service ? d.service.name : null,
    quote_state: d.quote_state,
    quote_version: d.quote_version,
    quote_total: d.quote_total,
    quote_note: d.quote_note,
    items: d.items.map(({ kind, name, qty, unit_price }) => ({ kind, name, qty, unit_price })),
    tech: d.tech && ['assigned', 'in_progress'].includes(d.status) ? { name: d.tech.name, phone: d.tech.phone } : null,
    photos: d.photos.filter((p) => p.kind !== 'signature'),
    events: d.events.filter((e) => e.public).map(({ at, action, note }) => ({ at, action, note })),
    done_at: d.done_at,
    signed_name: d.signed_name,
    warranty_until: d.warranty_until,
    paid_amount: d.paid_amount,
    pay: d.status === 'done' ? d.pay : null,
    transfer_received: d.transfer_received,
    cancel_reason: d.cancel_reason,
    can_cancel: ['new', 'assigned'].includes(d.status),
    can_claim_warranty: ['done', 'closed'].includes(d.status) && !!d.warranty_until && d.warranty_until >= now()
  };
}

// ---------- customer link: /api/c/<token>/... ----------
export async function publicRoute(request, env, parts) {
  const m = request.method;
  if (m === 'GET' && parts[0] === 'services')
    return json(await queryAll(env, `select id, name, warranty_days from services where is_active = 1 order by sort, id`));
  if (m === 'POST' && parts[0] === 'jobs' && parts.length === 1) {
    if (await limited(env.RL_REQUEST, 'req:' + clientIp(request))) return fail(429, 'slow_down');
    const b = await readJson(request);
    if (b.website) return json({ ok: true }); // honeypot: bots fill every field
    const f = jobFields(b);
    const open = await queryOne(
      env,
      `select count(*) n from jobs where phone = ? and status in ('new','assigned','in_progress')`,
      f.phone
    );
    if (open.n >= 5) rule('too_many_open', 429);
    const { job, token } = await createJob(env, f, { source: 'web', actor: 'customer' });
    return json({ code: job.code, token }, 201);
  }
  if (parts[0] !== 'c') return fail(404, 'not_found');
  const job = await jobByToken(env, parts[1]);
  if (!job) return fail(404, 'not_found');
  const what = parts[2];
  if (m === 'GET' && !what) return json(await customerView(env, job));
  if (m === 'GET' && what === 'photos' && parts[3]) return photoResponse(env, job.id, parts[3], ['request', 'before', 'after']);
  if (m === 'POST' && what === 'photos') {
    if (job.status !== 'new') rule('job_started');
    if (await limited(env.RL_REQUEST, 'photo:' + clientIp(request))) return fail(429, 'slow_down');
    return json(await putPhoto(env, job, 'request', request, null), 201);
  }
  if (m === 'POST' && what === 'quote') {
    await decideQuote(env, job, await readJson(request), 'customer', 'customer');
    return json(await customerView(env, await jobById(env, job.id)));
  }
  if (m === 'POST' && what === 'cancel') {
    const b = await readJson(request);
    if (!['new', 'assigned'].includes(job.status)) rule('cannot_cancel');
    const reason = text(b.reason, 500) || 'Khách huỷ';
    await cancelJob(env, job, reason, 'customer');
    return json(await customerView(env, await jobById(env, job.id)));
  }
  if (m === 'POST' && what === 'warranty') {
    const b = await readJson(request);
    if (!['done', 'closed'].includes(job.status) || !job.warranty_until || job.warranty_until < now())
      rule('no_warranty');
    const open = await queryOne(
      env,
      `select id from jobs where parent_job_id = ? and status in ('new','assigned','in_progress')`,
      job.id
    );
    if (open) rule('warranty_open');
    const f = {
      customer_name: job.customer_name,
      phone: job.phone,
      address: job.address,
      lat: job.lat,
      lng: job.lng,
      service_id: job.service_id,
      description: text(b.description, 2000, true, 'description'),
      preferred_time: text(b.preferred_time, 120)
    };
    const r = await createJob(env, f, { source: 'web', actor: 'customer', parent: job });
    return json({ code: r.job.code, token: r.token }, 201);
  }
  return fail(404, 'not_found');
}

// ---------- shared transitions ----------
export async function cancelJob(env, job, reason, actor) {
  const t = now();
  const r = await exec(
    env,
    `update jobs set status = 'cancelled', cancel_reason = ?, updated_at = ?, row_ver = row_ver + 1
     where id = ? and status in ('new','assigned','in_progress')`,
    reason,
    t,
    job.id
  );
  if (!r.meta.changes) rule('cannot_cancel');
  await exec(env, `update offers set status = 'withdrawn', answered_at = ? where job_id = ? and status = 'pending'`, t, job.id);
  await event(env, job.id, actor, 'Huỷ', { pub: 1, note: reason });
  if (actor === 'customer') await tellOffice(env, `🚫 Khách huỷ: ${htmlEsc(reason)}\n${jobLine(job)}`);
}
export async function offerMinutes(env) {
  const v = Number(await getSetting(env, 'offer_minutes', '10'));
  return Number.isFinite(v) && v >= 1 && v <= 240 ? v : 10;
}
// Pending offers past their time become expired (checked when read, no cron needed).
export async function expireOffers(env) {
  await exec(env, `update offers set status = 'expired' where status = 'pending' and expires_at <= ?`, now());
}
