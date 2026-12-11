-- Cash a technician hands back to the office, and periodic maintenance contracts that create jobs when due.
create table cash_handovers (
  id integer primary key,
  tech_id integer not null references staff(id),
  amount integer not null check (amount > 0),
  received_by text not null,
  received_at text not null,
  note text
);
create index cash_handovers_tech on cash_handovers (tech_id, id);

create table contracts (
  id integer primary key,
  code text unique,
  customer_name text not null,
  company text,
  phone text not null,
  address text not null,
  lat real,
  lng real,
  service_id integer references services(id),
  scope text not null,
  interval_months integer not null check (interval_months between 1 and 24),
  visit_price integer not null default 0,
  start_date text not null,
  next_due text not null,
  end_date text,
  status text not null default 'active' check (status in ('active', 'paused', 'ended')),
  note text,
  created_at text not null,
  updated_at text not null,
  row_ver integer not null default 0
);
create index contracts_due on contracts (status, next_due);

alter table jobs add column contract_id integer references contracts(id);
create index jobs_contract on jobs (contract_id, status);

insert into settings (k, v) values ('contract_lead_days', '3');
