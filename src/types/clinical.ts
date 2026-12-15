export type AppointmentStatus =
  | 'a_confirmar'
  | 'confirmado'
  | 'avaliacao'
  | 'faltou'
  | 'liberada'
  | 'nao_atendo_mais';

export interface Patient {
  id: string;
  fullName: string;
  phoneWhatsapp: string;
  planType?: string;
  birthDate?: string;
  mainComplaint?: string;
}

export interface Appointment {
  id: string;
  patientId: string;
  patientName: string;
  patientPhone: string;
  planType?: string;
  scheduledAt: string; // ISO string
  durationMinutes: number;
  status: AppointmentStatus;
  attendanceFrequency?: string;
  notes?: string;
  whatsappSentAt?: string;
}

export interface PelvicRecord {
  id: string;
  patientId: string;
  anamnesis?: string;
  oxfordGrade?: number; // 0-5
  perfectP?: number; // 0-5
  perfectE?: number; // 0-10
  perfectR?: number; // 0-10
  perfectF?: number; // 0-20
  perfectEct?: string;
  evaScore?: number; // 0-10
  clinicalNotes: string;
  recordedAt: string; // ISO string
}
