-- Deletes refuse instead of chaining (Hayden, 13 Dec: yes). From Linear's January 2024 outage, where one delete wiped every
-- linked table. Before: deleting a home silently deleted its calls, pipeline entry, card drops, notes and messages;
-- deleting the agency deleted its audit log. After: the database refuses to delete anything that still has linked rows.
-- The only places the app relied on the chain were delete_lead and delete_pipeline (a lead's notes). Both already copy the
-- notes into the Undo bin; they now delete the notes themselves first. merge_property already moves every linked row
-- before it deletes the losing home, and the Messages reset already deletes messages before chats.

create or replace function public.delete_lead(p_id bigint)
 returns jsonb language plpgsql security definer set search_path to 'public' as $function$
declare l leads; tid bigint;
begin
  select * into l from leads where id = p_id;
  if l.id is null then return jsonb_build_object('error','That lead is already gone'); end if;
  insert into trash(kind, ref, data) values ('lead', p_id::text, jsonb_build_object('lead', to_jsonb(l),
    'notes', coalesce((select jsonb_agg(to_jsonb(n)) from lead_notes n where n.lead_id = p_id), '[]'::jsonb),
    'enquiries', coalesce((select jsonb_agg(e.id) from enquiry_contacts e where e.lead_id = p_id), '[]'::jsonb))) returning id into tid;
  update enquiry_contacts set lead_id = null where lead_id = p_id;
  delete from lead_notes where lead_id = p_id;
  delete from leads where id = p_id;
  return jsonb_build_object('ok', true, 'trash_id', tid);
end $function$;

create or replace function public.delete_pipeline(p_property_id bigint, p_with_lead boolean default true)
 returns jsonb language plpgsql security definer set search_path to 'public' as $function$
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
      delete from lead_notes where lead_id = x.id;
      delete from leads where id = x.id;
    end loop;
  end if;
  insert into trash(kind, ref, data) values ('pipeline', p_property_id::text, jsonb_build_object('pipeline', to_jsonb(pl), 'leads', lds)) returning id into tid;
  delete from pipeline where property_id = p_property_id;
  return jsonb_build_object('ok', true, 'trash_id', tid, 'leads', jsonb_array_length(lds));
end $function$;

-- every link that deleted its children now refuses (same columns, same names, only the delete rule changes)
do $$
declare c record;
begin
  for c in select conrelid::regclass as child, conname, pg_get_constraintdef(oid) as def
           from pg_constraint where contype = 'f' and connamespace = 'public'::regnamespace and confdeltype = 'c' loop
    execute format('alter table %s drop constraint %I', c.child, c.conname);
    execute format('alter table %s add constraint %I %s', c.child, c.conname,
      regexp_replace(c.def, 'ON DELETE \w+', 'ON DELETE RESTRICT'));
  end loop;
end $$;
