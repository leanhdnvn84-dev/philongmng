-- 005: Telegram bot — phone verification for customers, shop notifications. Additive only.

-- small key/value store: bot username, linked chat ids, one-time link codes, alert throttling
create table if not exists settings (
  key text primary key,
  value text,
  updated_at text not null default (strftime('%Y-%m-%dT%H:%M:%fZ','now'))
);

-- a customer proving their phone number: the app opens t.me/<bot>?start=<nonce>,
-- the customer shares their own contact in Telegram, the app then trades the nonce for a session
create table if not exists tg_logins (
  nonce_hash text primary key,
  chat_id text,
  phone text,
  name text,
  status text not null default 'pending' check (status in ('pending','verified','used')),
  created_at text not null default (strftime('%Y-%m-%dT%H:%M:%fZ','now')),
  expires_at text not null
);
create index if not exists tg_logins_chat on tg_logins (chat_id, created_at);

create table if not exists customer_sessions (
  token_hash text primary key,
  customer_id text not null references customers(id) on delete cascade,
  via text not null default 'telegram',
  expires_at text not null,
  created_at text not null default (strftime('%Y-%m-%dT%H:%M:%fZ','now'))
);
create index if not exists customer_sessions_customer on customer_sessions (customer_id);

alter table customers add column verified_at text;            -- phone confirmed by Telegram
alter table customers add column telegram_chat_id text;       -- for order updates, only after the customer started the bot
