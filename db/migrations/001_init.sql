-- Phi Long Service: initial schema (Cloudflare D1 / SQLite). Money: whole VND. Times: ISO-8601 UTC strings.
create table staff (
  id integer primary key,
  name text not null,
  phone text not null unique,
  role text not null check (role in ('owner', 'office', 'tech')),
  pass_salt text not null,
  pass_hash text not null,
  is_active integer not null default 1,
  failed_attempts integer not null default 0,
  locked_until text,
  last_lat real,
  last_lng real,
  last_seen_at text,
  created_at text not null
);

create table sessions (
  token_hash text primary key,
  staff_id integer not null references staff(id),
  expires_at text not null
);

create table services (
  id integer primary key,
  name text not null,
  warranty_days integer not null default 90,
  is_active integer not null default 1,
  sort integer not null default 0
);

create table jobs (
  id integer primary key,
  code text unique,
  token_hash text not null unique,
  parent_job_id integer references jobs(id),
  is_warranty integer not null default 0,
  source text not null default 'web' check (source in ('web', 'office')),
  customer_name text not null,
  phone text not null,
  address text not null,
  lat real,
  lng real,
  service_id integer references services(id),
  description text not null,
  preferred_time text,
  status text not null default 'new'
    check (status in ('new', 'assigned', 'in_progress', 'done', 'closed', 'cancelled')),
  quote_state text not null default 'none' check (quote_state in ('none', 'sent', 'approved', 'rejected')),
  quote_version integer not null default 0,
  quote_total integer not null default 0,
  quote_note text,
  quote_sent_at text,
  quote_decided_at text,
  quote_decided_by text,
  tech_id integer references staff(id),
  arrived_at text,
  started_at text,
  done_at text,
  signed_name text,
  work_note text,
  warranty_until text,
  cash_collected integer,
  paid_amount integer,
  paid_method text check (paid_method in ('cash', 'transfer')),
  paid_note text,
  paid_at text,
  cancel_reason text,
  created_at text not null,
  updated_at text not null,
  row_ver integer not null default 0
);
create index jobs_status on jobs (status, created_at);
create index jobs_tech on jobs (tech_id, status);
create index jobs_phone on jobs (phone);

create table quote_items (
  id integer primary key,
  job_id integer not null references jobs(id),
  kind text not null check (kind in ('labor', 'material', 'other')),
  name text not null,
  qty real not null,
  unit_price integer not null,
  sort integer not null default 0
);
create index quote_items_job on quote_items (job_id);

create table materials_used (
  id integer primary key,
  job_id integer not null references jobs(id),
  name text not null,
  qty real not null,
  unit text,
  note text,
  staff_id integer references staff(id),
  created_at text not null
);
create index materials_job on materials_used (job_id);

create table photos (
  id integer primary key,
  job_id integer not null references jobs(id),
  kind text not null check (kind in ('request', 'before', 'after', 'signature')),
  r2_key text not null,
  content_type text not null,
  staff_id integer references staff(id),
  created_at text not null
);
create index photos_job on photos (job_id, kind);

create table offers (
  id integer primary key,
  job_id integer not null references jobs(id),
  tech_id integer not null references staff(id),
  status text not null default 'pending'
    check (status in ('pending', 'accepted', 'declined', 'expired', 'withdrawn')),
  created_at text not null,
  expires_at text not null,
  answered_at text
);
create index offers_tech on offers (tech_id, status);
create index offers_job on offers (job_id, status);

-- what happened to a job (shown on the timeline; customer sees the rows with public = 1)
create table events (
  id integer primary key,
  job_id integer not null references jobs(id),
  at text not null,
  actor text not null,
  action text not null,
  note text,
  public integer not null default 0,
  lat real,
  lng real
);
create index events_job on events (job_id, id);

create table audit (
  id integer primary key,
  at text not null,
  actor text not null,
  action text not null,
  target text,
  note text
);

create table settings (
  k text primary key,
  v text
);

insert into settings (k, v) values ('offer_minutes', '10');
insert into services (name, warranty_days, sort) values
  ('Điện dân dụng', 90, 1),
  ('Nước, ống, thiết bị vệ sinh', 90, 2),
  ('Máy lạnh, điều hoà', 90, 3),
  ('Thiết bị gia dụng', 30, 4),
  ('Khác', 30, 9);
