-- 12 Dec 2026 (live updates between devices). A change to leads, lead notes or the pipeline sends a signal on a
-- Realtime broadcast channel. The signal holds no data, only which part changed ('leads' or 'pipe'); the app reads
-- that part again through the signed in api (js/95-live.js). The channel name is a random value kept in app_secrets
-- and only handed to a signed in app (api action 'live'). One signal per statement, so an import sends one, not
-- thousands. realtime.send turns any failure into a warning, and live_ping swallows errors too, so a save never fails
-- because of a signal.
insert into public.app_secrets (name, value)
select 'live_topic', 'live-' || replace(gen_random_uuid()::text, '-', '')
where not exists (select 1 from public.app_secrets where name = 'live_topic');

create or replace function public.live_ping() returns trigger
language plpgsql security definer set search_path = '' as $$
declare topic text;
begin
  select value into topic from public.app_secrets where name = 'live_topic';
  if topic is not null then
    perform realtime.send(jsonb_build_object('t', tg_argv[0]), 'change', topic, false);
  end if;
  return null;
exception when others then
  return null;
end $$;
revoke all on function public.live_ping() from public, anon, authenticated;

create trigger live_leads after insert or update or delete on public.leads for each statement execute function public.live_ping('leads');
create trigger live_lead_notes after insert or update or delete on public.lead_notes for each statement execute function public.live_ping('leads');
create trigger live_pipeline after insert or update or delete on public.pipeline for each statement execute function public.live_ping('pipe');
