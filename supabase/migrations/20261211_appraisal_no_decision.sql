-- 11 Dec (Hayden): "we need a button for if nothing happened for the appraisal, eg she got appraised and did nothing".
-- A new deal stage, no_decision: appraised (or booked) and the owner has done nothing. It is not Lost and not Another agency.
-- The app's No decision button puts the person back to Not Ready (with a follow up date); this trigger then moves the deal
-- to no_decision. Putting an appraisal's person back to Lead or Not Ready by hand now means the same thing, so it is
-- recorded as no_decision too. The Lost button still records lost (it sets the stage itself, so this branch does nothing).
alter table public.pipeline add column if not exists no_decision_at timestamptz;
alter table public.pipeline drop constraint if exists pipeline_stage_check;
alter table public.pipeline add constraint pipeline_stage_check
  check (stage = any (array['appraisal','listed','sold','withdrawn','listed_other','lost','no_decision']));

do $$
declare d text := pg_get_functiondef('public.leads_sync_pipeline'::regproc); n text;
begin
  n := replace(d, $a$update pipeline set stage = case when stage = 'listed' then 'withdrawn' else 'lost' end,
        lost_at = case when stage = 'appraisal' then now() else lost_at end,$a$,
                  $b$update pipeline set stage = case when stage = 'listed' then 'withdrawn' else 'no_decision' end,
        no_decision_at = case when stage = 'appraisal' then now() else no_decision_at end,$b$);
  if n = d then raise exception 'back branch not found'; end if;
  d := n;
  n := replace(d, $a$cur in ('lost', 'withdrawn', 'listed_other', 'sold')$a$, $b$cur in ('lost', 'no_decision', 'withdrawn', 'listed_other', 'sold')$b$);
  if n = d then raise exception 'rebook list not found'; end if;
  execute n;
end $$;
