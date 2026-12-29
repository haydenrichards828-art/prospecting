-- Stats page, 29 Dec 2026: calls by hour, day, week or month (steps), the period before to compare with (prev), and the real
-- appraisals, listings and sales from the pipeline whatever they came from (won). Everything stats_period gave before is unchanged.
alter function public.stats_period(date, date) rename to stats_base;

create function public.stats_extra(p_from date, p_to date) returns jsonb
language sql stable security definer set search_path to 'public' as $function$
with v as (
  select (now() at time zone 'Australia/Sydney')::date today, coalesce((select daily_target from settings where id = 1), 100) target,
    case when p_to = p_from then 'hour' when p_to - p_from <= 31 then 'day' when p_to - p_from <= 100 then 'week' else 'month' end unit,
    case when p_to = p_from then interval '7 days' when p_to - p_from <= 6 then interval '7 days' when p_to - p_from <= 31 then interval '1 month'
         when p_to - p_from <= 100 then interval '3 months' else interval '1 year' end back
), w as (
  -- while a period is still running it is compared with the same number of days of the one before
  select (p_from - back)::date pf, case when today < p_to then (p_from - back)::date + greatest(today - p_from, 0) else (p_from - 1) end pt0, v.* from v
), pw as (select w.*, case when unit = 'hour' then pf else pt0 end pt from w),
c as (
  select k.outcome, k.property_id, k.created_at, (k.created_at at time zone 'Australia/Sydney') loc from calls k
  where (k.created_at at time zone 'Australia/Sydney')::date between p_from and p_to
), cat as (
  select c.loc, case
     when exists (select 1 from pipeline pl where pl.property_id = c.property_id and pl.stage = 'sold' and coalesce(pl.sold_at, pl.updated_at) >= c.created_at)
       or exists (select 1 from sales s where s.property_id = c.property_id and s.contract_date >= c.loc::date) then 'so'
     when c.outcome in ('appraisal','listed')
       or exists (select 1 from pipeline pl where pl.property_id = c.property_id and pl.stage in ('appraisal','listed') and pl.updated_at >= c.created_at) then 'ap'
     when c.outcome = 'lead' then 'ld' when c.outcome = 'no_answer' then 'na' else 'an' end k
  from c
), b as (
  select g s, g + case unit when 'hour' then interval '1 hour' when 'day' then interval '1 day' when 'week' then interval '7 days' else interval '1 month' end e
  from pw, lateral generate_series(
    case unit when 'hour' then p_from + interval '9 hours' when 'week' then date_trunc('week', p_from::timestamp) when 'month' then date_trunc('month', p_from::timestamp) else p_from::timestamp end,
    case unit when 'hour' then p_from + interval '18 hours' else p_to::timestamp end,
    case unit when 'hour' then interval '1 hour' when 'day' then interval '1 day' when 'week' then interval '7 days' else interval '1 month' end) g
)
select jsonb_build_object(
  'unit', (select unit from pw),
  'steps', (select jsonb_agg(jsonb_build_object('s', to_char(greatest(b.s, p_from::timestamp), 'YYYY-MM-DD"T"HH24'),
      'goal', case when pw.unit = 'hour' then case when extract(isodow from p_from) <= 5 then ceil(pw.target / 10.0) else 0 end
              else (select count(*) from generate_series(greatest(b.s, p_from::timestamp), least(b.e - interval '1 day', p_to::timestamp), interval '1 day') d where extract(isodow from d) <= 5) * pw.target end,
      'mix', (select jsonb_build_object('so', count(*) filter (where k='so'), 'ap', count(*) filter (where k='ap'), 'ld', count(*) filter (where k='ld'), 'an', count(*) filter (where k='an'), 'na', count(*) filter (where k='na'))
              from cat where cat.loc < b.e and cat.loc >= b.s)) order by b.s) from b, pw),
  'won', (select jsonb_build_object('ap', count(*) filter (where (appraisal_at at time zone 'Australia/Sydney')::date between p_from and p_to),
      'li', count(*) filter (where (listed_at at time zone 'Australia/Sydney')::date between p_from and p_to),
      'so', count(*) filter (where (sold_at at time zone 'Australia/Sydney')::date between p_from and p_to)) from pipeline),
  'prev', (select jsonb_build_object('from', pw.pf, 'to', pw.pt,
      'calls', (select count(*) from calls k where (k.created_at at time zone 'Australia/Sydney')::date between pw.pf and pw.pt),
      'answered', (select count(*) from calls k where outcome <> 'no_answer' and (k.created_at at time zone 'Australia/Sydney')::date between pw.pf and pw.pt),
      'leads', (select count(*) from calls k where outcome = 'lead' and (k.created_at at time zone 'Australia/Sydney')::date between pw.pf and pw.pt),
      'ap', (select count(*) from pipeline where (appraisal_at at time zone 'Australia/Sydney')::date between pw.pf and pw.pt),
      'li', (select count(*) from pipeline where (listed_at at time zone 'Australia/Sydney')::date between pw.pf and pw.pt),
      'so', (select count(*) from pipeline where (sold_at at time zone 'Australia/Sydney')::date between pw.pf and pw.pt)) from pw));
$function$;

create function public.stats_period(p_from date, p_to date) returns jsonb
language sql stable security definer set search_path to 'public' as $function$
  select stats_base(p_from, p_to) || stats_extra(p_from, p_to);
$function$;

revoke all on function public.stats_extra(date, date) from public, anon, authenticated;
revoke all on function public.stats_period(date, date) from public, anon, authenticated;
grant execute on function public.stats_extra(date, date) to service_role;
grant execute on function public.stats_period(date, date) to service_role;
