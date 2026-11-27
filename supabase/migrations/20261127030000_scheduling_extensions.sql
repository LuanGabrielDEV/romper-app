-- =============================================================================
-- Romper por Dentro — extensões para rotinas agendadas (usadas a partir da S3)
-- pg_cron: agenda billing-retry, lembretes, exclusões e expurgos.
-- pg_net:  o cron chama as Edge Functions por HTTP.
-- Condicional: no Postgres local dos testes essas extensões não existem.
-- =============================================================================
do $$
begin
  if exists (select 1 from pg_available_extensions where name = 'pg_cron') then
    create extension if not exists pg_cron with schema pg_catalog;
  end if;
  if exists (select 1 from pg_available_extensions where name = 'pg_net') then
    create extension if not exists pg_net with schema extensions;
  end if;
end;
$$;
