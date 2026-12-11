-- Being organised (11 Dec 2026, Hayden picked 1, 2, 4 and 5): every open person has a follow up date, quiet deals
-- are flagged, and duplicate people can be merged into one.

-- Possible duplicates of one person: same number, same home, or same name and address
create or replace function public.lead_dupes(p_id bigint)
 returns table(id bigint, name text, why text) language sql stable security definer set search_path to 'public', 'extensions'
as $function$
  with me as (select * from leads where leads.id = p_id),
  ph as (select x from me, lateral all_phones(me.phone) x where coalesce(x, '') <> '')
  select l.id, coalesce(nullif(l.name, ''), l.address, 'No name'),
    case when exists (select 1 from all_phones(l.phone) y where y in (select x from ph)) then 'Same number'
         when l.property_id = (select property_id from me) then 'Same home' else 'Same name and address' end
  from leads l, me where l.id <> me.id and (
    exists (select 1 from all_phones(l.phone) y where coalesce(y, '') <> '' and y in (select x from ph))
    or (l.property_id is not null and l.property_id = me.property_id)
    or (coalesce(l.name, '') <> '' and lower(trim(l.name)) = lower(trim(me.name))
        and lower(regexp_replace(coalesce(l.address, ''), '\W', '', 'g')) = lower(regexp_replace(coalesce(me.address, ''), '\W', '', 'g'))))
  order by l.id limit 3
$function$;

-- Merge two people into one. Keeps the one further along (on a deal stage), else the one with more notes, else the
-- older one; fills its gaps from the other, joins numbers, tags and notes, and moves everything that pointed at the other.
create or replace function public.merge_leads(p_a bigint, p_b bigint)
 returns bigint language plpgsql security definer set search_path to 'public', 'extensions'
as $function$
declare k leads; d leads; deal text[] := array['Appraisal Booked', 'Appraisal', 'Listed', 'Sold', 'Listed Elsewhere']; nk int; nd int; ph text;
begin
  select * into k from leads where id = p_a for update; select * into d from leads where id = p_b for update;
  if k.id is null or d.id is null or k.id = d.id then raise exception 'Those two can''t be merged'; end if;
  select count(*) into nk from lead_notes where lead_id = k.id; select count(*) into nd from lead_notes where lead_id = d.id;
  if (d.status = any(deal) and not coalesce(k.status = any(deal), false)) or (coalesce(d.status = any(deal), false) = coalesce(k.status = any(deal), false) and (nd > nk or (nd = nk and d.id < k.id))) then
    declare t leads; begin t := k; k := d; d := t; end;
  end if;
  update lead_notes set lead_id = k.id where lead_id = d.id;
  update sends set lead_id = k.id where lead_id = d.id;
  update referrals set lead_id = k.id where lead_id = d.id;
  update ib_msgs set lead_id = k.id where lead_id = d.id;
  update enquiry_contacts set lead_id = k.id where lead_id = d.id;
  ph := k.phone;
  if coalesce(d.phone, '') <> '' and exists (select 1 from all_phones(d.phone) y where y not in (select x from all_phones(k.phone) x)) then
    ph := concat_ws(', ', nullif(k.phone, ''), d.phone); end if;
  delete from leads where id = d.id;
  update leads set
    name = case when coalesce(k.name, '') = '' then d.name when coalesce(d.name, '') = '' or lower(d.name) = lower(k.name) or position(lower(d.name) in lower(k.name)) > 0 then k.name else k.name || ' & ' || d.name end,
    phone = ph, address = coalesce(nullif(k.address, ''), d.address), suburb = coalesce(nullif(k.suburb, ''), d.suburb),
    property_id = coalesce(k.property_id, d.property_id), lead_type = coalesce(k.lead_type, d.lead_type), source = coalesce(k.source, d.source),
    timeframe = coalesce(k.timeframe, d.timeframe), motivation = coalesce(nullif(k.motivation, ''), d.motivation),
    next_action = coalesce(k.next_action, d.next_action), rp_link = coalesce(k.rp_link, d.rp_link), expect_price = coalesce(k.expect_price, d.expect_price),
    follow_up = coalesce(k.follow_up, d.follow_up), follow_up_time = case when k.follow_up is null then d.follow_up_time else k.follow_up_time end,
    last_contact = greatest(k.last_contact, d.last_contact),
    buy = case when k.buy is null or k.buy = '{}'::jsonb then d.buy else k.buy end,
    tags = coalesce((select array_agg(distinct t) from unnest(coalesce(k.tags, '{}') || coalesce(d.tags, '{}')) t), '{}'),
    seen_listings = coalesce((select array_agg(distinct s) from unnest(coalesce(k.seen_listings, '{}') || coalesce(d.seen_listings, '{}')) s), '{}'),
    updated_at = now()
  where id = k.id;
  insert into lead_notes(lead_id, body) values (k.id, 'Merged with ' || coalesce(nullif(d.name, ''), d.address, 'a second record'));
  return k.id;
end $function$;

-- Nightly alarm: open people with no follow up date, and possible duplicates
do $$ declare src text := pg_get_functiondef('data_check'::regproc); nsrc text;
begin
  nsrc := replace(src, $x$    union all select 'Sales where one price covers several homes'$x$,
$x$    union all select 'Open people with no follow up date', 'fix', 'nobody is reminded to call them',
           (select jsonb_agg(coalesce(nullif(name, ''), address, 'No name')) from leads where coalesce(status, 'Lead') in ('Lead', 'Not Ready') and follow_up is null)
    union all select 'Possible duplicate people', 'fix', 'notes and calls split across two records',
           (select jsonb_agg(distinct coalesce(nullif(l.name, ''), l.address, 'No name')) from leads l where exists (select 1 from lead_dupes(l.id)))
    union all select 'Sales where one price covers several homes'$x$);
  if nsrc = src then raise exception 'data_check: anchor not found'; end if;
  execute nsrc;
end $$;
