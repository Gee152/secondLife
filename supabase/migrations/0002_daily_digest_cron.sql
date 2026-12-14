-- Agendamento diário às 05:00 AM (America/Sao_Paulo = 08:00 UTC)
-- Requer extensões pg_cron e pg_net habilitadas no Supabase

create extension if not exists pg_cron;
create extension if not exists pg_net;

select cron.schedule(
  'daily-confirmed-digest-5am',
  '0 8 * * *',
  $$
  select net.http_post(
    url := current_setting('app.settings.edge_function_url') || '/daily-confirmed-digest',
    headers := jsonb_build_object(
      'Content-Type', 'application/json',
      'Authorization', 'Bearer ' || current_setting('app.settings.service_role_key')
    ),
    body := '{}'::jsonb
  );
  $$
);
