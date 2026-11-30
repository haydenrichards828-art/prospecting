-- 30 Nov functions

-- Leads: every lead comes back. Open ones in "leads" as before; the rest (in the pipeline, closed) in "more",
-- so opening any lead from the pipeline, search or a match always finds it.
CREATE OR REPLACE FUNCTION public.get_leads()
 RETURNS json
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO 'public', 'extensions'
AS $function$
  with base as (
    select l.*, (select json_agg(json_build_object('id', n.id, 'body', n.body, 'at', n.created_at) order by n.created_at desc) from lead_notes n where n.lead_id = l.id) notes,
           g.lat, g.lng, (select pl.stage from pipeline pl where pl.property_id = l.property_id) pipe_stage
    from leads l
    left join lateral (
      select p.lat, p.lng from properties p where p.id = l.property_id and p.lat is not null
      union all
      select p.lat, p.lng from properties p,
        lateral (select regexp_match(trim(split_part(l.address,',',1)), '^(?:([^/\s]+)/)?([0-9][^\s]*)\s+(.+)$') m) a
        where l.property_id is null and a.m is not null and p.lat is not null
          and addr_norm(p.unit,p.house_number,p.street,p.suburb) = addr_norm(a.m[1],a.m[2],a.m[3],coalesce(nullif(l.suburb,''),nullif(trim(split_part(l.address,',',2)),'')))
      limit 1) g on true),
  f as (select b.*, ((coalesce(b.status,'Lead') in ('Lead','Appraisal Booked','Not Ready') or (b.status in ('Appraisal','Listed','Sold','Listed Elsewhere') and b.pipe_stage is null))
                     and coalesce(b.pipe_stage,'') not in ('appraisal','listed','sold','withdrawn','listed_other')) is_open from base b)
  select json_build_object(
    'leads', coalesce((select json_agg(row_to_json(x) order by x.follow_up nulls last, x.updated_at desc) from f x where x.is_open), '[]'::json),
    'more', coalesce((select json_agg(row_to_json(x) order by x.updated_at desc) from f x where not x.is_open), '[]'::json),
    'closed', (select count(*) from f where not is_open),
    'listings', coalesce((select json_agg(row_to_json(t) order by nullif(regexp_replace(coalesce(t.ext_id,''),'\D','','g'),'')::bigint desc nulls first, t.first_seen desc) from listings t where t.status = 'for_sale'), '[]'::json))
$function$;

-- Pipeline: the lead's own name and number (the person Marlowe is dealing with), not only the owner on the title, and the home's value
CREATE OR REPLACE FUNCTION public.get_pipeline()
 RETURNS json
 LANGUAGE sql
 STABLE
 SET search_path TO 'public', 'extensions'
AS $function$
  select coalesce(json_agg(row_to_json(x) order by x.updated_at desc), '[]'::json) from (
    select pl.*, p.owner_name, p.phone, p.owner2_name, p.phone2, ld.id lead_id, ld.name lead_name, ld.phone lead_phone,
      concat_ws(' ', coalesce(nullif(p.unit,'') || '/', '') || p.house_number, p.street) street_address, p.suburb,
      p.lat, p.lng, p.last_sale_date, p.last_sale_price, p.bedrooms, p.baths, p.cars, pv.value value_est, pv.set_at value_at
    from pipeline pl join properties p on p.id = pl.property_id
    left join lateral (select l.id, l.name, l.phone from leads l where l.property_id = p.id order by l.updated_at desc nulls last, l.id desc limit 1) ld on true
    left join property_values pv on pv.property_id = p.id) x
$function$;

-- Dignam listings: a field changed by hand stays as Marlowe set it until Dignam changes that same field on its website
CREATE OR REPLACE FUNCTION public.sync_listings(p jsonb)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
declare n_new int; n_upd int; n_gone int; run_at timestamptz := now();
begin
  with src as (
    select x->>'ext_id' ext_id, x->>'address' address, x->>'suburb' suburb, x->>'price_text' price_text,
           nullif(x->>'price_min','')::numeric price_min, nullif(x->>'price_max','')::numeric price_max,
           nullif(x->>'beds','')::int beds, nullif(x->>'baths','')::int baths, nullif(x->>'cars','')::int cars,
           x->>'ptype' ptype, nullif(x->>'land','')::numeric land, x->>'url' url, x->>'photo' photo,
           coalesce((x->>'off_market')::boolean, false) off_market
    from jsonb_array_elements(p) x where coalesce(x->>'ext_id','') <> ''
  ), s2 as (
    select s.*, jsonb_build_object('address',address,'suburb',suburb,'price_text',price_text,'price_min',price_min,'price_max',price_max,
      'beds',beds,'baths',baths,'cars',cars,'ptype',ptype,'land',land,'url',url,'photo',photo) j from src s
  ), ins as (
    insert into listings as l (ext_id, address, suburb, price_text, price_min, price_max, beds, baths, cars, ptype, land, url, photo, off_market, status, manual, first_seen, last_seen, src)
    select ext_id, address, suburb, price_text, price_min, price_max, beds, baths, cars, ptype, land, url, photo, off_market, 'for_sale', false, run_at, run_at, j from s2
    on conflict (ext_id) where ext_id is not null do update set
      address    = case when 'address'    = any(l.locked) and excluded.src->'address'    is not distinct from l.src->'address'    then l.address    else excluded.address end,
      suburb     = case when 'suburb'     = any(l.locked) and excluded.src->'suburb'     is not distinct from l.src->'suburb'     then l.suburb     else excluded.suburb end,
      price_text = case when 'price_text' = any(l.locked) and excluded.src->'price_text' is not distinct from l.src->'price_text' then l.price_text else excluded.price_text end,
      price_min  = case when 'price_min'  = any(l.locked) and excluded.src->'price_min'  is not distinct from l.src->'price_min'  then l.price_min  else excluded.price_min end,
      price_max  = case when 'price_max'  = any(l.locked) and excluded.src->'price_max'  is not distinct from l.src->'price_max'  then l.price_max  else excluded.price_max end,
      beds       = case when 'beds'       = any(l.locked) and excluded.src->'beds'       is not distinct from l.src->'beds'       then l.beds       else excluded.beds end,
      baths      = case when 'baths'      = any(l.locked) and excluded.src->'baths'      is not distinct from l.src->'baths'      then l.baths      else excluded.baths end,
      cars       = case when 'cars'       = any(l.locked) and excluded.src->'cars'       is not distinct from l.src->'cars'       then l.cars       else excluded.cars end,
      ptype      = case when 'ptype'      = any(l.locked) and excluded.src->'ptype'      is not distinct from l.src->'ptype'      then l.ptype      else excluded.ptype end,
      land       = case when 'land'       = any(l.locked) and excluded.src->'land'       is not distinct from l.src->'land'       then l.land       else excluded.land end,
      url        = case when 'url'        = any(l.locked) and excluded.src->'url'        is not distinct from l.src->'url'        then l.url        else excluded.url end,
      photo      = case when 'photo'      = any(l.locked) and excluded.src->'photo'      is not distinct from l.src->'photo'      then l.photo      else excluded.photo end,
      locked     = array(select f from unnest(l.locked) f where excluded.src->f is not distinct from l.src->f),
      src = excluded.src, off_market = excluded.off_market, status = 'for_sale', last_seen = run_at
    returning (xmax = 0) as is_new
  ) select count(*) filter (where is_new), count(*) filter (where not is_new) into n_new, n_upd from ins;
  update listings set status = 'gone' where manual = false and ext_id is not null and status = 'for_sale' and last_seen < run_at;
  get diagnostics n_gone = row_count;
  return jsonb_build_object('new', n_new, 'updated', n_upd, 'gone', n_gone);
end $function$;

-- Call sheets around a home: nearest first
CREATE OR REPLACE FUNCTION public.make_area_campaign(p_property_id bigint, p_radius integer)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public', 'extensions'
AS $function$
declare a properties; cid bigint; nm text; addr text; n int; r int := least(greatest(p_radius, 50), 1000);
begin
  select * into a from properties where id = p_property_id;
  if a.id is null or a.lat is null then return jsonb_build_object('error','That home has no map position yet.'); end if;
  addr := coalesce(nullif(a.unit,'') || '/', '') || a.house_number || ' ' || regexp_replace(a.street, '\s+Street$', ' St');
  nm := 'Around ' || addr;
  update campaigns set active = false where anchor_property_id = p_property_id and active;
  insert into campaigns(name, anchor_property_id, reason) values (nm, p_property_id, 'area ' || r || ' m') returning id into cid;
  insert into campaign_items(campaign_id, property_id, rank, reason)
  select cid, c.id, row_number() over (order by c.dist, c.tier, c.id),
    case c.tier when 1 then 'Same complex as ' || addr
                when 2 then 'Same street as ' || addr || ' (' || c.dist || ' m)'
                else c.dist || ' m from ' || addr end
    || case when c.yrs >= 5 then ', owned ' || c.yrs || ' years' else '' end
  from area_candidates(p_property_id, r) c;
  get diagnostics n = row_count;
  return jsonb_build_object('ok', true, 'campaign_id', cid, 'name', nm, 'n', n);
end $function$;

-- Sheets already made: put them in distance order too
update campaign_items ci set rank = r.rn
from (select ci2.campaign_id, ci2.property_id,
        row_number() over (partition by ci2.campaign_id order by
          case when p.lat is null or a.lat is null then 1e9 else 6371000 * 2 * asin(sqrt(power(sin(radians(p.lat - a.lat) / 2), 2) + cos(radians(a.lat)) * cos(radians(p.lat)) * power(sin(radians(p.lng - a.lng) / 2), 2))) end,
          ci2.rank) rn
      from campaign_items ci2 join campaigns c on c.id = ci2.campaign_id
      join properties a on a.id = c.anchor_property_id join properties p on p.id = ci2.property_id
      where c.active) r
where ci.campaign_id = r.campaign_id and ci.property_id = r.property_id and ci.rank is distinct from r.rn;

-- Deleting: the record goes to the bin first, so a slip can be undone
CREATE OR REPLACE FUNCTION public.delete_lead(p_id bigint)
 RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'public'
AS $function$
declare l leads; tid bigint;
begin
  select * into l from leads where id = p_id;
  if l.id is null then return jsonb_build_object('error','That lead is already gone'); end if;
  insert into trash(kind, ref, data) values ('lead', p_id::text, jsonb_build_object('lead', to_jsonb(l),
    'notes', coalesce((select jsonb_agg(to_jsonb(n)) from lead_notes n where n.lead_id = p_id), '[]'::jsonb),
    'enquiries', coalesce((select jsonb_agg(e.id) from enquiry_contacts e where e.lead_id = p_id), '[]'::jsonb))) returning id into tid;
  update enquiry_contacts set lead_id = null where lead_id = p_id;
  delete from leads where id = p_id;
  return jsonb_build_object('ok', true, 'trash_id', tid);
end $function$;

CREATE OR REPLACE FUNCTION public.delete_pipeline(p_property_id bigint, p_with_lead boolean DEFAULT true)
 RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'public'
AS $function$
declare pl pipeline; tid bigint; lds jsonb := '[]'::jsonb; x record;
begin
  select * into pl from pipeline where property_id = p_property_id;
  if pl.property_id is null then return jsonb_build_object('error','That one is already gone'); end if;
  if p_with_lead then
    for x in select * from leads where property_id = p_property_id loop
      lds := lds || jsonb_build_array(jsonb_build_object('lead', to_jsonb(x),
        'notes', coalesce((select jsonb_agg(to_jsonb(n)) from lead_notes n where n.lead_id = x.id), '[]'::jsonb),
        'enquiries', coalesce((select jsonb_agg(e.id) from enquiry_contacts e where e.lead_id = x.id), '[]'::jsonb)));
      update enquiry_contacts set lead_id = null where lead_id = x.id;
      delete from leads where id = x.id;
    end loop;
  end if;
  insert into trash(kind, ref, data) values ('pipeline', p_property_id::text, jsonb_build_object('pipeline', to_jsonb(pl), 'leads', lds)) returning id into tid;
  delete from pipeline where property_id = p_property_id;
  return jsonb_build_object('ok', true, 'trash_id', tid, 'leads', jsonb_array_length(lds));
end $function$;

CREATE OR REPLACE FUNCTION public.restore_trash(p_id bigint)
 RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'public'
AS $function$
declare t trash; one jsonb;
begin
  select * into t from trash where id = p_id and restored_at is null;
  if t.id is null then return jsonb_build_object('error','Nothing to bring back'); end if;
  if t.kind = 'lead' then
    insert into leads select * from jsonb_populate_record(null::leads, t.data->'lead');
    insert into lead_notes select * from jsonb_populate_recordset(null::lead_notes, t.data->'notes');
    update enquiry_contacts set lead_id = (t.data->'lead'->>'id')::bigint where id in (select jsonb_array_elements_text(t.data->'enquiries')::bigint);
  elsif t.kind = 'pipeline' then
    insert into pipeline select * from jsonb_populate_record(null::pipeline, t.data->'pipeline');
    for one in select * from jsonb_array_elements(t.data->'leads') loop
      insert into leads select * from jsonb_populate_record(null::leads, one->'lead');
      insert into lead_notes select * from jsonb_populate_recordset(null::lead_notes, one->'notes');
      update enquiry_contacts set lead_id = (one->'lead'->>'id')::bigint where id in (select jsonb_array_elements_text(one->'enquiries')::bigint);
    end loop;
  end if;
  update trash set restored_at = now() where id = p_id;
  return jsonb_build_object('ok', true);
end $function$;

-- What a home is worth now, set by hand from the call screen or the pipeline. Empty clears it.
CREATE OR REPLACE FUNCTION public.set_value(p_property_id bigint, p_value numeric)
 RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'public'
AS $function$
begin
  if not exists (select 1 from properties where id = p_property_id) then return jsonb_build_object('error','That home is not in the database'); end if;
  if p_value is null or p_value <= 0 then delete from property_values where property_id = p_property_id; return jsonb_build_object('ok', true, 'value', null); end if;
  if p_value < 50000 or p_value > 100000000 then return jsonb_build_object('error','That value looks wrong. Type it like 1250000 or 1.25m'); end if;
  insert into property_values(property_id, value, set_at) values (p_property_id, round(p_value), now())
  on conflict (property_id) do update set value = excluded.value, set_at = excluded.set_at;
  return jsonb_build_object('ok', true, 'value', round(p_value), 'set_at', now());
end $function$;

revoke all on function public.delete_lead(bigint), public.delete_pipeline(bigint, boolean), public.restore_trash(bigint), public.set_value(bigint, numeric) from anon, authenticated, public;
