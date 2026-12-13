-- 13 Dec 2026: a second phone number on a person was glued onto the first ("0412345678, 0413111222" became
-- "04123456780413111222"). Each number is now tidied on its own and kept, in the order typed.
create or replace function public.norm_phones(p text) returns text language sql immutable set search_path to 'public', 'extensions' as $f$
  select nullif(string_agg(n, ', ' order by i), '') from (
    select distinct on (n) n, i from (
      select coalesce(norm_phone(trim(x)), nullif(trim(x), '')) n, i
      from regexp_split_to_table(coalesce(p, ''), '\s*(,|;|/|&|\s+or\s+|\s+and\s+)\s*') with ordinality t(x, i)) a
    where n is not null order by n, i) b
$f$;
-- leads_link_property: new.phone := coalesce(norm_phones(new.phone), new.phone)   (was norm_phone)
