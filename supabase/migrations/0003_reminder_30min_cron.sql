-- Configurações do usuário root (dono do app) para lembrete automático
create table if not exists public.app_settings (
  practitioner_id uuid primary key references auth.users(id) on delete cascade,
  reminder_enabled boolean not null default true,
  reminder_minutes_before int not null default 30 check (reminder_minutes_before between 5 and 240),
  reminder_template text not null default 'Olá, {nome}! 😊 Seu atendimento de Fisioterapia Pélvica está marcado para daqui a {minutos} minutos ({horario}). Estamos te aguardando! (Mensagem automática)',
  updated_at timestamptz not null default now()
);

alter table public.app_settings enable row level security;

create policy "app_settings_select_own" on public.app_settings
  for select using (auth.uid() = practitioner_id);

create policy "app_settings_upsert_own" on public.app_settings
  for all using (auth.uid() = practitioner_id);

-- Controle para não enviar lembrete duplicado
alter table public.appointments
  add column if not exists reminder_sent_at timestamptz;

-- Cron a cada 5 minutos no Supabase para disparar lembretes antes do atendimento
select cron.schedule(
  'appointment-reminder-cron',
  '*/5 * * * *',
  $$
  select net.http_post(
    url := current_setting('app.settings.edge_function_url') || '/appointment-reminder',
    headers := jsonb_build_object(
      'Content-Type', 'application/json',
      'Authorization', 'Bearer ' || current_setting('app.settings.service_role_key')
    ),
    body := '{}'::jsonb
  );
  $$
);
