-- 003: own-rider delivery. Riders sign in with phone + PIN (not Cloudflare Access).
-- orders is rebuilt because its CHECKs (mode, status, total) change. SQLite cannot drop a parent table with child rows
-- even with deferred foreign keys, so child rows are parked in copies, then put back. One transaction.

-- branch delivery settings (store location is approximate until the owner moves the pin in /admin)
alter table branches add column accepts_delivery integer not null default 0 check (accepts_delivery in (0,1));
alter table branches add column lat real;
alter table branches add column lng real;
alter table branches add column delivery_settings text not null default '{"radius_km":4,"tiers":[[2,50],[4,100]],"min_cents":500,"cutoff_min":30}';
update branches set lat = 11.5440, lng = 104.9165 where lat is null;

create table if not exists riders (
  id text primary key,
  merchant_id text not null references merchants(id) on delete cascade,
  branch_id text references branches(id) on delete set null,
  name text not null,
  phone text not null unique check (phone glob '+[0-9]*'),
  pin_salt text not null,
  pin_hash text not null,
  is_active integer not null default 1 check (is_active in (0,1)),
  failed_attempts integer not null default 0,
  locked_until text,
  created_at text not null default (strftime('%Y-%m-%dT%H:%M:%fZ','now'))
);
create table if not exists rider_sessions (
  token_hash text primary key,
  rider_id text not null references riders(id) on delete cascade,
  expires_at text not null,
  created_at text not null default (strftime('%Y-%m-%dT%H:%M:%fZ','now'))
);
create index if not exists rider_sessions_rider on rider_sessions (rider_id);
create table if not exists rider_shifts (
  id text primary key,
  rider_id text not null references riders(id) on delete cascade,
  branch_id text not null references branches(id),
  started_at text not null,
  ended_at text,
  cash_expected_cents integer,
  cash_received_cents integer,
  confirmed_by text,
  confirmed_at text,
  note text
);
create index if not exists rider_shifts_rider on rider_shifts (rider_id, started_at);
create unique index if not exists rider_one_open_shift on rider_shifts (rider_id) where ended_at is null;
-- latest position only, one row per rider; rows older than 7 days are deleted on write
create table if not exists rider_locations (
  rider_id text primary key references riders(id) on delete cascade,
  lat real not null,
  lng real not null,
  accuracy_m real,
  at text not null
);

create table _p_items as select * from order_items;
create table _p_events as select * from order_events;
create table _p_promo as select * from promo_uses;
create table _p_ledger as select * from loyalty_ledger;
delete from order_items; delete from order_events; delete from promo_uses; delete from loyalty_ledger;

create table orders_new (
  id text primary key,
  code text not null unique,
  client_request_id text unique,
  merchant_id text not null references merchants(id),
  branch_id text not null references branches(id),
  customer_id text not null references customers(id),
  mode text not null default 'pickup' check (mode in ('pickup','delivery')),
  payment_method text not null default 'cash' check (payment_method in ('cash','khqr','card')),
  payment_status text not null default 'none' check (payment_status in ('none','pending','paid','failed','refunded')),
  status text not null default 'placed' check (status in ('placed','accepted','preparing','ready','out_for_delivery','delivery_failed','completed','cancelled')),
  scheduled_at text,
  contact_name text not null,
  contact_phone text not null,
  pickup_code text not null,
  subtotal_cents integer not null check (subtotal_cents >= 0),
  discount_cents integer not null default 0 check (discount_cents >= 0),
  delivery_fee_cents integer not null default 0 check (delivery_fee_cents >= 0),
  total_cents integer not null check (total_cents = subtotal_cents - discount_cents + delivery_fee_cents),
  currency text not null default 'USD' check (currency = 'USD'),
  promo_code text,
  note text,
  cancel_reason text,
  commission_bps integer not null default 0,
  commission_cents integer not null default 0,
  delivery_address text,
  delivery_note text,
  delivery_lat real,
  delivery_lng real,
  delivery_km real,
  delivery_code text,
  delivery_code_attempts integer not null default 0,
  rider_id text references riders(id),
  shift_id text references rider_shifts(id),
  assigned_at text,
  picked_up_at text,
  delivered_at text,
  fail_reason text,
  cash_collected_cents integer,
  signal_gaps integer not null default 0,
  signal_lost_seconds integer not null default 0,
  created_at text not null default (strftime('%Y-%m-%dT%H:%M:%fZ','now')),
  updated_at text not null default (strftime('%Y-%m-%dT%H:%M:%fZ','now')),
  check (mode = 'pickup' or (delivery_lat is not null and delivery_lng is not null and delivery_code is not null))
);
insert into orders_new (id, code, client_request_id, merchant_id, branch_id, customer_id, mode, payment_method, payment_status, status,
  scheduled_at, contact_name, contact_phone, pickup_code, subtotal_cents, discount_cents, delivery_fee_cents, total_cents, currency,
  promo_code, note, cancel_reason, commission_bps, commission_cents, created_at, updated_at)
select id, code, client_request_id, merchant_id, branch_id, customer_id, mode, payment_method, payment_status, status,
  scheduled_at, contact_name, contact_phone, pickup_code, subtotal_cents, discount_cents, 0, total_cents, currency,
  promo_code, note, cancel_reason, commission_bps, commission_cents, created_at, updated_at from orders;
drop table orders;
alter table orders_new rename to orders;
insert into order_items select * from _p_items;
insert into order_events select * from _p_events;
insert into promo_uses select * from _p_promo;
insert into loyalty_ledger select * from _p_ledger;
drop table _p_items; drop table _p_events; drop table _p_promo; drop table _p_ledger;
create index if not exists orders_customer on orders (customer_id, created_at);
create index if not exists orders_branch_status on orders (branch_id, status, created_at);
create index if not exists orders_rider on orders (rider_id, status);
create index if not exists orders_merchant_created on orders (merchant_id, created_at);
