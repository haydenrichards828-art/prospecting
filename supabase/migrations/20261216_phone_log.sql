-- 16 Dec 2026 (Hayden: "connect call history to prospect so if someone calls a lead but its not in the app theres no issue")
-- Calls from Marlowe's iPhone, copied to her Mac by Apple and sent here by a small helper on the Mac every few minutes.
-- Adds two tables and a function. Changes nothing that exists, except that an answered call of 20 seconds or more to a lead's
-- number moves that lead's "last spoke" date forward (never back).
create table if not exists public.phone_log (
  id bigserial primary key,
  at timestamptz not null,
  phone text not null,
  direction text not null check (direction in ('out', 'in')),
  seconds int not null default 0,
  answered boolean,
  source text not null default 'mac',
  created_at timestamptz not null default now(),
  unique (phone, at)
);
create index if not exists phone_log_at on public.phone_log (at desc);
create index if not exists phone_log_phone on public.phone_log (phone);
create table if not exists public.phone_log_keys (
  hash text primary key,
  label text,
  created_at timestamptz not null default now(),
  last_seen timestamptz
);
alter table public.phone_log enable row level security;
alter table public.phone_log_keys enable row level security;
revoke all on public.phone_log from anon, authenticated;
revoke all on public.phone_log_keys from anon, authenticated;
revoke all on sequence public.phone_log_id_seq from anon, authenticated;

-- a real conversation with someone who is a lead counts as speaking to them
create or replace function public.phone_log_spoke() returns trigger language plpgsql security definer set search_path = public, extensions as $$
begin
  if new.seconds >= 20 and coalesce(new.answered, true) then
    update leads set last_contact = greatest(coalesce(last_contact, '1900-01-01'::date), (new.at at time zone 'Australia/Sydney')::date)
     where position(new.phone in regexp_replace(coalesce(phone, ''), '\D', '', 'g')) > 0
       and (last_contact is null or last_contact < (new.at at time zone 'Australia/Sydney')::date);
  end if;
  return new;
end $$;
drop trigger if exists phone_log_spoke on public.phone_log;
create trigger phone_log_spoke after insert on public.phone_log for each row execute function public.phone_log_spoke();

-- the last few days of calls, each with who it was (a lead, or the owner of a home on the list), or nobody
create or replace function public.phone_log_recent(p_days int default 7) returns json language sql stable security definer set search_path = public, extensions as $$
  select coalesce(json_agg(x order by x.at desc), '[]'::json) from (
    select c.at, c.phone, c.direction, c.seconds, c.answered,
      (select l.id from leads l where position(c.phone in regexp_replace(coalesce(l.phone, ''), '\D', '', 'g')) > 0 order by l.updated_at desc nulls last limit 1) lead_id,
      (select l.name from leads l where position(c.phone in regexp_replace(coalesce(l.phone, ''), '\D', '', 'g')) > 0 order by l.updated_at desc nulls last limit 1) lead_name,
      (select p.id from properties p where c.phone in (p.phone, p.phone2, p.phone3) limit 1) property_id,
      (select coalesce(p.owner_name, '') || '|' || concat_ws(' ', nullif(p.unit, '') || '/', p.house_number, p.street) || ', ' || p.suburb from properties p where c.phone in (p.phone, p.phone2, p.phone3) limit 1) home
    from phone_log c where c.at > now() - make_interval(days => greatest(1, least(p_days, 60))) order by c.at desc limit 300) x $$;
revoke all on function public.phone_log_recent(int) from anon, authenticated;
revoke all on function public.phone_log_spoke() from anon, authenticated;
