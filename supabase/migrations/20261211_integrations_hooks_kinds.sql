alter table agency_integrations drop constraint agency_integrations_kind_check;
alter table agency_integrations add constraint agency_integrations_kind_check check (kind = any (array['agentbox','rex','vaultre','rpdata','pricefinder','dncr','bluebubbles','google','stripe','calendar','leadform','workmail','zapier','slack','notion']));
revoke all on public.agency_integrations from anon;
