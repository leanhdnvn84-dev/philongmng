// Incoming transfers from SePay (bank-statement webhook) and the office screen that reconciles them.
// A matched transfer is evidence the money arrived; closing the job is still the office's decision.
import { actorOf, staffAuth } from './auth.js';
import { jobLine, tellOffice } from './notify.js';
import { audit, event, exec, fail, getSetting, htmlEsc, json, now, queryAll, queryOne, readJson, rule, sha256Hex, text, vnd } from './lib.js';

const sameSecret = async (a, b) => (await sha256Hex(String(a))) === (await sha256Hex(String(b)));

// "PL00012", "pl-12", "PL 00012 chuyen tien" -> "PL-00012"
export function jobCodeIn(...texts) {
  for (const t of texts) {
    const m = String(t || '').match(/PL\s*-?\s*0*(\d{1,7})(?!\d)/i);
    if (m) return 'PL-' + m[1].padStart(5, '0');
  }
  return null;
}

export async function sepayWebhook(request, env) {
  if (!env.SEPAY_API_KEY) return fail(404, 'not_found');
  const auth = request.headers.get('authorization') || '';
  if (!auth.startsWith('Apikey ') || !(await sameSecret(auth.slice(7).trim(), env.SEPAY_API_KEY))) return fail(401, 'unauthorized');
  const b = await readJson(request);
  const ok = () => json({ success: true });
  if (b.transferType !== 'in') return ok(); // money going out is not ours to match
  const amount = Number(b.transferAmount);
  if (!Number.isInteger(amount) || amount <= 0 || b.id === undefined || b.id === null) return fail(400, 'bad_payload');

  const account = String(b.accountNumber || '');
  const ours = await getSetting(env, 'bank_account');
  const code = jobCodeIn(b.code, b.content, b.description);
  const job = code ? await queryOne(env, `select * from jobs where code = ?`, code) : null;
  let state = 'matched',
    note = null;
  if (ours && account && account !== ours) (state = 'unmatched'), (note = 'Tài khoản khác: ' + account);
  else if (!job) (state = 'unmatched'), (note = code ? 'Không có việc ' + code : 'Nội dung không có mã việc');
  else if (job.status === 'cancelled') (state = 'unmatched'), (note = 'Việc đã huỷ: cần hoàn tiền?');
  else if (job.status === 'closed') note = 'Việc đã đóng trước đó: có thể khách trả hai lần';

  const ins = await queryOne(
    env,
    `insert into bank_txns (provider, provider_id, account, amount, content, reference, txn_at, received_at, job_id, state, note)
     values ('sepay', ?, ?, ?, ?, ?, ?, ?, ?, ?, ?) on conflict (provider, provider_id) do nothing returning id`,
    String(b.id),
    account || null,
    amount,
    text(b.content, 500),
    text(b.referenceCode, 100),
    text(b.transactionDate, 40),
    now(),
    state === 'matched' ? job.id : null,
    state,
    note
  );
  if (!ins) return ok(); // SePay retried or sent it twice: already recorded

  if (state === 'matched') {
    await event(env, job.id, 'bank:sepay', 'Đã nhận chuyển khoản', { pub: 1, note: vnd(amount) + (note ? ' · ' + note : '') });
    const got = await transferReceived(env, job.id);
    const owed = job.quote_total - (job.cash_collected || 0);
    await tellOffice(
      env,
      `💰 Tiền về ${vnd(amount)} cho ${htmlEsc(job.code)}${note ? ' · ⚠️ ' + htmlEsc(note) : ''}\nĐã nhận ${vnd(got)} / cần ${vnd(owed)}${job.status === 'done' && got >= owed ? ' · đủ tiền, đóng việc được' : ''}\n${jobLine(job)}`
    );
  } else
    await tellOffice(env, `💰 Tiền về ${vnd(amount)} CHƯA KHỚP việc nào: ${htmlEsc(note)}\nNội dung: ${htmlEsc(b.content || '')}\nVào Văn phòng → Tiền vào để gắn với việc.`);
  return ok();
}

export async function transferReceived(env, jobId) {
  const r = await queryOne(env, `select coalesce(sum(amount), 0) s from bank_txns where job_id = ? and state = 'matched'`, jobId);
  return r.s;
}

// Office: /api/office/bank/...
export async function bankOfficeRoute(request, env, parts) {
  const me = await staffAuth(request, env, ['owner', 'office']);
  const actor = actorOf(me),
    m = request.method,
    [, , id, what] = parts;
  if (m === 'GET' && !id) {
    const st = new URL(request.url).searchParams.get('state');
    return json(
      await queryAll(
        env,
        `select t.*, j.code job_code from bank_txns t left join jobs j on j.id = t.job_id
         ${['matched', 'unmatched', 'ignored'].includes(st) ? 'where t.state = ?' : ''} order by t.id desc limit 200`,
        ...(['matched', 'unmatched', 'ignored'].includes(st) ? [st] : [])
      )
    );
  }
  const t = id && (await queryOne(env, `select * from bank_txns where id = ?`, Number(id)));
  if (!t) return fail(404, 'not_found');
  const b = await readJson(request);
  if (m === 'POST' && what === 'attach') {
    // a person links an unmatched transfer to a job (customer typed the note wrong)
    if (t.state === 'matched') rule('already_matched');
    const code = jobCodeIn(b.code);
    const job = code && (await queryOne(env, `select * from jobs where code = ?`, code));
    if (!job) rule('bad_job_code', 400);
    if (job.status === 'cancelled') rule('job_cancelled');
    const why = text(b.note, 300, true, 'note');
    await exec(env, `update bank_txns set state = 'matched', job_id = ?, note = ? where id = ? and state != 'matched'`, job.id, why, t.id);
    await event(env, job.id, actor, 'Đã nhận chuyển khoản', { pub: 1, note: `${vnd(t.amount)} · gắn tay: ${why}` });
    await audit(env, actor, 'attach transfer', job.code, `${t.amount} txn ${t.provider_id}: ${why}`);
    return json({ ok: true });
  }
  if (m === 'POST' && what === 'ignore') {
    if (t.state === 'matched') rule('already_matched');
    const why = text(b.note, 300, true, 'note');
    await exec(env, `update bank_txns set state = 'ignored', note = ? where id = ?`, why, t.id);
    await audit(env, actor, 'ignore transfer', t.provider_id, `${t.amount}: ${why}`);
    return json({ ok: true });
  }
  return fail(404, 'not_found');
}
