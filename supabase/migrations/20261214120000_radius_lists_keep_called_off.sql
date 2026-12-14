-- 14 Dec (Hayden: people mum already called come back in radius lists). A radius list only hid people called since
-- that list was made, so making the list again, or a new one overlapping an old one, brought them back. Now anyone
-- called in the last 90 days, from any list, stays off a radius list (calls made today still show as "called today").
-- Applied to production on 14 Dec.
do $$ declare d text; begin
  d := pg_get_functiondef('public.get_list(text)'::regprocedure);
  if position('k.created_at > c.created_at' in d) = 0 then raise exception 'get_list has changed, not patching'; end if;
  d := replace(d, 'k.created_at > c.created_at', 'k.created_at > least(c.created_at, now() - interval ''90 days'')');
  execute d;
  d := pg_get_functiondef('public.make_area_campaign(bigint,integer,text[])'::regprocedure);
  if position('where zs is null or zone_code(p.zone) = any(zs);' in d) = 0 then raise exception 'make_area_campaign has changed, not patching'; end if;
  d := replace(d, 'where zs is null or zone_code(p.zone) = any(zs);',
    'where (zs is null or zone_code(p.zone) = any(zs))
    and not exists (select 1 from calls k where k.property_id = c.id and k.created_at > now() - interval ''90 days'');');
  execute d;
end $$;
