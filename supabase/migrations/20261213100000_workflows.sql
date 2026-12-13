-- Workflows (13 Dec, from the workflow audit): a template is a set of steps, each naming who does it and which steps
-- it waits for. Starting one copies the steps into a workflow, so later template edits never change running work.
-- Steps live as JSON on the workflow: [{id, name, who, waits: [ids], state, note, done_at, done_by}]. The boards
-- function is the only writer; the browser never reads these tables directly.
create table if not exists public.workflow_templates (
  id bigint generated always as identity primary key,
  key text unique,
  name text not null,
  icon text not null default 'check',
  steps jsonb not null default '[]',
  archived boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create table if not exists public.workflows (
  id bigint generated always as identity primary key,
  template_id bigint references public.workflow_templates(id),
  name text not null,
  icon text not null default 'check',
  property_id bigint,
  address text,
  steps jsonb not null default '[]',
  status text not null default 'running' check (status in ('running', 'done', 'archived')),
  started_at timestamptz not null default now(),
  done_at timestamptz,
  updated_at timestamptz not null default now()
);
create index if not exists workflows_status on public.workflows (status, updated_at desc);
revoke all on public.workflow_templates from anon, authenticated;
revoke all on public.workflows from anon, authenticated;
alter table public.workflow_templates enable row level security;
alter table public.workflows enable row level security;

insert into public.workflow_templates (key, name, icon, steps) values
('photos', 'Photos and floor plan', 'camera', '[
  {"id":"a","name":"Book the photographer","who":"Associate","waits":[]},
  {"id":"b","name":"Send the vendor the styling list","who":"Agent","waits":[]},
  {"id":"c","name":"Photo day","who":"Agent","waits":["a","b"]},
  {"id":"d","name":"Floor plan drawn","who":"Associate","waits":["c"]},
  {"id":"e","name":"Vendor approves the photos","who":"Agent","waits":["c"]},
  {"id":"f","name":"Upload to the portals","who":"Associate","waits":["d","e"]}]'),
('signboard', 'Signboard', 'flag', '[
  {"id":"a","name":"Order the signboard","who":"Associate","waits":[]},
  {"id":"b","name":"Vendor approves the board proof","who":"Agent","waits":["a"]},
  {"id":"c","name":"Board installed","who":"Associate","waits":["b"]},
  {"id":"d","name":"Sold sticker on the board","who":"Associate","waits":["c"]}]'),
('openhome', 'Open home', 'house', '[
  {"id":"a","name":"Agree the open home time with the vendor","who":"Agent","waits":[]},
  {"id":"b","name":"List the time on the portals","who":"Associate","waits":["a"]},
  {"id":"c","name":"Print brochures and the sign in sheet","who":"Associate","waits":["a"]},
  {"id":"d","name":"Put out the A frame signs","who":"Associate","waits":["a"]},
  {"id":"e","name":"Run the open home","who":"Agent","waits":["b","c","d"]},
  {"id":"f","name":"Follow up everyone who came","who":"Agent","waits":["e"]},
  {"id":"g","name":"Send the vendor feedback","who":"Agent","waits":["e"]}]'),
('task', 'Single task', 'check', '[{"id":"a","name":"Task","who":"","waits":[]}]')
on conflict (key) do nothing;
