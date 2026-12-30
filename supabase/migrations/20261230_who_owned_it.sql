-- 30 Dec 2026 (Hayden: an owner sells and buys another house, new people own the old one; show that they are different people).
-- Before: a person who moved stayed tied to the old house underneath, a house had one deal with no name on it, and calls had no owner.
-- Now: 1) pipeline.lead_id says whose deal it is. 2) home_people keeps who left a home, when, and what goes with them.
-- When a sale is recorded, or an address is changed to another home, the person lets go of the old home. Their notes, tags, wants and deal go with
-- them; the house keeps its rooms, sales and value; the next owner starts clean and earlier calls say Previous owner.
create table if not exists public.home_people (
  id bigint generated always as identity primary key, lead_id bigint not null, property_id bigint not null references public.properties(id) on delete cascade,
  name text, owner boolean not null default true, left_at timestamptz not null default now(), why text not null default 'moved',
  deal jsonb, was jsonb not null default '{}'::jsonb, agency_id uuid);
create index if not exists home_people_lead on public.home_people(lead_id);
create index if not exists home_people_home on public.home_people(property_id, left_at desc);
alter table public.home_people enable row level security;
revoke all on public.home_people from anon, authenticated;
alter table public.pipeline add column if not exists lead_id bigint;

-- the same home written two ways (Cochran Rd, Cochrane Road) is not a move; another unit in the block is
create or replace function public.same_place(a text, sa text, b text, sb text) returns boolean language sql immutable set search_path to 'public', 'extensions' as $$
  with x as (select regexp_match(lower(regexp_replace(trim(coalesce(a,'')), '^(unit|apt|flat)\s*', '', 'i')), '^(?:([0-9a-z]+)\s*/\s*)?([0-9]+[a-z]?)(?:-[0-9]+[a-z]?)?\s+([a-z'']+)') m,
                    regexp_match(lower(regexp_replace(trim(coalesce(b,'')), '^(unit|apt|flat)\s*', '', 'i')), '^(?:([0-9a-z]+)\s*/\s*)?([0-9]+[a-z]?)(?:-[0-9]+[a-z]?)?\s+([a-z'']+)') n)
  select coalesce(m[1],'') = coalesce(n[1],'') and m[2] = n[2] and left(m[3],3) = left(n[3],3) and levenshtein(left(m[3],20), left(n[3],20)) <= 2
     and (coalesce(trim(sa),'') = '' or coalesce(trim(sb),'') = '' or lower(trim(sa)) = lower(trim(sb))) from x where m is not null and n is not null $$;

create or replace function public.is_owner_of(p_name text, p_phone text, pr public.properties) returns boolean language sql stable set search_path to 'public', 'extensions' as $$
  select exists (select 1 from all_phones(p_phone) x where x in (norm_phone(pr.phone), norm_phone(pr.phone2)))
    or (coalesce(trim(p_name),'') <> '' and coalesce(trim(pr.owner_name),'') <> '' and pr.phone is null and same_person(p_name, pr.owner_name)) $$;

-- someone lets go of a home
create or replace function public.leave_home(p_lead bigint, p_pid bigint, p_why text, p_name text, p_phone text, p_price numeric, p_agency uuid, p_at timestamptz default now()) returns void
language plpgsql security definer set search_path to 'public', 'extensions' as $$
declare pr properties; mine boolean; rems jsonb;
begin
  select * into pr from properties where id = p_pid; if pr.id is null then return; end if;
  mine := is_owner_of(p_name, p_phone, pr);
  update pipeline set lead_id = p_lead where property_id = p_pid and lead_id is null;
  -- an address put right within ten minutes was a slip, not a home they lived in
  if p_why = 'sold' or not exists (select 1 from lead_notes where lead_id = p_lead and body like 'Moved from %' and created_at > now() - interval '10 minutes' and created_at < now()) then
    select jsonb_agg(id) into rems from reminders where property_id = p_pid and cancelled_at is null;
    insert into home_people(lead_id, property_id, name, owner, left_at, why, was, agency_id) values (p_lead, p_pid, p_name, mine or exists (select 1 from pipeline where property_id = p_pid and lead_id = p_lead), p_at, p_why,
      jsonb_strip_nulls(jsonb_build_object('expect_price', p_price, 'reminders', rems, 'contact', case when mine then jsonb_build_object('owner_name', pr.owner_name, 'phone', pr.phone, 'owner2_name', pr.owner2_name, 'phone2', pr.phone2, 'phone3', pr.phone3, 'owner_email', pr.owner_email, 'contact_as_of', pr.contact_as_of, 'contact_locked', pr.contact_locked) end)), p_agency);
    update reminders set cancelled_at = now() where property_id = p_pid and cancelled_at is null;
  end if;
  if mine then
    update properties set owner_name = null, phone = null, owner2_name = null, phone2 = null, phone3 = null, owner_email = null, contact_as_of = null, contact_locked = false, updated_at = now() where id = p_pid;
    update agency_contacts set owner_name = null, phone = null, owner2_name = null, phone2 = null, as_of = null, locked = false, updated_at = now() where property_id = p_pid and agency_id = '00000000-0000-4000-8000-000000000001';
  end if;
end $$;

-- and comes back to it: a sale or a move that was undone
create or replace function public.back_home(p_lead bigint, p_pid bigint) returns jsonb language plpgsql security definer set search_path to 'public', 'extensions' as $$
declare h home_people; c jsonb;
begin
  select * into h from home_people where property_id = p_pid order by left_at desc, id desc limit 1;
  if h.id is null or h.lead_id <> p_lead then return '{}'::jsonb; end if;
  c := h.was->'contact';
  if c is not null then update properties set owner_name = c->>'owner_name', phone = c->>'phone', owner2_name = c->>'owner2_name', phone2 = c->>'phone2', phone3 = c->>'phone3', owner_email = c->>'owner_email',
    contact_as_of = (c->>'contact_as_of')::date, contact_locked = coalesce((c->>'contact_locked')::boolean, false), updated_at = now() where id = p_pid and phone is null and owner_name is null; end if;
  if h.left_at > now() - interval '1 day' then update reminders set cancelled_at = null where id in (select x::bigint from jsonb_array_elements_text(coalesce(h.was->'reminders','[]'::jsonb)) x); end if;
  delete from home_people where id = h.id;
  return h.was;
end $$;

-- a person's address decides their home
create or replace function public.leads_link_property() returns trigger language plpgsql security definer set search_path to 'public', 'extensions' as $function$
declare pid bigint; a text; sb text; cur pipeline; ho leads; w jsonb; moved boolean := false; at_home text; at_sub text;
begin
  if coalesce(new.address,'') <> '' and coalesce(trim(new.suburb),'') = '' then
    a := trim(regexp_replace(new.address, ',?\s+NSW\s*\d{4}\s*$', '', 'i'));
    a := trim(regexp_replace(a, ',?\s+\d{4}\s*$', ''));
    select s into sb from (select distinct suburb s from properties where suburb is not null) x
      where lower(a) like '% ' || lower(s) or lower(a) like '%,' || lower(s) order by length(s) desc limit 1;
    if sb is not null then
      new.address := trim(trailing ',' from trim(left(a, length(a) - length(sb))));
      new.suburb := sb;
    end if;
  end if;
  if coalesce(new.address,'') ~ '\d' then
    begin pid := match_lead_property(regexp_replace(new.address, ',?\s+NSW\s*\d{4}\s*$', '', 'i'), new.suburb); exception when others then pid := null; end;
  end if;
  -- moved: the address is another home, and nothing is still being sold at the old one
  if tg_op = 'UPDATE' and new.property_id is not null and new.property_id is not distinct from old.property_id and new.address ~ '\d' and coalesce(trim(new.suburb),'') <> '' and pid is distinct from new.property_id then
    select concat_ws(' ', coalesce(nullif(p.unit,'') || '/', '') || p.house_number, p.street), p.suburb into at_home, at_sub from properties p where p.id = new.property_id;
    if not coalesce(same_place(new.address, new.suburb, at_home, at_sub), false)
       and not exists (select 1 from pipeline q where q.property_id = new.property_id and q.stage in ('appraisal','listed') and coalesce(q.lead_id, new.id) = new.id) then
      perform leave_home(new.id, new.property_id, 'moved', old.name, old.phone, old.expect_price, new.agency_id);
      if new.expect_price is not distinct from old.expect_price then new.expect_price := null; end if;   -- their price was for the old home
      new.property_id := null; moved := true;
    end if;
  end if;
  if new.property_id is null and pid is not null then
    select * into cur from pipeline where property_id = pid;
    if cur.property_id is null or not (cur.stage in ('appraisal','listed') or cur.lead_id is null or (cur.lead_id = new.id and cur.stage = 'sold')) then
      select * into ho from leads o where o.property_id = pid and o.id is distinct from new.id;
      -- someone else is on this home, but it has sold since they were added: they have gone
      if ho.id is not null and ho.created_at < now() - interval '1 day' and not exists (select 1 from all_phones(ho.phone) x where x in (select all_phones(new.phone)))
         and exists (select 1 from sales s where s.property_id = pid and s.contract_date > (ho.created_at at time zone 'Australia/Sydney')::date) then
        perform leave_home(ho.id, pid, 'moved', ho.name, ho.phone, ho.expect_price, ho.agency_id);
        update leads set property_id = null, expect_price = null where id = ho.id; ho := null;
      end if;
      if ho.id is null then
        new.property_id := pid; w := back_home(new.id, pid);
        if w ? 'expect_price' and new.expect_price is null then new.expect_price := (w->>'expect_price')::numeric; end if;
        -- they bought it: the home's own name and number are theirs now, unless it already has newer ones
        if norm_phone(first_phone(new.phone)) is not null and (new.status = 'Purchased' or cur.stage = 'sold') and not exists (select 1 from do_not_call d where d.phone = norm_phone(first_phone(new.phone))) then
          update properties p set owner_name = new.name, phone = norm_phone(first_phone(new.phone)), owner2_name = null, phone2 = null, phone3 = null, owner_email = null,
            contact_as_of = (now() at time zone 'Australia/Sydney')::date, contact_locked = true, updated_at = now()
          where p.id = pid and (p.phone is null or exists (select 1 from sales s where s.property_id = pid and s.contract_date > coalesce(p.contact_as_of, '1900-01-01')));
        end if;
      end if;
    end if;
  end if;
  if new.phone is not null then new.phone := coalesce(norm_phones(new.phone), new.phone); end if;
  return new;
end $function$;

-- whose deal it is; and a new owner's deal never writes over the last owner's
create or replace function public.pipeline_whose() returns trigger language plpgsql security definer set search_path to 'public', 'extensions' as $$
declare l bigint;
begin
  select id into l from leads where property_id = new.property_id;
  if tg_op = 'UPDATE' then
    if new.stage in ('appraisal','listed') and new.stage is distinct from old.stage and old.lead_id is not null and l is not null and l <> old.lead_id then
      insert into home_people(lead_id, property_id, name, why, deal, agency_id, left_at) select old.lead_id, old.property_id, (select name from leads where id = old.lead_id), 'sold', to_jsonb(old), old.agency_id, coalesce(old.sold_at, old.updated_at, now())
        where not exists (select 1 from home_people h where h.property_id = old.property_id and h.lead_id = old.lead_id and h.deal is null);
      update home_people set deal = to_jsonb(old) where property_id = old.property_id and lead_id = old.lead_id and deal is null;
      new.lead_id := l; new.appraisal_at := now(); new.listed_at := case when new.stage = 'listed' then now() end; new.sold_at := null; new.lost_at := null; new.withdrawn_at := null; new.listed_other_at := null;
      new.appt_at := null; new.appr_low := null; new.appr_high := null; new.rivals := null; new.decide_by := null; new.appraised_on := null; new.fu_step := 0; new.no_decision_at := null; new.sold_price := null; new.sold_on := null;
      if new.notes is not distinct from old.notes then new.notes := null; end if;
    end if;
  end if;
  if new.lead_id is null then new.lead_id := l; end if;
  return new;
end $$;
drop trigger if exists pipeline_whose on public.pipeline;
create trigger pipeline_whose before insert or update on public.pipeline for each row execute function pipeline_whose();

create or replace function public.pipeline_sync_lead() returns trigger language plpgsql security definer set search_path to 'public', 'extensions' as $function$
declare deal constant text[] := array['Appraisal Booked', 'Appraisal', 'Listed', 'Sold', 'Listed Elsewhere']; done boolean; st text; l leads; pr properties; w jsonb;
begin
  if tg_op = 'DELETE' then
    update leads set status = 'Lead', updated_at = now() where (id = old.lead_id or (old.lead_id is null and property_id = old.property_id)) and status = any(deal);
    return old;
  end if;
  if tg_op = 'UPDATE' and old.stage is not distinct from new.stage and old.appraised_on is not distinct from new.appraised_on
     and old.appr_low is not distinct from new.appr_low then return new; end if;
  if new.stage = 'appraisal' then
    done := new.appraised_on is not null or new.appr_low is not null;
    update leads set status = case when done then 'Appraisal' else 'Appraisal Booked' end, updated_at = now()
    where (id = new.lead_id or (new.lead_id is null and property_id = new.property_id)) and coalesce(status, 'Lead') <> 'Do Not Contact'
      and (coalesce(status, 'Lead') not in ('Appraisal Booked', 'Appraisal') or (done and status = 'Appraisal Booked'));
  elsif new.stage in ('listed', 'sold', 'listed_other') then
    st := case new.stage when 'listed' then 'Listed' when 'sold' then 'Sold' else 'Listed Elsewhere' end;
    update leads set status = st, updated_at = now()
    where (id = new.lead_id or (new.lead_id is null and property_id = new.property_id)) and coalesce(status, 'Lead') <> 'Do Not Contact' and status is distinct from st;
  else
    update leads set status = 'Not Ready', updated_at = now() where (id = new.lead_id or (new.lead_id is null and property_id = new.property_id)) and status = any(deal);
  end if;
  if new.stage = 'sold' and (tg_op = 'INSERT' or old.stage is distinct from 'sold') then
    select * into l from leads where id = new.lead_id and property_id = new.property_id;
    if l.id is not null then
      perform leave_home(l.id, new.property_id, 'sold', l.name, l.phone, l.expect_price, l.agency_id);
      update leads set property_id = null, expect_price = null where id = l.id;
      update leads set address = address where id = l.id;   -- already living somewhere new? the home follows the address
    end if;
    -- and whoever bought it, if we know them, is on it now
    select * into pr from properties where id = new.property_id;
    update leads x set address = x.address where x.property_id is null and x.id is distinct from new.lead_id and lower(trim(x.suburb)) = lower(pr.suburb)
      and same_place(x.address, x.suburb, concat_ws(' ', coalesce(nullif(pr.unit,'') || '/', '') || pr.house_number, pr.street), pr.suburb);
  elsif tg_op = 'UPDATE' and old.stage = 'sold' and new.stage <> 'sold' and new.lead_id is not distinct from old.lead_id and new.lead_id is not null
        and exists (select 1 from leads where id = new.lead_id and (property_id is null or property_id = new.property_id)) and not exists (select 1 from leads where property_id = new.property_id and id <> new.lead_id) then
    w := back_home(new.lead_id, new.property_id);   -- the sale was undone
    update leads set property_id = new.property_id, expect_price = coalesce(expect_price, (w->>'expect_price')::numeric) where id = new.lead_id;
  elsif tg_op = 'UPDATE' and old.stage in ('appraisal','listed') and new.stage not in ('appraisal','listed','sold') then
    update leads set address = address where id = new.lead_id and property_id = new.property_id;   -- moved while it was still open
  end if;
  return new;
end $function$;

-- a deal with no name on it gets its person once they are linked
create or replace function public.leads_own_deal() returns trigger language plpgsql security definer set search_path to 'public' as $$
begin
  if new.property_id is not null then update pipeline set lead_id = new.id where property_id = new.property_id and lead_id is null; end if;
  return null;
end $$;
drop trigger if exists leads_own_deal on public.leads;
create trigger leads_own_deal after insert or update of property_id on public.leads for each row execute function leads_own_deal();
create or replace function public.home_people_forget() returns trigger language plpgsql security definer set search_path to 'public' as $$
begin update home_people set name = null, was = was - 'contact' where lead_id = old.id; return old; end $$;
drop trigger if exists home_people_forget on public.leads;
create trigger home_people_forget after delete on public.leads for each row execute function home_people_forget();

-- history: a slip put right within ten minutes leaves no trace
create or replace function public.lead_history() returns trigger language plpgsql security definer set search_path to 'public', 'extensions' as $$
declare n lead_notes; fr text; f text := concat_ws(', ', trim(old.address), nullif(trim(old.suburb), '')); t text := concat_ws(', ', trim(new.address), nullif(trim(new.suburb), ''));
begin
  begin
    if coalesce(old.address, '') ~ '\d' and coalesce(new.address, '') ~ '\d' and not coalesce(same_place(old.address, old.suburb, new.address, new.suburb), false) then
      select * into n from lead_notes where lead_id = new.id and body like 'Moved from %' and created_at > now() - interval '10 minutes' and created_at < now() order by created_at desc limit 1;
      if n.id is not null then fr := (regexp_match(n.body, '^Moved from (.*) to .*$'))[1]; delete from lead_notes where id = n.id; f := coalesce(fr, f); end if;
      if not coalesce(same_place(split_part(f, ', ', 1), nullif(split_part(f, ', ', 2), ''), new.address, new.suburb), false) then
        insert into lead_notes(lead_id, body, agency_id) values (new.id, 'Moved from ' || f || ' to ' || t, new.agency_id); end if;
    end if;
    if new.status is distinct from old.status and (new.status in ('Purchased', 'Not Ready', 'Do Not Contact') or (new.status = 'Lead' and old.status in ('Purchased', 'Not Ready', 'Do Not Contact'))) then
      insert into lead_notes(lead_id, body, agency_id) values (new.id, 'Status: ' || case new.status when 'Not Ready' then 'Not ready' when 'Do Not Contact' then 'Do not contact' when 'Lead' then 'Back to a lead' else new.status end, new.agency_id); end if;
  exception when others then raise warning 'lead history: %', sqlerrm; end;
  return null;
end $$;

-- everything else that found a person through the house
do $m$ declare d text; n text;
begin
  -- a status that hasn't changed never makes a deal on the new home; the home is found before one is made
  d := pg_get_functiondef('public.leads_sync_pipeline()'::regprocedure);
  n := replace(d, 'old.property_id is not distinct from new.property_id then return new; end if;', 'old.property_id is not distinct from new.property_id then return new; end if;
  if tg_op = ''UPDATE'' and old.status is not distinct from new.status and old.property_id is not null then return new; end if;   -- 30 Dec: they moved, their deal did not
  if tg_op = ''UPDATE'' and old.status is not distinct from new.status and exists (select 1 from pipeline where lead_id = new.id and property_id is distinct from new.property_id) then return new; end if;');
  n := replace(n, 'pid := upsert_property(jsonb_build_object(''house_number''', 'begin pid := match_lead_property(new.address, new.suburb); exception when others then pid := null; end;
    if pid is null then pid := upsert_property(jsonb_build_object(''house_number''');
  n := replace(n, '''phone'', first_phone(new.phone)));', '''phone'', first_phone(new.phone))); end if;');
  if n = d or n !~ 'pid is null then pid := upsert' or n !~ 'new.phone\)\)\); end if' then raise exception 'leads_sync_pipeline'; end if; execute n;

  d := pg_get_functiondef('public.get_pipeline()'::regprocedure);
  n := replace(d, 'from leads l where l.property_id = p.id order by', 'from leads l where l.id = pl.lead_id or (pl.lead_id is null and l.property_id = p.id) order by');
  if n = d then raise exception 'get_pipeline'; end if;
  n := replace(n, 'select pl.*, p.owner_name, p.phone, p.owner2_name, p.phone2,', 'select pl.*, case when pl.lead_id is null or p.phone is null or ld.id is null or is_owner_of(ld.name, ld.phone, p) then p.owner_name end owner_name, case when pl.lead_id is null or ld.id is null or is_owner_of(ld.name, ld.phone, p) then p.phone end phone, case when pl.lead_id is null or ld.id is null or is_owner_of(ld.name, ld.phone, p) then p.owner2_name end owner2_name, case when pl.lead_id is null or ld.id is null or is_owner_of(ld.name, ld.phone, p) then p.phone2 end phone2,');
  n := replace(n, '(select max(c.created_at) from calls c where c.property_id = pl.property_id) last_call', '(select max(c.created_at) from calls c where c.property_id = pl.property_id and c.created_at <= coalesce((select max(h.left_at) from home_people h where h.property_id = pl.property_id and h.lead_id = pl.lead_id), ''infinity'')) last_call');
  n := replace(n, 'ld.id lead_id, ', '');   -- pl.lead_id is already there; the person may have been deleted
  execute n;

  d := pg_get_functiondef('public.get_leads()'::regprocedure);
  n := replace(d, '(select pl.stage from pipeline pl where pl.property_id = l.property_id) pipe_stage', '(select pl.stage from pipeline pl where pl.lead_id = l.id or (pl.lead_id is null and pl.property_id = l.property_id) order by (pl.property_id = l.property_id) desc nulls last, pl.updated_at desc limit 1) pipe_stage,
           (select json_agg(json_build_object(''property_id'', h.property_id, ''address'', concat_ws('' '', coalesce(nullif(p.unit,'''') || ''/'', '''') || p.house_number, p.street), ''suburb'', p.suburb, ''left_at'', h.left_at, ''why'', h.why,
               ''deal'', coalesce(h.deal, (select to_jsonb(q) from pipeline q where q.property_id = h.property_id and q.lead_id = l.id)),
               ''calls'', (select json_agg(json_build_object(''id'', c.id, ''at'', c.created_at, ''outcome'', c.outcome, ''notes'', c.notes) order by c.created_at desc) from calls c where c.property_id = h.property_id and c.created_at <= h.left_at
                  and c.created_at > coalesce((select max(h2.left_at) from home_people h2 where h2.property_id = h.property_id and h2.lead_id <> l.id and h2.left_at < h.left_at), ''-infinity''))) order by h.left_at desc)
             from home_people h join properties p on p.id = h.property_id where h.lead_id = l.id) homes');
  if n = d then raise exception 'get_leads'; end if; execute n;

  d := pg_get_functiondef('public.home_row(bigint)'::regprocedure);
  n := replace(d, 'pf.extra, pv.value value_est', '(select json_agg(json_build_object(''lead_id'', h.lead_id, ''name'', h.name, ''owner'', h.owner, ''left_at'', h.left_at) order by h.left_at desc) from home_people h where h.property_id = p.id) prev,
      pf.extra, pv.value value_est');
  if n = d then raise exception 'home_row'; end if; execute n;
  d := pg_get_functiondef('public.get_list(text)'::regprocedure);
  n := replace(d, 'cn.notes crm_notes, pf.extra', '(select json_agg(json_build_object(''lead_id'', h.lead_id, ''name'', h.name, ''owner'', h.owner, ''left_at'', h.left_at) order by h.left_at desc) from home_people h where h.property_id = p.id) prev, cn.notes crm_notes, pf.extra');
  if n = d then raise exception 'get_list'; end if; execute n;

  -- a call back the last owner asked for is not the new owner's
  d := pg_get_functiondef('public.get_callbacks()'::regprocedure);
  n := replace(d, 'where lc.outcome = ''call_back'' and lc.callback_at is not null', 'where lc.outcome = ''call_back'' and lc.callback_at is not null and not exists (select 1 from home_people h where h.property_id = lc.property_id and h.left_at > lc.created_at)');
  if n = d then raise exception 'get_callbacks'; end if; execute n;

  -- the last owner's deal notes stay with them
  d := pg_get_functiondef('public.carry_lead(bigint)'::regprocedure);
  n := replace(d, 'from pipeline p join leads l on l.property_id = p.property_id where', 'from pipeline p join leads l on (l.id = p.lead_id or (p.lead_id is null and l.property_id = p.property_id)) where');
  if n = d then raise exception 'carry_lead'; end if; execute n;
  d := pg_get_functiondef('public.carry_trg()'::regprocedure);
  n := replace(d, 'select id from leads where property_id = new.property_id loop', 'select id from leads where id = new.lead_id or (new.lead_id is null and property_id = new.property_id) loop');
  if n = d then raise exception 'carry_trg'; end if; execute n;

  -- deleting a deal deletes its own person, never the people living there now
  d := pg_get_functiondef('public.delete_pipeline(bigint,boolean)'::regprocedure);
  n := replace(d, 'select * from leads where property_id = p_property_id loop', 'select * from leads where id = pl.lead_id or (pl.lead_id is null and property_id = p_property_id) loop');
  if n = d then raise exception 'delete_pipeline'; end if; execute n;

  d := pg_get_functiondef('public.merge_leads(bigint,bigint)'::regprocedure);
  n := replace(d, 'update referrals set lead_id = k.id where lead_id = d.id;', 'update referrals set lead_id = k.id where lead_id = d.id; update pipeline set lead_id = k.id where lead_id = d.id; update home_people set lead_id = k.id where lead_id = d.id;');
  if n = d then raise exception 'merge_leads'; end if; execute n;

  d := pg_get_functiondef('public.data_check()'::regprocedure);
  n := replace(d, 'from leads l left join pipeline p on p.property_id = l.property_id', 'from leads l left join lateral (select q.* from pipeline q where q.lead_id = l.id or (q.lead_id is null and q.property_id = l.property_id) order by (q.property_id = l.property_id) desc nulls last, q.updated_at desc limit 1) p on true');
  if n = d then raise exception 'data_check'; end if; execute n;

  -- adding a deal by hand on a home we sold before is a new deal: the old one is kept with its owner
  d := pg_get_functiondef('public.add_pipeline(jsonb)'::regprocedure);
  n := replace(d, '  insert into pipeline(property_id, stage, source', '  if exists (select 1 from pipeline where property_id = pid and stage = ''sold'' and lead_id is not null) then
    update home_people h set deal = to_jsonb(q) from pipeline q where q.property_id = pid and h.property_id = pid and h.lead_id = q.lead_id and h.deal is null;
    insert into home_people(lead_id, property_id, why, deal, agency_id, left_at) select q.lead_id, pid, ''sold'', to_jsonb(q), q.agency_id, coalesce(q.sold_at, now()) from pipeline q where q.property_id = pid and not exists (select 1 from home_people h where h.property_id = pid and h.lead_id = q.lead_id);
    update pipeline set lead_id = 0 where property_id = pid; delete from pipeline where property_id = pid;   -- 0 so nobody's status changes with it
  end if;
  insert into pipeline(property_id, stage, source');
  if n = d then raise exception 'add_pipeline'; end if; execute n;

  -- Stats keep counting a sale after the same home sells again
  execute 'create or replace view public.deals_all with (security_invoker = true) as select property_id, stage, appraisal_at, listed_at, sold_at from pipeline
    union all select (deal->>''property_id'')::bigint, deal->>''stage'', (deal->>''appraisal_at'')::timestamptz, (deal->>''listed_at'')::timestamptz, (deal->>''sold_at'')::timestamptz from home_people where deal is not null';
  revoke all on public.deals_all from anon, authenticated;
  d := pg_get_functiondef('public.stats_extra(date,date)'::regprocedure);
  n := replace(replace(d, 'between p_from and p_to)) from pipeline)', 'between p_from and p_to)) from deals_all)'), '(select count(*) from pipeline where', '(select count(*) from deals_all where');
  if n = d then raise exception 'stats_extra'; end if; execute n;
  d := pg_get_functiondef('public.stats_base(date,date)'::regprocedure);
  n := replace(d, 'from pipeline pl join properties p on p.id = pl.property_id', 'from deals_all pl join properties p on p.id = pl.property_id');
  if n = d then raise exception 'stats_base'; end if; execute n;
end $m$;

do $p$ declare f text; begin
  for f in select p.oid::regprocedure::text from pg_proc p join pg_namespace n on n.oid = p.pronamespace where n.nspname = 'public' and p.proname in ('is_owner_of','leave_home','back_home','leads_link_property','pipeline_whose','pipeline_sync_lead','leads_own_deal','home_people_forget','lead_history','same_place') loop
    execute 'revoke all on function ' || f || ' from public, anon, authenticated'; execute 'grant execute on function ' || f || ' to service_role'; end loop; end $p$;

-- the people already in Prospect: name every deal, then let everyone who has sold go, dated from the sale
update public.pipeline pl set lead_id = l.id from public.leads l where l.property_id = pl.property_id and pl.lead_id is null;
do $b$ declare r record; begin
  for r in select l.*, coalesce(pl.sold_on::timestamptz, pl.sold_at, now()) at from public.leads l join public.pipeline pl on pl.property_id = l.property_id and pl.lead_id = l.id where pl.stage = 'sold' loop
    perform public.leave_home(r.id, r.property_id, 'sold', r.name, r.phone, r.expect_price, r.agency_id, r.at);
    update public.leads set property_id = null, expect_price = null where id = r.id; end loop;
  for r in select pl.lead_id id from public.pipeline pl where pl.stage = 'sold' and pl.lead_id is not null loop
    update public.leads set address = address where id = r.id; end loop; end $b$;

