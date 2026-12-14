-- Dra. Ana Carolina — Schema Inicial (Fase 1 MVP)
-- Conformidade LGPD: RLS por profissional + Audit Log imutável

create extension if not exists "pgcrypto";

-- 1. Pacientes
create table if not exists public.patients (
  id uuid primary key default gen_random_uuid(),
  practitioner_id uuid not null references auth.users(id) on delete cascade,
  full_name text not null,
  phone_whatsapp text not null,
  birth_date date,
  main_complaint text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

alter table public.patients enable row level security;

create policy "patients_select_own" on public.patients
  for select using (auth.uid() = practitioner_id);

create policy "patients_insert_own" on public.patients
  for insert with check (auth.uid() = practitioner_id);

create policy "patients_update_own" on public.patients
  for update using (auth.uid() = practitioner_id);

-- 2. Agendamentos
create type public.appointment_status as enum (
  'pending',
  'awaiting',
  'confirmed',
  'reschedule'
);

create table if not exists public.appointments (
  id uuid primary key default gen_random_uuid(),
  practitioner_id uuid not null references auth.users(id) on delete cascade,
  patient_id uuid not null references public.patients(id) on delete cascade,
  scheduled_at timestamptz not null,
  duration_minutes int not null default 50,
  status public.appointment_status not null default 'pending',
  notes text,
  whatsapp_sent_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_appointments_practitioner_date
  on public.appointments (practitioner_id, scheduled_at);

alter table public.appointments enable row level security;

create policy "appointments_select_own" on public.appointments
  for select using (auth.uid() = practitioner_id);

create policy "appointments_insert_own" on public.appointments
  for insert with check (auth.uid() = practitioner_id);

create policy "appointments_update_own" on public.appointments
  for update using (auth.uid() = practitioner_id);

-- 3. Prontuário Pélvico (Anamnese, Oxford, PERFECT, EVA e Evoluções)
create table if not exists public.pelvic_records (
  id uuid primary key default gen_random_uuid(),
  practitioner_id uuid not null references auth.users(id) on delete cascade,
  patient_id uuid not null references public.patients(id) on delete cascade,
  anamnesis text,
  oxford_grade smallint check (oxford_grade between 0 and 5),
  perfect_p smallint check (perfect_p between 0 and 5),
  perfect_e smallint check (perfect_e between 0 and 10),
  perfect_r smallint check (perfect_r between 0 and 10),
  perfect_f smallint check (perfect_f between 0 and 20),
  perfect_ect text,
  eva_score smallint check (eva_score between 0 and 10),
  clinical_notes text not null,
  recorded_at timestamptz not null default now()
);

create index if not exists idx_pelvic_records_patient
  on public.pelvic_records (patient_id, recorded_at desc);

alter table public.pelvic_records enable row level security;

create policy "pelvic_records_select_own" on public.pelvic_records
  for select using (auth.uid() = practitioner_id);

create policy "pelvic_records_insert_own" on public.pelvic_records
  for insert with check (auth.uid() = practitioner_id);

-- 4. Audit Log Imutável (LGPD)
create table if not exists public.audit_logs (
  id uuid primary key default gen_random_uuid(),
  practitioner_id uuid not null references auth.users(id) on delete cascade,
  action text not null,
  entity_type text not null,
  entity_id uuid,
  metadata jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);

alter table public.audit_logs enable row level security;

create policy "audit_logs_select_own" on public.audit_logs
  for select using (auth.uid() = practitioner_id);

create policy "audit_logs_insert_own" on public.audit_logs
  for insert with check (auth.uid() = practitioner_id);
