-- 29 Dec 2026 (Hayden). 1) What a home sold for and when, typed by hand: it wins over Dignam's list and the government's record.
alter table public.pipeline add column if not exists sold_price numeric, add column if not exists sold_on date;

-- 2) Nothing is left behind when someone becomes a lead or moves along the pipeline.
-- What an open home or neighbour list knows about a person (CRM notes, wants, email, call results, typed notes) and a deal's own
-- notes are added to their lead. Only ever adds; a note deleted from the lead is not put back. Never stops a save if it fails.
create table if not exists public.lead_carried (
  lead_id bigint not null references public.leads(id) on delete cascade, src text not null, note_id bigint, body text,
  at timestamptz not null default now(), primary key (lead_id, src));
alter table public.lead_carried enable row level security;
revoke all on public.lead_carried from anon, authenticated;

create or replace function public.same_person(a text, b text) returns boolean language sql immutable set search_path to 'public' as $$
  with w as (select unnest(array['mrs','miss','status','active','last','notes','contact','report','primary','for','sale','the','and','person']) x),
  n as (select lower(m[1]) x from regexp_matches(coalesce(a,''), '([[:alpha:]'']{3,})', 'g') m except select x from w),
  o as (select lower(m[1]) x from regexp_matches(coalesce(b,''), '([[:alpha:]'']{3,})', 'g') m except select x from w)
  select not exists (select 1 from n) or not exists (select 1 from o) or exists (select 1 from n join o using (x)) $$;

create or replace function public.carry_note(p_lead bigint, p_src text, p_body text, p_at timestamptz, p_any boolean default false) returns void
language plpgsql security definer set search_path to 'public' as $$
declare nid bigint; b text := left(trim(coalesce(p_body,'')), 4000);
begin
  if b = '' or exists (select 1 from lead_carried where lead_id = p_lead and src = p_src) then return; end if;
  if not exists (select 1 from lead_notes n where n.lead_id = p_lead and lower(trim(n.body)) = lower(b)
      and (p_any or (n.created_at at time zone 'Australia/Sydney')::date = (p_at at time zone 'Australia/Sydney')::date)) then
    insert into lead_notes(lead_id, body, created_at, agency_id) select p_lead, b, p_at, l.agency_id from leads l where l.id = p_lead returning id into nid;
  end if;
  insert into lead_carried(lead_id, src, note_id, body) values (p_lead, p_src, nid, b) on conflict do nothing;
end $$;

create or replace function public.carry_contact(p_lead bigint, p_contact bigint) returns void
language plpgsql security definer set search_path to 'public' as $$
declare l leads; c enquiry_contacts; ti text; ln text; m text[]; k text; w text[]; buys text[]; nb jsonb; ty text; subs jsonb;
begin
  select * into l from leads where id = p_lead; select * into c from enquiry_contacts where id = p_contact;
  if l.id is null or c.id is null then return; end if;
  k := 'e' || c.id || ':';
  select regexp_replace(coalesce(t.address || ', ' || t.suburb, e.title), '(\d):(\d)', '\1/\2', 'g') into ti from enquiry_lists e left join listings t on t.id = e.listing_id where e.id = c.list_id;
  if ti is not null and ti !~* '^neighbours' then
    if c.enquired_on is not null then perform carry_note(l.id, k || 'list', 'Enquired on ' || ti, (c.enquired_on + time '12:00') at time zone 'Australia/Sydney', true);
    else perform carry_note(l.id, k || 'list', 'On the open home list for ' || ti, c.created_at, true); end if;
  end if;
  if nullif(trim(c.email), '') is not null then perform carry_note(l.id, k || 'email', 'Email: ' || trim(c.email), c.created_at, true); end if;
  for ln in select trim(x) from regexp_split_to_table(coalesce(c.crm_note, ''), E'\n') x where trim(x) <> '' loop
    if ln ~* '^wants:' then
      buys := array(select x from regexp_split_to_table(regexp_replace(ln, '^wants:\s*', '', 'i'), '\s*;\s*(?=(?:Buy|Rent)\s)') x where x <> '');
      if cardinality(buys) = 1 and coalesce(l.lead_type, '') like 'Buyer%' and coalesce(l.buy, '{}'::jsonb) - 'no' = '{}'::jsonb then
        w := regexp_match(buys[1], '^Buy (House|Unit|Apartment|Townhouse|Villa|Land) in ([^$;]+?) \$([\d,]+) to \$([\d,]+)(?: Bed: (\d+)\+?)?(?: \|)?(?: Bath: (\d+)\+?)?(?: \|)?(?: Park: (\d+)\+?)?$');
        if w is not null then
          ty := case w[1] when 'Unit' then 'Apartment' else w[1] end;
          select jsonb_agg(trim(x)) into subs from regexp_split_to_table(w[2], ',') x;
          nb := jsonb_strip_nulls(jsonb_build_object('types', jsonb_build_array(ty), 'suburbs', subs, 'min', replace(w[3], ',', '')::numeric, 'max', replace(w[4], ',', '')::numeric,
                'beds', w[5]::int, 'baths', w[6]::int, 'cars', w[7]::int));
          if not exists (select 1 from lead_carried where lead_id = l.id and src = k || 'wants') then
            update leads set buy = coalesce(buy, '{}'::jsonb) || nb where id = l.id;
            insert into lead_carried(lead_id, src, body) values (l.id, k || 'wants', ln) on conflict do nothing;
          end if;
          continue;
        end if;
      end if;
      perform carry_note(l.id, k || 'wants', 'Wants to:' || E'\n' || array_to_string(buys, E'\n'), c.created_at, true);
      continue;
    end if;
    if ln ~* '^neighbour at ' then   -- how they got on a neighbour list: only worth keeping when it isn't the address already shown
      m := regexp_match(ln, '^neighbour at\s+(\S+)\s+(\S+)', 'i');
      if coalesce(l.address, '') <> '' and (m is null or lower(l.address) like lower(m[1] || ' ' || m[2]) || '%' or m[1] !~ '\d') then continue; end if;
    end if;
    m := regexp_match(ln, '^(\d{1,2} (?:Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec) \d{4}):\s*(.*)$');
    if m is not null then perform carry_note(l.id, k || md5(ln), m[2], (to_date(m[1], 'DD Mon YYYY') + time '12:00') at time zone 'Australia/Sydney');
    else perform carry_note(l.id, k || md5(ln), ln, c.created_at, true); end if;
  end loop;
  if c.outcome is not null then
    perform carry_note(l.id, k || 'call:' || (coalesce(c.outcome_at, c.created_at) at time zone 'Australia/Sydney')::date || ':' || c.outcome,
      case c.outcome when 'no_answer' then 'No answer. Open home call' || case when c.attempts > 1 then ', ' || c.attempts || ' tries' else '' end
        else 'Open home call: ' || case c.outcome when 'coming' then 'Coming' when 'maybe' then 'Maybe' when 'not_coming' then 'Can''t make it' when 'not_looking' then 'Not looking now'
          when 'bought' then 'Bought elsewhere' when 'wrong_number' then 'Wrong number' when 'do_not_call' then 'Do not call' else c.outcome end end, coalesce(c.outcome_at, c.created_at));
  end if;
  if nullif(trim(c.note), '') is not null then perform carry_note(l.id, k || 'note:' || md5(trim(c.note)), c.note, coalesce(c.outcome_at, now()), true); end if;
end $$;

create or replace function public.carry_lead(p_lead bigint) returns void language plpgsql security definer set search_path to 'public' as $$
declare r record;
begin
  for r in select c.id from leads l join enquiry_contacts c on c.agency_id = l.agency_id and (c.lead_id = l.id or (c.phone in (select all_phones(l.phone)) and same_person(c.name, l.name))) where l.id = p_lead order by c.id loop
    perform carry_contact(p_lead, r.id); end loop;
  for r in select p.* from pipeline p join leads l on l.property_id = p.property_id where l.id = p_lead and nullif(trim(p.notes), '') is not null loop
    perform carry_note(p_lead, 'p' || r.property_id || ':' || md5(trim(r.notes)), r.notes, coalesce(r.sold_at, r.listed_at, r.appraisal_at, r.updated_at, now()), true); end loop;
end $$;

create or replace function public.carry_trg() returns trigger language plpgsql security definer set search_path to 'public' as $$
declare r record;
begin
  begin
    if tg_table_name = 'leads' then perform carry_lead(new.id);
    elsif tg_table_name = 'pipeline' then
      if nullif(trim(new.notes), '') is not null then
        for r in select id from leads where property_id = new.property_id loop perform carry_note(r.id, 'p' || new.property_id || ':' || md5(trim(new.notes)), new.notes, now(), true); end loop; end if;
    else
      if tg_op = 'UPDATE' then if old.outcome is not null and new.outcome is null then   -- a result cleared by mistake goes from the lead too, unless someone has edited it
        delete from lead_notes n using lead_carried k where k.note_id = n.id and n.body = k.body and k.src = 'e' || new.id || ':call:' || (old.outcome_at at time zone 'Australia/Sydney')::date || ':' || old.outcome;
        delete from lead_carried where src = 'e' || new.id || ':call:' || (old.outcome_at at time zone 'Australia/Sydney')::date || ':' || old.outcome;
      end if; end if;
      for r in select l.id from leads l where l.agency_id = new.agency_id and (l.id = new.lead_id or (new.phone is not null and regexp_replace(l.phone, '\D', '', 'g') like '%' || new.phone || '%' and same_person(new.name, l.name))) loop
        perform carry_contact(r.id, new.id); end loop;
    end if;
  exception when others then raise warning 'carry to lead: %', sqlerrm; end;
  return null;
end $$;
drop trigger if exists carry_leads on public.leads;
create trigger carry_leads after insert or update of phone, property_id on public.leads for each row execute function carry_trg();
drop trigger if exists carry_contacts on public.enquiry_contacts;
create trigger carry_contacts after insert or update of lead_id, crm_note, note, outcome, email on public.enquiry_contacts for each row execute function carry_trg();
drop trigger if exists carry_pipeline on public.pipeline;
create trigger carry_pipeline after insert or update of notes on public.pipeline for each row execute function carry_trg();

-- the app also saves the note typed on the call, and the bin puts back a lead's own notes: the same words are not kept twice
create or replace function public.lead_note_once() returns trigger language plpgsql security definer set search_path to 'public' as $$
begin
  if exists (select 1 from lead_carried k join lead_notes n on n.id = k.note_id where k.lead_id = new.lead_id and k.at > now() - interval '1 minute' and lower(trim(n.body)) = lower(trim(new.body))
      and (n.created_at::date = new.created_at::date or (k.at < now() and new.created_at > now() - interval '1 minute'))) then return null; end if;
  return new;
end $$;
drop trigger if exists lead_note_once on public.lead_notes;
create trigger lead_note_once before insert on public.lead_notes for each row execute function lead_note_once();

-- 3) a home with two owners: the lead gets both names and both numbers
create or replace function public.lead_from_property(p_id bigint, p_status text default 'Lead'::text) returns bigint
language plpgsql security definer set search_path to 'public', 'extensions' as $function$
declare lid bigint; pr properties; nm text; ph text;
begin
  select * into pr from properties where id = p_id; if pr.id is null then return null; end if;
  select id into lid from leads where property_id = p_id;
  if lid is null then
    nm := case when nullif(trim(pr.owner2_name), '') is null or pr.owner2_name ~* 'number' or position(lower(trim(pr.owner2_name)) in lower(coalesce(pr.owner_name, ''))) > 0 then pr.owner_name else concat_ws(' & ', nullif(trim(pr.owner_name), ''), trim(pr.owner2_name)) end;
    ph := case when nullif(trim(pr.phone2), '') is null or pr.phone2 is not distinct from pr.phone or exists (select 1 from do_not_call d where d.phone = pr.phone2) then pr.phone else concat_ws(', ', nullif(trim(pr.phone), ''), trim(pr.phone2)) end;
    if phone_problem(ph) is not null then ph := pr.phone; end if;
    insert into leads(property_id, name, phone, address, suburb, source, temperature, status, follow_up, last_contact, lead_type)
    values (p_id, nm, ph, concat_ws(' ', coalesce(nullif(pr.unit,'') || '/', '') || coalesce(pr.house_number,''), pr.street), pr.suburb, 'Cold Call', 'Warm', p_status,
            (now() at time zone 'Australia/Sydney')::date + 3, (now() at time zone 'Australia/Sydney')::date, 'Potential Vendor')
    returning id into lid;
  else
    update leads set status = case when p_status not in ('Lead','Active') then p_status else status end, last_contact = (now() at time zone 'Australia/Sydney')::date, updated_at = now() where id = lid;
  end if;
  return lid;
end $function$;
revoke all on function public.carry_note(bigint, text, text, timestamptz, boolean), public.carry_contact(bigint, bigint), public.carry_lead(bigint), public.carry_trg(), public.lead_note_once() from public, anon, authenticated;
grant execute on function public.carry_note(bigint, text, text, timestamptz, boolean), public.carry_contact(bigint, bigint), public.carry_lead(bigint) to service_role;
