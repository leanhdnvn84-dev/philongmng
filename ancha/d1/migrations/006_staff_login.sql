-- 006: staff sign in with email + password inside the app (instead of the Cloudflare Access page). Additive only.
alter table staff add column pass_salt text;
alter table staff add column pass_hash text;
alter table staff add column password_set_at text;
alter table staff add column failed_attempts integer not null default 0;
alter table staff add column locked_until text;

create table if not exists staff_sessions (
  token_hash text primary key,
  staff_id text not null references staff(id) on delete cascade,
  expires_at text not null,
  created_at text not null default (strftime('%Y-%m-%dT%H:%M:%fZ','now'))
);
create index if not exists staff_sessions_staff on staff_sessions (staff_id);
