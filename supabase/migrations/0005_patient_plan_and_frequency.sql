-- Adiciona convênio/plano em patients e frequência de atendimento em appointments
alter table public.patients
  add column if not exists plan_type text default 'Particular';

alter table public.appointments
  add column if not exists attendance_frequency text;
