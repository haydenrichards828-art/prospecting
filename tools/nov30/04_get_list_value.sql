-- get_list returns the home's value (set by hand) for the call screen
do $$ declare d text; begin
  d := pg_get_functiondef('public.get_list(text)'::regprocedure);
  if position('property_values' in d) = 0 then
    d := replace(d, 'cn.notes crm_notes, pf.extra' || chr(10), 'cn.notes crm_notes, pf.extra, pv.value value_est, pv.set_at value_at' || chr(10));
    d := replace(d, 'left join property_facts pf on pf.property_id = p.id' || chr(10), 'left join property_facts pf on pf.property_id = p.id' || chr(10) || '    left join property_values pv on pv.property_id = p.id' || chr(10));
    if position('property_values pv' in d) = 0 or position('pv.value value_est' in d) = 0 then raise exception 'get_list patch did not apply'; end if;
    execute d;
  end if; end $$;
