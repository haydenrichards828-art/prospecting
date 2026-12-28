-- People whose messages come in though they aren't leads (other agents). Read and written only by the inbox function.
create table if not exists public.ib_people (
  id bigint generated always as identity primary key,
  name text not null,
  phone text not null unique,
  created_at timestamptz not null default now(),
  agency_id uuid not null default '00000000-0000-4000-8000-000000000001'::uuid
);
alter table public.ib_people enable row level security;
revoke all on public.ib_people from anon, authenticated;
