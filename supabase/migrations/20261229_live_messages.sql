-- A new message tells every open copy of the app straight away (the signal carries no data, only "msgs").
create trigger live_ib_msgs after insert or update on public.ib_msgs for each statement execute function public.live_ping('msgs');
