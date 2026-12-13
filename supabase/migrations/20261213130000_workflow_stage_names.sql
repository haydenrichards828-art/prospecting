-- Stage names (Hayden, 13 Dec: each stage on a workflow's line has its own name, as in the options he picked).
-- A step's stage name lives on the step as "stage"; the starter templates get names for every stage, and the
-- workflows already running from them pick up the same names. Nothing is removed.
with names(key, id, stage) as (values
  ('listing','a','Agreement'),('listing','b','Preparation'),('listing','c','Preparation'),('listing','d','Preparation'),
  ('listing','e','Paperwork and copy'),('listing','f','Paperwork and copy'),('listing','g','Vendor approval'),('listing','h','Launch'),
  ('listing','i','Marketing'),('listing','j','Marketing'),
  ('appraisal','a','Research'),('appraisal','b','Research'),('appraisal','c','Appraisal'),('appraisal','d','Price opinion'),('appraisal','e','Follow up'),
  ('offer','a','Offer'),('offer','b','Offer'),('offer','c','Contract'),('offer','d','Exchange'),('offer','e','After exchange'),('offer','f','After exchange'),
  ('settle','a','Cooling off'),('settle','b','Getting ready'),('settle','c','Getting ready'),('settle','d','Getting ready'),('settle','e','Settlement'),('settle','f','After settlement'),
  ('photos','a','Booking'),('photos','b','Booking'),('photos','c','Photo day'),('photos','d','Finishing'),('photos','e','Finishing'),('photos','f','Upload'),
  ('signboard','a','Order'),('signboard','b','Proof'),('signboard','c','Install'),('signboard','d','Sold'),
  ('openhome','a','Agree the time'),('openhome','b','Getting ready'),('openhome','c','Getting ready'),('openhome','d','Getting ready'),('openhome','e','Open home'),
  ('openhome','f','Follow up'),('openhome','g','Follow up'))
update public.workflow_templates t set steps = (
  select jsonb_agg(case when n.stage is not null and not (s ? 'stage') then s || jsonb_build_object('stage', n.stage) else s end order by o)
  from jsonb_array_elements(t.steps) with ordinality as e(s, o) left join names n on n.key = t.key and n.id = s->>'id')
where t.key in (select distinct key from names);

update public.workflows w set steps = (
  select jsonb_agg(case when x.stage is not null and not (s ? 'stage') then s || jsonb_build_object('stage', x.stage) else s end order by o)
  from jsonb_array_elements(w.steps) with ordinality as e(s, o)
  left join lateral (select ts->>'stage' as stage from jsonb_array_elements(t.steps) ts where ts->>'id' = s->>'id' and ts->>'name' = s->>'name') x on true)
from public.workflow_templates t where t.id = w.template_id;
