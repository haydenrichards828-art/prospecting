-- Sharing with other agents (Hayden, 29 Dec): who they are, what was shared, tasks tied to a person, and "With Adam" on a lead.
create table public.share_people (
  id bigint generated always as identity primary key, name text not null, job text, phone text, email text,
  by text not null default 'text' check (by in ('text', 'whatsapp', 'email')), outside boolean not null default false, archived boolean not null default false,
  agency_id uuid not null default '00000000-0000-4000-8000-000000000001'::uuid references public.agencies(id), created_at timestamptz not null default now());
-- the message itself is only in the person's note, so deleting them deletes it too
create table public.shares (
  id uuid primary key, kind text not null check (kind in ('share', 'task', 'remind', 'back')), lead_id bigint, listing_id bigint, person_id bigint, who text, why text, due date, by text,
  note_id bigint, flows bigint[] not null default '{}', shut bigint[] not null default '{}', was jsonb not null default '{}', undone_at timestamptz,
  agency_id uuid not null default '00000000-0000-4000-8000-000000000001'::uuid references public.agencies(id), created_at timestamptz not null default now());
create index shares_lead on public.shares(lead_id); create index shares_listing on public.shares(listing_id) where listing_id is not null;
alter table public.share_people enable row level security; alter table public.shares enable row level security;
create policy agency_wall on public.share_people using (agency_id in (select current_agency_ids()));
create policy agency_wall on public.shares using (agency_id in (select current_agency_ids()));
revoke all on public.share_people, public.shares from anon, authenticated;
alter table public.leads add column if not exists with_who text, add column if not exists with_since timestamptz;
-- no foreign key: a deleted person can be brought back with the same id, and their tasks should still be theirs
alter table public.workflows add column if not exists lead_id bigint, add column if not exists listing_id bigint, add column if not exists about text;

create or replace function public.share_save(p jsonb) returns jsonb language plpgsql security definer set search_path to 'public' as $$
declare v uuid := (p->>'id')::uuid; k text := coalesce(p->>'kind', 'share'); lid bigint := nullif(p->>'lead_id', '')::bigint; hid bigint := nullif(p->>'listing_id', '')::bigint;
  l leads; s shares; t jsonb; w jsonb; fl bigint[] := '{}'; sh bigint[] := '{}'; was jsonb := '{}'; nid bigint; tpl bigint; d date := nullif(p->>'due', '')::date; back date; today date := (now() at time zone 'Australia/Sydney')::date;
begin
  select * into s from shares where id = v;
  if s.id is null then
    if lid is not null then select * into l from leads where id = lid for update; if l.id is null then raise exception 'That person has gone'; end if; end if;
    was := jsonb_build_object('with_who', l.with_who, 'with_since', l.with_since, 'follow_up', l.follow_up, 'follow_up_time', l.follow_up_time);
    if k = 'share' and p->>'why' = 'take' and lid is not null then
      update leads set with_who = left(p->>'who', 80), with_since = now(), follow_up = null, follow_up_time = null, updated_at = now() where id = lid;
    elsif k = 'back' and lid is not null then
      select (x.was->>'follow_up')::date into back from shares x where x.lead_id = lid and x.why = 'take' and x.undone_at is null order by x.created_at desc limit 1;
      select coalesce(array_agg(id), '{}') into sh from workflows where lead_id = lid and status = 'running' and jsonb_array_length(steps) = 1 and lower(steps->0->>'who') = lower(l.with_who);
      update workflows set status = 'archived', updated_at = now() where id = any(sh);
      update leads set with_who = null, with_since = null, follow_up = coalesce(l.follow_up, greatest(back, today + 1)), updated_at = now() where id = lid;
    end if;
    select id into tpl from workflow_templates where key = 'task' limit 1;
    for t in select * from jsonb_array_elements(coalesce(p->'tasks', '[]')) loop
      w := wf_start(tpl, left(t->>'name', 120), 'check', null, null, jsonb_build_array(jsonb_strip_nulls(jsonb_build_object('id', 'a', 'name', left(t->>'name', 120), 'who', left(coalesce(t->>'who', ''), 40), 'waits', '[]'::jsonb, 'date', d))));
      update workflows set lead_id = lid, listing_id = hid, about = left(p->>'about', 160) where id = (w->>'id')::bigint; fl := fl || (w->>'id')::bigint; end loop;
    if lid is not null and nullif(trim(p->>'note'), '') is not null then insert into lead_notes(lead_id, body, agency_id) values (lid, left(p->>'note', 6000), l.agency_id) returning id into nid; end if;
    insert into shares(id, kind, lead_id, listing_id, person_id, who, why, due, by, note_id, flows, shut, was) values (v, k, lid, hid, nullif(p->>'person_id', '')::bigint, left(p->>'who', 160), p->>'why', d, p->>'by', nid, fl, sh, was) returning * into s;
  end if;
  return jsonb_build_object('id', s.id, 'share', to_jsonb(s) - 'was', 'workflows', (select coalesce(jsonb_agg(to_jsonb(x)), '[]') from workflows x where x.id = any(s.flows)));
end $$;

create or replace function public.share_undo(p_id uuid) returns jsonb language plpgsql security definer set search_path to 'public' as $$
declare s shares;
begin
  select * into s from shares where id = p_id and undone_at is null for update; if s.id is null then return jsonb_build_object('ok', true); end if;
  if s.note_id is not null then delete from lead_notes where id = s.note_id; end if;
  update workflows set status = 'archived', updated_at = now() where id = any(s.flows);
  update workflows set status = 'running', updated_at = now() where id = any(s.shut) and status = 'archived';
  if s.lead_id is not null and (s.kind = 'back' or s.why = 'take') then
    update leads set with_who = s.was->>'with_who', with_since = (s.was->>'with_since')::timestamptz, follow_up = (s.was->>'follow_up')::date, follow_up_time = (s.was->>'follow_up_time')::time, updated_at = now() where id = s.lead_id; end if;
  update shares set undone_at = now() where id = p_id;
  return jsonb_build_object('ok', true);
end $$;

-- a task tied to a person writes itself into their history when it's done or given to someone else; unticking it takes the line away
create or replace function public.workflow_history() returns trigger language plpgsql security definer set search_path to 'public' as $$
declare a text := trim(coalesce(old.steps->0->>'who', '')); b text := trim(coalesce(new.steps->0->>'who', '')); line text;
begin
  begin
    if new.lead_id is null or jsonb_array_length(new.steps) <> 1 or not exists (select 1 from leads where id = new.lead_id) then return null; end if;
    line := case when b = '' then 'Task done: ' else 'Done by ' || b || ': ' end || new.name;
    if new.status = 'done' and old.status = 'running' then insert into lead_notes(lead_id, body) values (new.lead_id, line);
    elsif new.status = 'running' and old.status = 'done' then delete from lead_notes where id = (select id from lead_notes where lead_id = new.lead_id and body = line order by created_at desc limit 1);
    elsif new.status = 'running' and a <> b then insert into lead_notes(lead_id, body) values (new.lead_id, case when b = '' then 'Task for anyone: ' else 'Task for ' || b || ': ' end || new.name); end if;
  exception when others then raise warning 'workflow history: %', sqlerrm; end;
  return null;
end $$;
create trigger workflow_history after update of steps, status on public.workflows for each row execute function workflow_history();
revoke all on function public.share_save(jsonb), public.share_undo(uuid), public.workflow_history() from public, anon, authenticated;
grant execute on function public.share_save(jsonb), public.share_undo(uuid) to service_role;

-- two records made into one keep their tasks and who they're with
do $m$ declare d text; n text; begin
  select pg_get_functiondef('public.merge_leads(bigint,bigint)'::regprocedure) into d;
  n := replace(d, 'update sends set lead_id = k.id where lead_id = d.id;', 'update sends set lead_id = k.id where lead_id = d.id; update workflows set lead_id = k.id where lead_id = d.id; update shares set lead_id = k.id where lead_id = d.id;');
  n := replace(n, 'last_contact = greatest(k.last_contact, d.last_contact),', 'last_contact = greatest(k.last_contact, d.last_contact), with_who = coalesce(k.with_who, d.with_who), with_since = coalesce(k.with_since, d.with_since),');
  if n = d or position('shares set' in n) = 0 or position('with_who' in n) = 0 then raise exception 'merge_leads not changed'; end if; execute n; end $m$;

-- the office's own agents, as they are named on its listings. Numbers and emails are typed in the first time.
insert into share_people(name, job) select distinct on (lower(a->>'name')) a->>'name', nullif(trim(split_part(a->>'role', '/', 1)), '') from listings, jsonb_array_elements(case when jsonb_typeof(src->'agents') = 'array' then src->'agents' else '[]' end) a
where status = 'for_sale' and nullif(trim(a->>'name'), '') is not null and lower(split_part(a->>'name', ' ', 1)) not in (select lower(split_part(full_name, ' ', 1)) from app_users) order by lower(a->>'name');
