-- 30 Nov: delete with undo (the bin), and a value for any home.
-- Paste all of this into the Supabase SQL editor and press Run. Safe to run twice.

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
