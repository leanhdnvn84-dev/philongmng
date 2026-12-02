-- 004: operations — customer cancel, ratings, complaints and refunds, cash close, audit log,
-- blocked phones, rider pay and acknowledgement, sales on other channels, backup log. Additive only.

alter table orders add column cancelled_by text;            -- customer | shop | system
alter table orders add column rider_seen_at text;           -- rider tapped "Got it" on the assignment
alter table orders add column rider_pay_cents integer;      -- set when a delivery is completed

create table if not exists ratings (
  order_id text primary key references orders(id) on delete cascade,
  stars integer not null check (stars between 1 and 5),
  rider_stars integer check (rider_stars is null or rider_stars between 1 and 5),
  comment text,
  created_at text not null default (strftime('%Y-%m-%dT%H:%M:%fZ','now'))
);

create table if not exists tickets (
  id text primary key,
  order_id text not null references orders(id) on delete cascade,
  kind text not null check (kind in ('wrong_item','missing_item','late','damaged','rider','other')),
  message text not null,
  status text not null default 'open' check (status in ('open','resolved','rejected')),
  reply text,
  refund_cents integer not null default 0 check (refund_cents >= 0),
  resolved_by text,
  created_at text not null default (strftime('%Y-%m-%dT%H:%M:%fZ','now')),
  resolved_at text
);
create index if not exists tickets_order on tickets (order_id);
create index if not exists tickets_status on tickets (status, created_at);

create table if not exists cash_closes (
  id text primary key,
  branch_id text not null references branches(id),
  day text not null,                                         -- Phnom Penh date, YYYY-MM-DD
  pickup_cash_cents integer not null,
  rider_cash_cents integer not null,
  refunds_cents integer not null,
  expected_cents integer not null,
  counted_cents integer not null,
  note text,
  closed_by text not null,
  closed_at text not null,
  unique (branch_id, day)
);

create table if not exists audit_log (
  id integer primary key autoincrement,
  merchant_id text not null,
  actor text not null,
  action text not null,
  target text,
  detail text,
  created_at text not null default (strftime('%Y-%m-%dT%H:%M:%fZ','now'))
);
create index if not exists audit_log_merchant on audit_log (merchant_id, created_at);

create table if not exists blocked_phones (
  phone text not null,
  merchant_id text not null,
  reason text not null,
  created_by text not null,
  created_at text not null default (strftime('%Y-%m-%dT%H:%M:%fZ','now')),
  primary key (merchant_id, phone)
);

create table if not exists channel_days (
  merchant_id text not null,
  day text not null,
  channel text not null check (channel in ('grab','foodpanda','walk_in','other')),
  orders integer not null default 0 check (orders >= 0),
  gross_cents integer not null default 0 check (gross_cents >= 0),
  net_cents integer not null default 0 check (net_cents >= 0),
  updated_by text,
  primary key (merchant_id, day, channel)
);

create table if not exists backups (
  key text primary key,
  created_at text not null,
  bytes integer not null,
  rows_count integer not null
);
