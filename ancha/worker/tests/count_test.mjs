// Counts D1 round trips per request (each prepare().first/all/run outside batch = 1, each batch = 1).
import { DatabaseSync } from 'node:sqlite'; import { readFileSync } from 'node:fs'; import { handleApi } from './api.mjs';
const db = new DatabaseSync(':memory:'); db.exec('PRAGMA foreign_keys = ON;');
for (const f of [process.env.SCHEMA, process.env.SEED]) db.exec(readFileSync(f, 'utf8'));
for (const f of process.env.MIG.split(',')) { db.exec('BEGIN'); db.exec(readFileSync(f, 'utf8')); db.exec('COMMIT'); }
let trips = 0; const norm = (a) => a.map((x) => (x === undefined ? null : x));
class St { constructor(s) { this.s = s; this.a = []; } bind(...a) { this.a = norm(a); return this; }
  async first() { trips++; return db.prepare(this.s).all(...this.a)[0] ?? null; } async all() { trips++; return { results: db.prepare(this.s).all(...this.a) }; }
  async run() { trips++; const r = db.prepare(this.s).run(...this.a); return { meta: { changes: Number(r.changes) } }; } }
const DB = { prepare: (s) => new St(s), async batch(st) { trips++; const o = []; db.exec('BEGIN'); for (const s of st) { const sql = s.s; const r = /^\s*select/i.test(sql) ? { results: db.prepare(sql).all(...s.a) } : db.prepare(sql).run(...s.a); o.push(r.results ? r : { meta: { changes: Number(r.changes) } }); } db.exec('COMMIT'); return o; } };
globalThis.fetch = async () => new Response(JSON.stringify({ success: true }));
const env = { DB, MERCHANT_SLUG: 'ancha', TURNSTILE_SECRET: 's' };
const allDay = JSON.stringify(Object.fromEntries(['mon','tue','wed','thu','fri','sat','sun'].map((d) => [d, [['00:00','24:00']]])));
db.prepare('update branches set open_hours = ?').run(allDay);
const q = (s, ...a) => db.prepare(s).get(...a);
const pearl = q(`select id from products where json_extract(name,'$.en')='Brown Sugar Pearl Fresh Milk'`).id;
const ids = db.prepare(`select min(o.id) id from options o join product_option_groups pog on pog.group_id = o.group_id join option_groups g on g.id = o.group_id where pog.product_id = ? and g.required = 1 group by g.id`).all(pearl).map((r) => r.id);
const measure = async (name, req) => { trips = 0; const t = Date.now(); const r = await handleApi(req, env); const body = await r.text(); console.log(name.padEnd(34), 'status', r.status, 'D1 round trips:', trips, body.length > 120 ? '' : body); return body; };
await measure('GET /api/menu', new Request('https://w/api/menu?slug=ancha'));
const items = [1, 2, 3].map(() => ({ product_id: pearl, qty: 1, option_ids: ids }));
await measure('POST /api/orders (3 drinks)', new Request('https://w/api/orders', { method: 'POST', body: JSON.stringify({ branch_id: q('select id from branches').id, phone: '012345678', name: 'T', turnstile: 'x', items }) }));
