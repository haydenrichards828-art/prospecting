-- Supabase security advisor warnings (13 Dec, Hayden: yes).
-- 1. Five routines didn't pin where they look up other names; a routine that does can't be tricked by a look alike
--    placed earlier in the lookup path.
alter function public.appr_fu_at(date, integer) set search_path = public;
alter function public.appr_fu_note(integer) set search_path = public;
alter function public.home_kind(text, text, text) set search_path = public;
alter function public.home_kind(text, text, text, text) set search_path = public;
alter function public.zone_code(text) set search_path = public;

-- 2. pg_net (how schedules call the server functions) moves out of the shared public area into extensions. It can't be
--    moved in place, so it is removed and added again in one step. Nothing else depends on it (checked), its own functions
--    stay at net.http_post, so every schedule keeps working unchanged.
drop extension if exists pg_net;
create extension pg_net schema extensions;
