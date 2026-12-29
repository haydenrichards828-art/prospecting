-- 29 Dec: a report is a conversation. The report itself is the first message; everything after it lives here.
-- who: me = the person using Prospect, team = Hayden (a Linear comment starting "Reply:"), app = Prospect asking one
-- question by itself, status = the report was seen, fixed, closed or opened again.
create table if not exists public.support_messages (
  id bigint generated always as identity primary key,
  report_id bigint not null references public.support_reports(id) on delete cascade,
  at timestamptz not null default now(),
  who text not null check (who in ('me','team','app','status')),
  body text not null default '',
  shot text,
  has_shot boolean generated always as (shot is not null) stored
);
create index if not exists support_messages_report on public.support_messages (report_id, id);
alter table public.support_messages enable row level security;
revoke all on public.support_messages from anon, authenticated;
grant all on public.support_messages to service_role;
alter table public.support_reports add column if not exists has_shot boolean generated always as (shot is not null) stored;
