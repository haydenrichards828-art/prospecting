-- 14 Dec: Delete lead removed only the lead row. The person's name and phone also live on their home
-- (properties.owner_name / phone) and in open home enquiries, so they kept showing in call lists and
-- search. Now a delete takes the person out everywhere, keeps the home off call lists so a later import
-- can't bring them back, and Undo restores every part.

create or replace function public.forget_person(l leads) returns jsonb
language plpgsql security definer set search_path to 'public' as $$
declare ph text[]; pr properties; out jsonb := '{}'::jsonb; ex bigint;
begin
  ph := array(select x from unnest(string_to_array(coalesce(norm_phones(l.phone), ''), ', ')) x where x <> '');
  if l.property_id is not null then
    select * into pr from properties where id = l.property_id;
    if pr.id is not null and (
         (pr.phone is not null and string_to_array(coalesce(norm_phones(pr.phone), ''), ', ') && ph)
      or (pr.owner_name is not null and l.name is not null and lower(trim(pr.owner_name)) = lower(trim(l.name)))) then
      out := out || jsonb_build_object('property', jsonb_build_object('id', pr.id, 'owner_name', pr.owner_name, 'phone', pr.phone));
      update properties set owner_name = null, phone = null where id = pr.id;
    end if;
    out := out || jsonb_build_object('daily', coalesce((select jsonb_agg(to_jsonb(d)) from daily_list d where d.property_id = l.property_id), '[]'::jsonb));
    delete from daily_list where property_id = l.property_id;
    insert into exclusions(property_id, reason, source) values (l.property_id, 'Lead deleted', 'delete_lead') returning id into ex;
    out := out || jsonb_build_object('exclusion', ex);
  end if;
  if array_length(ph, 1) > 0 then
    out := out || jsonb_build_object('enq_rows', coalesce((select jsonb_agg(to_jsonb(e)) from enquiry_contacts e
      where string_to_array(coalesce(norm_phones(e.phone), ''), ', ') && ph), '[]'::jsonb));
    delete from enquiry_contacts e where string_to_array(coalesce(norm_phones(e.phone), ''), ', ') && ph;
  end if;
  return out;
end $$;

create or replace function public.unforget_person(f jsonb) returns void
language plpgsql security definer set search_path to 'public' as $$
begin
  if f is null then return; end if;
  if f ? 'property' then update properties set owner_name = f->'property'->>'owner_name', phone = f->'property'->>'phone' where id = (f->'property'->>'id')::bigint; end if;
  if f ? 'exclusion' then delete from exclusions where id = (f->>'exclusion')::bigint; end if;
  if jsonb_array_length(coalesce(f->'daily', '[]')) > 0 then insert into daily_list select * from jsonb_populate_recordset(null::daily_list, f->'daily') on conflict do nothing; end if;
  if jsonb_array_length(coalesce(f->'enq_rows', '[]')) > 0 then insert into enquiry_contacts select * from jsonb_populate_recordset(null::enquiry_contacts, f->'enq_rows') on conflict do nothing; end if;
end $$;

create or replace function public.delete_lead(p_id bigint) returns jsonb
language plpgsql security definer set search_path to 'public' as $$
declare l leads; tid bigint; notes jsonb; f jsonb; enq jsonb;
begin
  select * into l from leads where id = p_id;
  if l.id is null then return jsonb_build_object('error','That lead is already gone'); end if;
  enq := coalesce((select jsonb_agg(e.id) from enquiry_contacts e where e.lead_id = p_id), '[]'::jsonb);
  notes := coalesce((select jsonb_agg(to_jsonb(n)) from lead_notes n where n.lead_id = p_id), '[]'::jsonb);
  update enquiry_contacts set lead_id = null where lead_id = p_id;
  delete from lead_notes where lead_id = p_id;
  delete from leads where id = p_id;
  f := forget_person(l);
  insert into trash(kind, ref, data) values ('lead', p_id::text, jsonb_build_object('lead', to_jsonb(l), 'notes', notes, 'enquiries', enq, 'forgot', f)) returning id into tid;
  return jsonb_build_object('ok', true, 'trash_id', tid);
end $$;

create or replace function public.delete_pipeline(p_property_id bigint, p_with_lead boolean default true) returns jsonb
language plpgsql security definer set search_path to 'public' as $$
declare pl pipeline; tid bigint; lds jsonb := '[]'::jsonb; x record; notes jsonb; enq jsonb;
begin
  select * into pl from pipeline where property_id = p_property_id;
  if pl.property_id is null then return jsonb_build_object('error','That one is already gone'); end if;
  if p_with_lead then
    for x in select * from leads where property_id = p_property_id loop
      notes := coalesce((select jsonb_agg(to_jsonb(n)) from lead_notes n where n.lead_id = x.id), '[]'::jsonb);
      enq := coalesce((select jsonb_agg(e.id) from enquiry_contacts e where e.lead_id = x.id), '[]'::jsonb);
      update enquiry_contacts set lead_id = null where lead_id = x.id;
      delete from lead_notes where lead_id = x.id;
      delete from leads where id = x.id;
      lds := lds || jsonb_build_array(jsonb_build_object('lead', to_jsonb(x), 'notes', notes, 'enquiries', enq, 'forgot', forget_person(x::leads)));
    end loop;
  end if;
  insert into trash(kind, ref, data) values ('pipeline', p_property_id::text, jsonb_build_object('pipeline', to_jsonb(pl), 'leads', lds)) returning id into tid;
  delete from pipeline where property_id = p_property_id;
  return jsonb_build_object('ok', true, 'trash_id', tid, 'leads', jsonb_array_length(lds));
end $$;

create or replace function public.restore_trash(p_id bigint) returns jsonb
language plpgsql security definer set search_path to 'public' as $$
declare t trash; one jsonb;
begin
  select * into t from trash where id = p_id and restored_at is null;
  if t.id is null then return jsonb_build_object('error','Nothing to bring back'); end if;
  if t.kind = 'lead' then
    perform unforget_person(t.data->'forgot');
    insert into leads select * from jsonb_populate_record(null::leads, t.data->'lead');
    insert into lead_notes select * from jsonb_populate_recordset(null::lead_notes, t.data->'notes');
    update enquiry_contacts set lead_id = (t.data->'lead'->>'id')::bigint where id in (select jsonb_array_elements_text(t.data->'enquiries')::bigint);
  elsif t.kind = 'pipeline' then
    insert into pipeline select * from jsonb_populate_record(null::pipeline, t.data->'pipeline');
    for one in select * from jsonb_array_elements(t.data->'leads') loop
      perform unforget_person(one->'forgot');
      insert into leads select * from jsonb_populate_record(null::leads, one->'lead');
      insert into lead_notes select * from jsonb_populate_recordset(null::lead_notes, one->'notes');
      update enquiry_contacts set lead_id = (one->'lead'->>'id')::bigint where id in (select jsonb_array_elements_text(one->'enquiries')::bigint);
    end loop;
  end if;
  update trash set restored_at = now() where id = p_id;
  return jsonb_build_object('ok', true);
end $$;
