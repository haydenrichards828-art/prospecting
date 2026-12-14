-- 14 Dec, live updates for Tasks (applied): a change to a workflow or template pings open copies of the app, the same
-- data-free signal leads and the pipeline already send (live_ping swallows any error, so a save never fails on it)
drop trigger if exists live_workflows on public.workflows;
create trigger live_workflows after insert or delete or update on public.workflows for each statement execute function live_ping('boards');
drop trigger if exists live_workflow_templates on public.workflow_templates;
create trigger live_workflow_templates after insert or delete or update on public.workflow_templates for each statement execute function live_ping('boards');
