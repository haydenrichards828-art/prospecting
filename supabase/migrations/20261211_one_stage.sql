-- One stage (11 Dec 2026). A person's stage and the deal on their home can no longer disagree.
--
-- Why they disagreed:
--  1. The 13 Nov spreadsheet import copied stages (Appraisal, Appraisal booked) but the sync skipped imports, so no deal was made.
--  2. "Appraisal booked" was treated as "back to prospecting" and closed the appraisal as lost. From 9 Dec, booking an
--     appraisal from the lead panel set that status, so a booked appraisal dropped straight into Lost.
--  3. Marking a deal lost or withdrawn on the board never touched the person, who stayed on Appraisal or Listed.
--  4. Undoing a call outcome deleted the deal and left the person on Appraisal.
--  5. Going back to Lead overwrote any deal as lost, sold ones included, and moving a person also overwrote the deal's source.
--
-- The rule now, kept by the two triggers below:
--  deal at appraisal  -> person Appraisal booked, or Appraisal done once a result is recorded
--  deal listed / sold / with another agency -> person Listed / Sold / Listed elsewhere
--  deal lost or withdrawn, or deleted -> a person still on a deal stage goes to Not ready (Lead if the deal was deleted)
--  person set to a deal stage -> the deal follows (a person with no home and no address is refused)
--  person set to Lead or Not ready -> an open deal closes (appraisal to lost, listing to withdrawn); sold stays as history
-- Do not contact is never changed automatically. data_check flags any disagreement every night.

create or replace function public.leads_sync_pipeline()
 returns trigger language plpgsql security definer set search_path to 'public', 'extensions'
as $function$
declare st text; pid bigint; cur text; imp boolean := tg_op = 'INSERT' and coalesce(new.imported, false); rebook boolean;
begin
  if tg_op = 'UPDATE' and old.status is not distinct from new.status and old.property_id is not distinct from new.property_id then return new; end if;
  if new.status = 'Do Not Contact' then
    if tg_op = 'INSERT' or old.status is distinct from new.status then
      insert into do_not_call(phone, reason) select x, 'Lead marked do not contact' from all_phones(new.phone) x on conflict do nothing;
    end if;
    return new;
  end if;
  st := case new.status when 'Appraisal Booked' then 'appraisal' when 'Appraisal' then 'appraisal' when 'Listed' then 'listed'
                        when 'Sold' then 'sold' when 'Listed Elsewhere' then 'listed_other' when 'Lead' then 'back' when 'Not Ready' then 'back' end;
  if st is null then return new; end if;
  pid := new.property_id;
  if st = 'back' then
    if pid is not null and not imp and (tg_op = 'INSERT' or old.status is distinct from new.status) then
      update pipeline set stage = case when stage = 'listed' then 'withdrawn' else 'lost' end,
        lost_at = case when stage = 'appraisal' then now() else lost_at end,
        withdrawn_at = case when stage = 'listed' then now() else withdrawn_at end, updated_at = now()
      where property_id = pid and stage in ('appraisal', 'listed');
    end if;
    return new;
  end if;
  if pid is null and coalesce(new.address, '') <> '' and not imp then
    pid := upsert_property(jsonb_build_object('house_number', split_part(trim(split_part(new.address, ',', 1)), ' ', 1),
             'street', regexp_replace(trim(split_part(new.address, ',', 1)), '^\S+\s+', ''),
             'suburb', coalesce(nullif(new.suburb, ''), nullif(trim(split_part(new.address, ',', 2)), '')), 'owner_name', new.name, 'phone', first_phone(new.phone)));
    if pid is not null then
      update leads set property_id = pid where id = new.id and property_id is null;   -- runs this again with the home linked
      return new;
    end if;
  end if;
  if pid is null then
    if tg_op = 'UPDATE' and old.status is distinct from new.status then raise exception 'Add their address first'; end if;
    return new;
  end if;
  select stage into cur from pipeline where property_id = pid;
  if cur = st then return new; end if;
  if imp and cur is not null then return new; end if;   -- an import never moves a deal already on the board
  -- booking again after a closed deal is a new appraisal: the old result and time are cleared
  rebook := new.status = 'Appraisal Booked' and cur in ('lost', 'withdrawn', 'listed_other', 'sold');
  insert into pipeline(property_id, stage, source, appraisal_at, listed_at, sold_at, listed_other_at, updated_at)
  values (pid, st, coalesce(lead_src_key(new.source), 'other'),
          case when st = 'appraisal' and not imp then now() end, case when st = 'listed' and not imp then now() end,
          case when st = 'sold' and not imp then now() end, case when st = 'listed_other' and not imp then now() end, now())
  on conflict (property_id) do update set stage = excluded.stage, updated_at = now(),
    appraisal_at = case when rebook then now() else coalesce(pipeline.appraisal_at, excluded.appraisal_at) end,
    appt_at = case when rebook then null else pipeline.appt_at end, appraised_on = case when rebook then null else pipeline.appraised_on end,
    appr_low = case when rebook then null else pipeline.appr_low end, appr_high = case when rebook then null else pipeline.appr_high end,
    rivals = case when rebook then null else pipeline.rivals end, decide_by = case when rebook then null else pipeline.decide_by end,
    fu_step = case when rebook then 0 else pipeline.fu_step end, listed_at = coalesce(pipeline.listed_at, excluded.listed_at),
    sold_at = coalesce(pipeline.sold_at, excluded.sold_at), listed_other_at = coalesce(excluded.listed_other_at, pipeline.listed_other_at);
  return new;
end $function$;

create or replace function public.pipeline_sync_lead()
 returns trigger language plpgsql security definer set search_path to 'public', 'extensions'
as $function$
declare deal constant text[] := array['Appraisal Booked', 'Appraisal', 'Listed', 'Sold', 'Listed Elsewhere']; done boolean; st text;
begin
  if tg_op = 'DELETE' then
    update leads set status = 'Lead', updated_at = now() where property_id = old.property_id and status = any(deal);
    return old;
  end if;
  if tg_op = 'UPDATE' and old.stage is not distinct from new.stage and old.appraised_on is not distinct from new.appraised_on
     and old.appr_low is not distinct from new.appr_low then return new; end if;
  if new.stage = 'appraisal' then
    done := new.appraised_on is not null or new.appr_low is not null;
    update leads set status = case when done then 'Appraisal' else 'Appraisal Booked' end, updated_at = now()
    where property_id = new.property_id and coalesce(status, 'Lead') <> 'Do Not Contact'
      and (coalesce(status, 'Lead') not in ('Appraisal Booked', 'Appraisal') or (done and status = 'Appraisal Booked'));
  elsif new.stage in ('listed', 'sold', 'listed_other') then
    st := case new.stage when 'listed' then 'Listed' when 'sold' then 'Sold' else 'Listed Elsewhere' end;
    update leads set status = st, updated_at = now()
    where property_id = new.property_id and coalesce(status, 'Lead') <> 'Do Not Contact' and status is distinct from st;
  else
    update leads set status = 'Not Ready', updated_at = now() where property_id = new.property_id and status = any(deal);
  end if;
  return new;
end $function$;

drop trigger if exists leads_sync on public.leads;
create trigger leads_sync after insert or update on public.leads for each row execute function public.leads_sync_pipeline();
drop trigger if exists pipeline_sync_lead on public.pipeline;
create trigger pipeline_sync_lead after insert or update or delete on public.pipeline for each row execute function public.pipeline_sync_lead();

-- The Leads list is the people whose stage is Lead or Not ready. Everyone on a deal stage is on the board instead.
do $$ declare src text := pg_get_functiondef('get_leads'::regproc); nsrc text;
begin
  nsrc := regexp_replace(src, '\(\(coalesce\(b\.status,''Lead''\) in \(''Lead'',''Appraisal Booked'',''Not Ready''\).*?\) is_open from base b',
    '(coalesce(b.status,''Lead'') in (''Lead'',''Not Ready'') or (b.status in (''Appraisal Booked'',''Appraisal'',''Listed'',''Sold'',''Listed Elsewhere'') and b.pipe_stage is null)) is_open from base b', 's');
  if nsrc = src then raise exception 'get_leads: open rule not found'; end if;
  execute nsrc;
end $$;

-- Nightly alarm
do $$ declare src text := pg_get_functiondef('data_check'::regproc); nsrc text;
begin
  nsrc := replace(src, $x$    union all select 'Sales where one price covers several homes'$x$,
$x$    union all select 'A person''s stage and their deal disagree', 'fix', 'the same person shows a different stage on different screens',
           (select jsonb_agg(l.name || ': ' || coalesce(l.status, 'Lead') || ' vs ' || coalesce(p.stage, 'no deal')) from leads l left join pipeline p on p.property_id = l.property_id
             where coalesce(l.status, 'Lead') <> 'Do Not Contact' and (
               (p.stage = 'appraisal' and coalesce(l.status, 'Lead') not in ('Appraisal Booked', 'Appraisal'))
               or (p.stage = 'listed' and l.status is distinct from 'Listed')
               or (coalesce(l.status, 'Lead') in ('Appraisal Booked', 'Appraisal') and p.stage is distinct from 'appraisal')
               or (l.status = 'Listed' and p.stage is distinct from 'listed')
               or (l.status = 'Sold' and p.stage is distinct from 'sold')
               or (l.status = 'Listed Elsewhere' and p.stage is distinct from 'listed_other')))
    union all select 'Sales where one price covers several homes'$x$);
  if nsrc = src then raise exception 'data_check: anchor not found'; end if;
  execute nsrc;
end $$;

-- The two imported people with an appraisal stage and no deal (lead 28 appraised 16 Sep per her notes; lead 47 appraised
-- by another agent, date not recorded). Their deals go on the board so the result can be recorded there.
insert into pipeline(property_id, stage, source, appraised_on, updated_at)
select l.property_id, 'appraisal', coalesce(lead_src_key(l.source), 'other'), case when l.id = 28 then date '2026-09-16' end, now()
from leads l where l.id in (28, 47) and l.property_id is not null
  and not exists (select 1 from pipeline p where p.property_id = l.property_id);
