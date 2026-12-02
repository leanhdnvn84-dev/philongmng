-- An Cha on Cloudflare D1 (SQLite). Worker is the only writer. Money in integer cents (USD).
-- JSON text columns hold multilingual names and opening hours.
create table if not exists merchants (
  id text primary key,
  slug text not null unique,
  name text not null,
  status text not null default 'active' check (status in ('pending','active','paused')),
  commission_bps integer not null default 1000 check (commission_bps between 0 and 10000),
  created_at text not null default (strftime('%Y-%m-%dT%H:%M:%fZ','now'))
);
create table if not exists branches (
  id text primary key,
  merchant_id text not null references merchants(id) on delete cascade,
  name text not null,
  address text,
  phone text,
  open_hours text not null default '{}',
  is_open integer not null default 1 check (is_open in (0,1)),
  accepts_pickup integer not null default 1 check (accepts_pickup in (0,1)),
  created_at text not null default (strftime('%Y-%m-%dT%H:%M:%fZ','now'))
);
create index if not exists branches_merchant on branches (merchant_id);
create table if not exists staff (
  id text primary key,
  email text not null unique check (email = lower(email)),
  merchant_id text not null references merchants(id) on delete cascade,
  branch_id text references branches(id) on delete cascade,
  role text not null check (role in ('owner','manager','barista')),
  display_name text not null,
  is_active integer not null default 1 check (is_active in (0,1)),
  created_at text not null default (strftime('%Y-%m-%dT%H:%M:%fZ','now'))
);
create table if not exists categories (
  id text primary key,
  merchant_id text not null references merchants(id) on delete cascade,
  name text not null,            -- json
  sort integer not null default 0,
  is_active integer not null default 1
);
create index if not exists categories_merchant on categories (merchant_id);
create table if not exists products (
  id text primary key,
  merchant_id text not null references merchants(id) on delete cascade,
  category_id text references categories(id) on delete set null,
  name text not null,            -- json
  base_price_cents integer not null check (base_price_cents >= 0),
  is_active integer not null default 1,
  sort integer not null default 0
);
create index if not exists products_merchant on products (merchant_id, category_id);
create table if not exists option_groups (
  id text primary key,
  merchant_id text not null references merchants(id) on delete cascade,
  name text not null,            -- json
  kind text not null check (kind in ('single','multi')),
  required integer not null default 0 check (required in (0,1)),
  max_select integer not null default 1 check (max_select >= 1)
);
create table if not exists options (
  id text primary key,
  group_id text not null references option_groups(id) on delete cascade,
  name text not null,            -- json
  price_delta_cents integer not null default 0,
  is_active integer not null default 1,
  sort integer not null default 0
);
create index if not exists options_group on options (group_id);
create table if not exists product_option_groups (
  product_id text not null references products(id) on delete cascade,
  group_id text not null references option_groups(id) on delete cascade,
  sort integer not null default 0,
  primary key (product_id, group_id)
);
create table if not exists branch_sold_out (
  id integer primary key autoincrement,
  branch_id text not null references branches(id) on delete cascade,
  product_id text references products(id) on delete cascade,
  option_id text references options(id) on delete cascade,
  check ((product_id is null) <> (option_id is null)),
  unique (branch_id, product_id),
  unique (branch_id, option_id)
);
create table if not exists customers (
  id text primary key,
  phone text not null unique check (phone glob '[+0-9]*'),
  full_name text,
  created_at text not null default (strftime('%Y-%m-%dT%H:%M:%fZ','now'))
);
create table if not exists counters (name text primary key, value integer not null);
insert or ignore into counters (name, value) values ('order_code', 0);
create table if not exists orders (
  id text primary key,
  code text not null unique,
  client_request_id text unique,
  merchant_id text not null references merchants(id),
  branch_id text not null references branches(id),
  customer_id text not null references customers(id),
  mode text not null default 'pickup' check (mode = 'pickup'),
  payment_method text not null default 'cash' check (payment_method in ('cash','khqr','card')),
  payment_status text not null default 'none' check (payment_status in ('none','pending','paid','failed','refunded')),
  status text not null default 'placed' check (status in ('placed','accepted','preparing','ready','completed','cancelled')),
  scheduled_at text,
  contact_name text not null,
  contact_phone text not null,
  pickup_code text not null,
  subtotal_cents integer not null check (subtotal_cents >= 0),
  discount_cents integer not null default 0 check (discount_cents >= 0),
  total_cents integer not null check (total_cents = subtotal_cents - discount_cents),
  currency text not null default 'USD' check (currency = 'USD'),
  promo_code text,
  note text,
  cancel_reason text,
  commission_bps integer not null default 0,
  commission_cents integer not null default 0,
  created_at text not null default (strftime('%Y-%m-%dT%H:%M:%fZ','now')),
  updated_at text not null default (strftime('%Y-%m-%dT%H:%M:%fZ','now'))
);
create index if not exists orders_customer on orders (customer_id, created_at);
create index if not exists orders_branch_status on orders (branch_id, status, created_at);
create table if not exists order_items (
  id text primary key,
  order_id text not null references orders(id) on delete cascade,
  product_id text references products(id) on delete set null,
  name_snapshot text not null,   -- json
  unit_price_cents integer not null check (unit_price_cents >= 0),
  qty integer not null check (qty between 1 and 50),
  options_snapshot text not null default '[]',   -- json, keeps option ids for reorder
  note text
);
create index if not exists order_items_order on order_items (order_id);
create table if not exists order_events (
  id integer primary key autoincrement,
  order_id text not null references orders(id) on delete cascade,
  status text not null,
  actor text not null,
  note text,
  created_at text not null default (strftime('%Y-%m-%dT%H:%M:%fZ','now'))
);
create index if not exists order_events_order on order_events (order_id, created_at);
create table if not exists promo_codes (
  id text primary key,
  merchant_id text not null references merchants(id) on delete cascade,
  code text not null,
  kind text not null check (kind in ('percent','amount')),
  value integer not null check (value > 0),
  max_discount_cents integer check (max_discount_cents is null or max_discount_cents >= 0),
  min_order_cents integer not null default 0 check (min_order_cents >= 0),
  starts_at text not null default (strftime('%Y-%m-%dT%H:%M:%fZ','now')),
  ends_at text,
  max_uses integer check (max_uses is null or max_uses > 0),
  used_count integer not null default 0 check (used_count >= 0),
  is_active integer not null default 1,
  unique (merchant_id, code)
);
create table if not exists promo_uses (
  promo_id text not null references promo_codes(id) on delete cascade,
  customer_id text not null references customers(id),
  order_id text not null references orders(id) on delete cascade,
  created_at text not null default (strftime('%Y-%m-%dT%H:%M:%fZ','now')),
  primary key (promo_id, customer_id)
);
create table if not exists loyalty_ledger (
  id integer primary key autoincrement,
  customer_id text not null references customers(id),
  order_id text not null unique references orders(id),
  points integer not null,
  created_at text not null default (strftime('%Y-%m-%dT%H:%M:%fZ','now'))
);
