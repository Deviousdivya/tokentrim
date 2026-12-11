-- Run in the Supabase SQL editor. RLS is on with no policies: only the server's service key can touch these tables.
create table if not exists reports (
  id text primary key,
  lines jsonb not null,
  created_at timestamptz not null default now()
);
create table if not exists leads (
  id bigserial primary key,
  email text not null,
  company text default '',
  role text default '',
  spend_band text default '',
  report_id text not null,
  intent text not null check (intent in ('save','call','price_alert')),
  created_at timestamptz not null default now()
);
create table if not exists counters (
  k text primary key,
  v numeric not null default 0,
  updated_at timestamptz not null default now()
);
alter table reports enable row level security;
alter table leads enable row level security;
alter table counters enable row level security;

create or replace function bump_counter(k text, delta numeric) returns numeric
language plpgsql security definer as $$
declare new_v numeric;
begin
  insert into counters (k, v) values (k, delta)
  on conflict (k) do update set v = counters.v + delta, updated_at = now()
  returning v into new_v;
  return new_v;
end $$;
revoke execute on function bump_counter(text, numeric) from public, anon, authenticated;

-- Price-change alerts (bonus): savings figure at the last email, compared by the daily job.
alter table leads add column if not exists last_savings numeric;
