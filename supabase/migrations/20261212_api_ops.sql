-- 12 Dec 2026 (local first): each change the app sends from its queue carries a key. The api function records the key
-- and its answer here, so a change resent after a dropped connection runs once. Rows older than 30 days are cleared by the function.
create table if not exists public.api_ops (
  op text primary key,
  at timestamptz not null default now(),
  result jsonb
);
create index if not exists api_ops_at on public.api_ops (at);
alter table public.api_ops enable row level security;
revoke all on public.api_ops from anon, authenticated;
