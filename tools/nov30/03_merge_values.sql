-- merge_property carries a home's value across when two copies of a home are merged
do $$ declare d text; begin
  d := pg_get_functiondef('public.merge_property(bigint,bigint,text)'::regprocedure);
  if position('property_values' in d) = 0 then
    d := replace(d, '''nophone_skips'']', '''nophone_skips'',''property_values'']');
    if position('property_values' in d) = 0 then raise exception 'merge_property list not found'; end if;
    execute d;
  end if; end $$;
