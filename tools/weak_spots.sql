-- Where Prospect is weak, from the tap data. Run in the Supabase SQL editor (or ask Claude to run it).
-- Change the 7 days to look further back. Taps are only counted as dead from 1 Dec on when nothing on screen changed
-- in the next 0.6 seconds; before that, closing a panel by clicking outside it was wrongly counted as dead.
with ev as (select * from ux_events where at > now() - interval '7 days')
select 'Taps that did nothing' what, screen, left(target, 60) target, count(*) n, count(distinct sid) sessions,
       string_agg(distinct to_char(at at time zone 'Australia/Sydney', 'DD Mon'), ', ') days
  from ev where kind = 'dead' group by screen, target having count(*) >= 3
union all
select 'Tapped over and over', screen, left(target, 60), count(*), count(distinct sid),
       string_agg(distinct to_char(at at time zone 'Australia/Sydney', 'DD Mon'), ', ')
  from ev where kind = 'rage' group by screen, target having count(*) >= 2
union all
select 'Panel closed without saving', screen, left(target, 60), count(*), count(distinct sid),
       string_agg(distinct to_char(at at time zone 'Australia/Sydney', 'DD Mon'), ', ')
  from ev where kind = 'abandon' group by screen, target having count(*) >= 2
union all
select 'Call left with no outcome', screen, null, count(*), count(distinct sid),
       string_agg(distinct to_char(at at time zone 'Australia/Sydney', 'DD Mon'), ', ')
  from ev where kind = 'nooutcome' group by screen
union all
select 'Slow to respond (0.2s or more)', screen, left(target, 60), count(*), count(distinct sid),
       string_agg(distinct to_char(at at time zone 'Australia/Sydney', 'DD Mon'), ', ')
  from ev where kind = 'slow' group by screen, target having count(*) >= 3
order by what, n desc;
