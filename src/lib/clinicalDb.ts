import type {
  Appointment,
  AppointmentStatus,
  PelvicRecord,
} from '../types/clinical';
import { supabase } from './supabase';

type DbStatus = 'pending' | 'awaiting' | 'confirmed' | 'reschedule';

const TO_DB_STATUS: Record<AppointmentStatus, DbStatus> = {
  a_confirmar: 'pending',
  avaliacao: 'awaiting',
  confirmado: 'confirmed',
  faltou: 'reschedule',
  liberada: 'reschedule',
  nao_atendo_mais: 'reschedule',
};

const FROM_DB_STATUS: Record<DbStatus, AppointmentStatus> = {
  pending: 'a_confirmar',
  awaiting: 'avaliacao',
  confirmed: 'confirmado',
  reschedule: 'faltou',
};

const isUuid = (value: string): boolean =>
  /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(
    value
  );

export async function loadClinicalData(practitionerId: string): Promise<{
  appointments: Appointment[];
  records: PelvicRecord[];
}> {
  if (!supabase || !isUuid(practitionerId)) {
    return { appointments: [], records: [] };
  }

  const [{ data: aptRows, error: aptErr }, { data: recRows, error: recErr }] =
    await Promise.all([
      supabase
        .from('appointments')
        .select(
          'id, patient_id, scheduled_at, duration_minutes, status, notes, whatsapp_sent_at, patients(full_name, phone_whatsapp)'
        )
        .eq('practitioner_id', practitionerId)
        .order('scheduled_at', { ascending: true }),
      supabase
        .from('pelvic_records')
        .select(
          'id, patient_id, anamnesis, oxford_grade, perfect_p, perfect_e, perfect_r, perfect_f, perfect_ect, eva_score, clinical_notes, recorded_at'
        )
        .eq('practitioner_id', practitionerId)
        .order('recorded_at', { ascending: false }),
    ]);

  if (aptErr) throw aptErr;
  if (recErr) throw recErr;

  const appointments: Appointment[] = (aptRows ?? []).map((row: any) => {
    const patient = Array.isArray(row.patients) ? row.patients[0] : row.patients;
    return {
      id: row.id,
      patientId: row.patient_id,
      patientName: patient?.full_name ?? 'Paciente',
      patientPhone: patient?.phone_whatsapp ?? '',
      scheduledAt: row.scheduled_at,
      durationMinutes: row.duration_minutes ?? 40,
      status: FROM_DB_STATUS[row.status as DbStatus] ?? 'a_confirmar',
      notes: row.notes ?? undefined,
      whatsappSentAt: row.whatsapp_sent_at ?? undefined,
    };
  });

  const records: PelvicRecord[] = (recRows ?? []).map((row: any) => ({
    id: row.id,
    patientId: row.patient_id,
    anamnesis: row.anamnesis ?? undefined,
    oxfordGrade: row.oxford_grade ?? undefined,
    perfectP: row.perfect_p ?? undefined,
    perfectE: row.perfect_e ?? undefined,
    perfectR: row.perfect_r ?? undefined,
    perfectF: row.perfect_f ?? undefined,
    perfectEct: row.perfect_ect ?? undefined,
    evaScore: row.eva_score ?? undefined,
    clinicalNotes: row.clinical_notes,
    recordedAt: row.recorded_at,
  }));

  return { appointments, records };
}

export async function saveAppointmentToDb(
  practitionerId: string,
  appointment: Appointment
): Promise<Appointment> {
  if (!supabase || !isUuid(practitionerId)) {
    return appointment;
  }

  let patientId = appointment.patientId;
  if (isUuid(patientId)) {
    const { error: patUpdateErr } = await supabase
      .from('patients')
      .update({
        full_name: appointment.patientName,
        phone_whatsapp: appointment.patientPhone,
        updated_at: new Date().toISOString(),
      })
      .eq('id', patientId)
      .eq('practitioner_id', practitionerId);
    if (patUpdateErr) throw patUpdateErr;
  } else {
    const { data: patData, error: patInsertErr } = await supabase
      .from('patients')
      .insert({
        practitioner_id: practitionerId,
        full_name: appointment.patientName,
        phone_whatsapp: appointment.patientPhone,
      })
      .select('id')
      .single();
    if (patInsertErr) throw patInsertErr;
    patientId = patData.id;
  }

  const payload = {
    practitioner_id: practitionerId,
    patient_id: patientId,
    scheduled_at: appointment.scheduledAt,
    duration_minutes: appointment.durationMinutes,
    status: TO_DB_STATUS[appointment.status],
    notes: appointment.notes ?? null,
    whatsapp_sent_at: appointment.whatsappSentAt ?? null,
  };

  if (isUuid(appointment.id)) {
    const { error: aptUpdateErr } = await supabase
      .from('appointments')
      .update({ ...payload, updated_at: new Date().toISOString() })
      .eq('id', appointment.id)
      .eq('practitioner_id', practitionerId);
    if (aptUpdateErr) throw aptUpdateErr;
    return { ...appointment, patientId };
  }

  const { data: aptData, error: aptInsertErr } = await supabase
    .from('appointments')
    .insert(payload)
    .select('id')
    .single();
  if (aptInsertErr) throw aptInsertErr;

  return {
    ...appointment,
    id: aptData.id,
    patientId,
  };
}

export async function updateAppointmentStatusInDb(
  practitionerId: string,
  appointmentId: string,
  status: AppointmentStatus,
  whatsappSentAt?: string
): Promise<void> {
  if (!supabase || !isUuid(practitionerId) || !isUuid(appointmentId)) return;

  const updatePayload: Record<string, unknown> = {
    status: TO_DB_STATUS[status],
    updated_at: new Date().toISOString(),
  };
  if (whatsappSentAt) {
    updatePayload.whatsapp_sent_at = whatsappSentAt;
  }

  const { error } = await supabase
    .from('appointments')
    .update(updatePayload)
    .eq('id', appointmentId)
    .eq('practitioner_id', practitionerId);
  if (error) throw error;
}

export async function savePelvicRecordToDb(
  practitionerId: string,
  record: PelvicRecord
): Promise<PelvicRecord> {
  if (!supabase || !isUuid(practitionerId) || !isUuid(record.patientId)) {
    return record;
  }

  const { data, error } = await supabase
    .from('pelvic_records')
    .insert({
      practitioner_id: practitionerId,
      patient_id: record.patientId,
      anamnesis: record.anamnesis ?? null,
      oxford_grade: record.oxfordGrade ?? null,
      perfect_p: record.perfectP ?? null,
      perfect_e: record.perfectE ?? null,
      perfect_r: record.perfectR ?? null,
      perfect_f: record.perfectF ?? null,
      perfect_ect: record.perfectEct ?? null,
      eva_score: record.evaScore ?? null,
      clinical_notes: record.clinicalNotes,
      recorded_at: record.recordedAt,
    })
    .select('id')
    .single();

  if (error) throw error;
  return { ...record, id: data.id };
}
