-- Workflow engine (13 Dec, from the workflow audit): one place marks a step done, checks what waits on it, flips those
-- to ready, stamps when they became ready (for "due within so many days"), and writes the activity log. The boards
-- function calls these; nothing else writes workflows.
-- Step JSON: {id, name, who, waits[], state (done|skipped|stuck), note, reason, done_at, ready_at, needs_doc, due_days, files[]}
alter table public.workflows add column if not exists activity jsonb not null default '[]';
alter table public.workflows add column if not exists files jsonb not null default '[]';

-- private store for workflow documents: contracts, photos, floor plans. Only the boards function hands out links.
insert into storage.buckets (id, name, public, file_size_limit)
values ('workflow-files', 'workflow-files', false, 26214400)
on conflict (id) do nothing;

create or replace function public.wf_finished(s jsonb) returns boolean language sql immutable as
$$ select coalesce(s->>'state', '') in ('done', 'skipped') $$;

-- stamps ready_at on steps whose waits are all finished, and clears it from steps that are waiting again
create or replace function public.wf_fix(p jsonb) returns jsonb language plpgsql set search_path = public as $$
declare out jsonb := '[]'; s jsonb; ready boolean;
begin
  for s in select value from jsonb_array_elements(coalesce(p, '[]')) loop
    ready := not exists (select 1 from jsonb_array_elements_text(coalesce(s->'waits', '[]')) w
      where exists (select 1 from jsonb_array_elements(p) x where x->>'id' = w and not wf_finished(x)));
    if not wf_finished(s) and ready and s->>'ready_at' is null then s := s || jsonb_build_object('ready_at', now());
    elsif not wf_finished(s) and not ready then s := s - 'ready_at'; end if;
    out := out || jsonb_build_array(s);
  end loop;
  return out;
end $$;

-- saves steps on a workflow: works out ready steps, finishes or reopens the workflow, adds to the activity log
create or replace function public.wf_save(p_id bigint, p_steps jsonb, p_act jsonb default '[]', p_name text default null) returns jsonb
language plpgsql set search_path = public as $$
declare w workflows; st jsonb := wf_fix(p_steps); all_done boolean;
begin
  all_done := jsonb_array_length(st) > 0 and not exists (select 1 from jsonb_array_elements(st) x where not wf_finished(x));
  update workflows set steps = st, name = coalesce(nullif(trim(p_name), ''), name),
    status = case when status = 'archived' then 'archived' when all_done then 'done' else 'running' end,
    done_at = case when all_done then coalesce(done_at, now()) else null end, updated_at = now(),
    activity = (select coalesce(jsonb_agg(a order by n), '[]') from (select a, n from jsonb_array_elements(activity || p_act) with ordinality t(a, n) order by n desc limit 300) z)
  where id = p_id returning * into w;
  if not found then raise exception 'That workflow has gone'; end if;
  return to_jsonb(w);
end $$;

create or replace function public.wf_start(p_template bigint, p_name text, p_icon text, p_address text, p_property bigint, p_steps jsonb) returns jsonb
language plpgsql set search_path = public as $$
declare nid bigint;
begin
  insert into workflows (template_id, name, icon, address, property_id, steps, activity)
  values (p_template, p_name, coalesce(p_icon, 'check'), nullif(trim(p_address), ''), p_property, '[]',
          jsonb_build_array(jsonb_build_object('at', now(), 'what', 'started')))
  returning id into nid;
  return wf_save(nid, p_steps);
end $$;

-- done, skipped, stuck (with a reason) or open again; who and note change on their own
create or replace function public.wf_step(p_id bigint, p_step text, p_state text default null, p_reason text default null, p_who text default null, p_note text default null)
returns jsonb language plpgsql set search_path = public as $$
declare w workflows; steps jsonb; s jsonb; i int; act jsonb := '[]'; changed boolean := true; x jsonb; j int; nm text;
begin
  select * into w from workflows where id = p_id for update;
  if not found then raise exception 'That workflow has gone'; end if;
  steps := w.steps;
  select (n - 1)::int into i from jsonb_array_elements(steps) with ordinality t(v, n) where v->>'id' = p_step;
  if i is null then raise exception 'That step has gone'; end if;
  s := steps->i; nm := s->>'name';
  if p_state is not null then
    if p_state not in ('done', 'skipped', 'stuck', 'open') then raise exception 'Unknown step state'; end if;
    if p_state in ('done', 'skipped') and exists (select 1 from jsonb_array_elements_text(coalesce(s->'waits', '[]')) wt
        where exists (select 1 from jsonb_array_elements(steps) y where y->>'id' = wt and not wf_finished(y))) then
      raise exception 'That step is still waiting on another'; end if;
    if p_state = 'done' and coalesce((s->>'needs_doc')::boolean, false) and jsonb_array_length(coalesce(s->'files', '[]')) = 0 then
      raise exception 'Attach the file first'; end if;
    if p_state = 'open' then s := s - 'state' - 'done_at' - 'reason';
    elsif p_state = 'stuck' then s := (s - 'done_at') || jsonb_build_object('state', 'stuck', 'reason', coalesce(nullif(left(trim(p_reason), 200), ''), 'No reason given'));
    else s := (s - 'reason') || jsonb_build_object('state', p_state, 'done_at', now()); end if;
    act := act || jsonb_build_array(jsonb_build_object('at', now(), 'step', nm, 'what', case p_state when 'open' then 'reopened' else p_state end)
      || case when p_state = 'stuck' then jsonb_build_object('detail', s->>'reason') else '{}' end);
  end if;
  if p_who is not null and coalesce(s->>'who', '') <> left(trim(p_who), 40) then
    s := s || jsonb_build_object('who', left(trim(p_who), 40));
    act := act || jsonb_build_array(jsonb_build_object('at', now(), 'step', nm, 'what', 'given to', 'detail', coalesce(nullif(left(trim(p_who), 40), ''), 'anyone')));
  end if;
  if p_note is not null then
    if trim(p_note) = '' then s := s - 'note'; else s := s || jsonb_build_object('note', left(trim(p_note), 500)); end if;
  end if;
  steps := jsonb_set(steps, array[i::text], s);
  -- reopening a step pulls back every finished step after it, all the way down
  if p_state = 'open' then
    while changed loop changed := false;
      for j in 0 .. jsonb_array_length(steps) - 1 loop x := steps->j;
        if wf_finished(x) and exists (select 1 from jsonb_array_elements_text(coalesce(x->'waits', '[]')) wt
            where exists (select 1 from jsonb_array_elements(steps) y where y->>'id' = wt and not wf_finished(y))) then
          steps := jsonb_set(steps, array[j::text], x - 'state' - 'done_at'); changed := true; end if;
      end loop; end loop;
  end if;
  return wf_save(p_id, steps, act);
end $$;

-- a file on a step (or on the workflow when p_step is null); p_remove takes the file at that path off
create or replace function public.wf_file(p_id bigint, p_step text, p_file jsonb, p_remove text default null) returns jsonb
language plpgsql set search_path = public as $$
declare w workflows; steps jsonb; i int; s jsonb; nm text;
begin
  select * into w from workflows where id = p_id for update;
  if not found then raise exception 'That workflow has gone'; end if;
  if p_step is null then
    update workflows set files = case when p_remove is not null then (select coalesce(jsonb_agg(f), '[]') from jsonb_array_elements(files) f where f->>'path' <> p_remove)
      else files || jsonb_build_array(p_file) end where id = p_id;
    return wf_save(p_id, w.steps, jsonb_build_array(jsonb_build_object('at', now(), 'what', case when p_remove is null then 'file added' else 'file removed' end, 'detail', coalesce(p_file->>'name', ''))));
  end if;
  steps := w.steps;
  select (n - 1)::int into i from jsonb_array_elements(steps) with ordinality t(v, n) where v->>'id' = p_step;
  if i is null then raise exception 'That step has gone'; end if;
  s := steps->i; nm := s->>'name';
  if p_remove is not null then s := jsonb_set(s, '{files}', (select coalesce(jsonb_agg(f), '[]') from jsonb_array_elements(coalesce(s->'files', '[]')) f where f->>'path' <> p_remove));
  else s := jsonb_set(s, '{files}', coalesce(s->'files', '[]') || jsonb_build_array(p_file)); end if;
  return wf_save(p_id, jsonb_set(steps, array[i::text], s), jsonb_build_array(jsonb_build_object('at', now(), 'step', nm,
    'what', case when p_remove is null then 'file added' else 'file removed' end, 'detail', coalesce(p_file->>'name', ''))));
end $$;

-- holidays or someone leaving: every open step given to one person goes to another, across all running workflows
create or replace function public.wf_reassign_all(p_from text, p_to text) returns integer language plpgsql set search_path = public as $$
declare w record; st jsonb; j int; n int := 0; moved int;
begin
  for w in select wf.id, wf.steps from workflows wf where wf.status = 'running' for update loop
    st := w.steps; moved := 0;
    for j in 0 .. jsonb_array_length(st) - 1 loop
      if not wf_finished(st->j) and lower(coalesce(st->j->>'who', '')) = lower(trim(p_from)) then
        st := jsonb_set(st, array[j::text, 'who'], to_jsonb(left(trim(p_to), 40))); moved := moved + 1; end if;
    end loop;
    if moved > 0 then perform wf_save(w.id, st, jsonb_build_array(jsonb_build_object('at', now(), 'what', 'given to', 'detail', left(trim(p_to), 40) || ' (from ' || trim(p_from) || ')'))); n := n + moved; end if;
  end loop;
  return n;
end $$;

revoke all on function public.wf_fix(jsonb), public.wf_save(bigint, jsonb, jsonb, text), public.wf_start(bigint, text, text, text, bigint, jsonb),
  public.wf_step(bigint, text, text, text, text, text), public.wf_file(bigint, text, jsonb, text), public.wf_reassign_all(text, text) from public, anon, authenticated;

alter table public.workflow_templates add column if not exists sort int not null default 0;
