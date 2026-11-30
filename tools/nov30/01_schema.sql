-- 30 Nov: tags on leads, a value for any home, a bin for deleted leads and pipeline entries,
-- and listings remember which fields Marlowe changed by hand so the nightly website sync keeps them.
alter table leads add column if not exists tags text[] not null default '{}';

create table if not exists property_values (
  property_id bigint primary key references properties(id) on delete cascade,
  value numeric not null check (value > 0),
  set_at timestamptz not null default now(),
  agency_id uuid default '00000000-0000-4000-8000-000000000001'::uuid references agencies(id));
alter table property_values enable row level security;
revoke all on property_values from anon, authenticated;

create table if not exists trash (
  id bigserial primary key,
  kind text not null,
  ref text,
  data jsonb not null,
  deleted_at timestamptz not null default now(),
  restored_at timestamptz,
  agency_id uuid default '00000000-0000-4000-8000-000000000001'::uuid references agencies(id));
alter table trash enable row level security;
revoke all on trash from anon, authenticated;

alter table listings add column if not exists locked text[] not null default '{}';
alter table listings add column if not exists src jsonb;
update listings set src = jsonb_build_object('address',address,'suburb',suburb,'price_text',price_text,'price_min',price_min,'price_max',price_max,
  'beds',beds,'baths',baths,'cars',cars,'ptype',ptype,'land',land,'url',url,'photo',photo)
where ext_id is not null and src is null;
