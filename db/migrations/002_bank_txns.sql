-- Incoming bank transfers reported by the bank-statement service (SePay). One row per provider transaction.
create table bank_txns (
  id integer primary key,
  provider text not null,
  provider_id text not null,
  account text,
  amount integer not null,
  content text,
  reference text,
  txn_at text,
  received_at text not null,
  job_id integer references jobs(id),
  state text not null check (state in ('matched', 'unmatched', 'ignored')),
  note text,
  unique (provider, provider_id)
);
create index bank_txns_job on bank_txns (job_id);
create index bank_txns_state on bank_txns (state, id);
