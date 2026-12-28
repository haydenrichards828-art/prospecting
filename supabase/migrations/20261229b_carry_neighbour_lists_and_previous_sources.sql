-- a neighbours list is not an open home list, even when it hangs off one of our listings
do $m$ declare d text; begin
  select pg_get_functiondef('public.carry_contact(bigint,bigint)'::regprocedure) into d;
  d := replace(d, 'select regexp_replace(coalesce(t.address', 'select case when e.title ~* ''^neighbours'' then null else regexp_replace(coalesce(t.address');
  d := replace(d, '''\1/\2'', ''g'') into ti', '''\1/\2'', ''g'') end into ti');
  if d not like '%end into ti%' then raise exception 'not changed'; end if;
  execute d; end $m$;
with bad as (select k.lead_id, k.src, k.note_id, k.body from lead_carried k join enquiry_contacts c on k.src = 'e' || c.id || ':list' join enquiry_lists e on e.id = c.list_id where e.title ~* '^neighbours'),
  gone as (delete from lead_notes n using bad where n.id = bad.note_id and n.body = bad.body returning n.id)
delete from lead_carried k using bad where k.lead_id = bad.lead_id and k.src = bad.src;
-- where a lead or a deal came from: a buyer or seller we have dealt with before (Hayden, 29 Dec)
alter table public.pipeline drop constraint pipeline_source_chk;
alter table public.pipeline add constraint pipeline_source_chk check (source = any (array['calls','card_drop','crm','referral','open_home','door_knock','just_listed','just_sold','social','website','previous_buyer','previous_seller','other']));
create or replace function public.lead_src_key(s text) returns text language sql immutable set search_path to 'public', 'extensions' as $function$
  select case lower(coalesce(s,'')) when 'cold call' then 'calls' when 'calls' then 'calls' when 'letterbox drop' then 'card_drop' when 'card drop' then 'card_drop'
    when 'database' then 'crm' when 'referral' then 'referral' when 'open home' then 'open_home' when 'door knock' then 'door_knock'
    when 'just listed' then 'just_listed' when 'just sold' then 'just_sold' when 'social media' then 'social' when 'website' then 'website'
    when 'previous buyer' then 'previous_buyer' when 'previous seller' then 'previous_seller' else 'other' end
$function$;
