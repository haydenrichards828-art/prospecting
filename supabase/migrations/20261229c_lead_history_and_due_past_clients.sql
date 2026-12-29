-- A person's history keeps itself (Hayden, 29 Dec): a new address and the stages with no deal behind them are written as notes.
-- Appraisal, listed and sold come from the deal's own dates in the app, so they are not written here.
create or replace function public.lead_history() returns trigger language plpgsql security definer set search_path to 'public' as $$
declare a text; b text;
begin
  begin
    a := regexp_replace(regexp_replace(lower(coalesce(old.address, '')), '^.*/\s*', ''), '^(\S+)\s+(\S+).*$', '\1 \2');
    b := regexp_replace(regexp_replace(lower(coalesce(new.address, '')), '^.*/\s*', ''), '^(\S+)\s+(\S+).*$', '\1 \2');
    if a <> '' and b <> '' and a <> b then
      insert into lead_notes(lead_id, body, agency_id) values (new.id, 'Moved from ' || concat_ws(', ', trim(old.address), nullif(trim(old.suburb), '')) || ' to ' || concat_ws(', ', trim(new.address), nullif(trim(new.suburb), '')), new.agency_id); end if;
    if new.status is distinct from old.status and (new.status in ('Purchased', 'Not Ready', 'Do Not Contact') or (new.status = 'Lead' and old.status in ('Purchased', 'Not Ready', 'Do Not Contact'))) then
      insert into lead_notes(lead_id, body, agency_id) values (new.id, 'Status: ' || case new.status when 'Not Ready' then 'Not ready' when 'Do Not Contact' then 'Do not contact' when 'Lead' then 'Back to a lead' else new.status end, new.agency_id); end if;
  exception when others then raise warning 'lead history: %', sqlerrm; end;
  return null;
end $$;
revoke all on function public.lead_history() from public, anon, authenticated;
drop trigger if exists lead_history on public.leads;
create trigger lead_history after update of address, suburb, status on public.leads for each row execute function lead_history();
-- someone who has sold or bought comes back to Leads on the day their follow up is due, and leaves again when it is moved on
do $m$ declare d text; n text; begin
  select pg_get_functiondef('public.get_leads()'::regprocedure) into d;
  n := replace(d, 'and b.pipe_stage is null)) is_open', 'and b.pipe_stage is null) or (b.status in (''Sold'',''Purchased'') and b.follow_up <= (now() at time zone ''Australia/Sydney'')::date)) is_open');
  if n = d then raise exception 'get_leads not changed'; end if;
  execute n; end $m$;
