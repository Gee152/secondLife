import type { Appointment, PelvicRecord } from '../types/clinical';

function isoAtOffset(daysOffset: number, hour: number, minute: number): string {
  const d = new Date();
  d.setDate(d.getDate() + daysOffset);
  d.setHours(hour, minute, 0, 0);
  return d.toISOString();
}

export const INITIAL_APPOINTMENTS: Appointment[] = [
  {
    id: 'apt-1',
    patientId: 'pat-1',
    patientName: 'Ana Lúcia',
    patientPhone: '81999991111',
    planType: 'Particular',
    scheduledAt: isoAtOffset(1, 7, 0),
    durationMinutes: 40,
    status: 'confirmado',
    notes: 'Sessão 07:00–07:40',
  },
  {
    id: 'apt-2',
    patientId: 'pat-2',
    patientName: 'Fernanda (D)',
    patientPhone: '81999992222',
    planType: 'Unimed',
    scheduledAt: isoAtOffset(1, 8, 20),
    durationMinutes: 40,
    status: 'a_confirmar',
    notes: 'Diástase abdominal',
  },
  {
    id: 'apt-3',
    patientId: 'pat-3',
    patientName: 'Maria Fernanda (DP)',
    patientPhone: '81999993333',
    planType: 'Particular',
    scheduledAt: isoAtOffset(1, 10, 20),
    durationMinutes: 40,
    status: 'a_confirmar',
    notes: 'Dor pélvica · Relógio pélvico + EVA',
  },
  {
    id: 'apt-4',
    patientId: 'pat-4',
    patientName: 'Caroline Goulart (av)',
    patientPhone: '81999994444',
    planType: 'Unimed',
    scheduledAt: isoAtOffset(1, 11, 0),
    durationMinutes: 40,
    status: 'avaliacao',
    notes: 'Encaixe exclusivo do dia',
  },
  {
    id: 'apt-5',
    patientId: 'pat-5',
    patientName: 'Sideria Leal Esteves (DA)',
    patientPhone: '81999995555',
    planType: 'Unimed',
    scheduledAt: isoAtOffset(0, 15, 40),
    durationMinutes: 40,
    status: 'confirmado',
    notes: 'Dor anorretal · Constipação',
  },
  {
    id: 'apt-6',
    patientId: 'pat-6',
    patientName: 'Irani Barros (IA)',
    patientPhone: '81999996666',
    planType: 'Unimed',
    scheduledAt: isoAtOffset(0, 14, 20),
    durationMinutes: 40,
    status: 'confirmado',
    notes: 'Incontinência anal · Hipotonia esfincteriana',
  },
  {
    id: 'apt-7',
    patientId: 'pat-7',
    patientName: 'Julia Helen (DP)',
    patientPhone: '81999997777',
    planType: 'Particular',
    scheduledAt: isoAtOffset(2, 13, 0),
    durationMinutes: 40,
    status: 'faltou',
    notes: 'Outro horário / Não vem',
  },
  {
    id: 'apt-8',
    patientId: 'pat-8',
    patientName: 'Larissa (Drenagem)',
    patientPhone: '81999998888',
    planType: 'Particular',
    scheduledAt: isoAtOffset(2, 16, 20),
    durationMinutes: 40,
    status: 'a_confirmar',
    notes: 'Pós-parto cesariana (2m15d)',
  },
];

export const INITIAL_PELVIC_RECORDS: PelvicRecord[] = [
  {
    id: 'rec-1',
    patientId: 'pat-3',
    anamnesis:
      'Dor na relação sexual e ao sentar/deitar. Cirurgia de escoliose prévia; evacuação 1 dia sim, outro não.',
    oxfordGrade: 3,
    perfectP: 3,
    perfectE: 5,
    perfectR: 4,
    perfectF: 8,
    evaScore: 6,
    clinicalNotes:
      'Próximo encontro: verificar pontos de tensão com relógio pélvico, EVA e liberação miofascial.',
    recordedAt: isoAtOffset(-7, 10, 20),
  },
  {
    id: 'rec-2',
    patientId: 'pat-5',
    anamnesis:
      'Dor anorretal constante estendendo-se pela região pélvica. Fístula anal prévia, cirurgia pélvica em 2016. 3 gestações (>4kg).',
    oxfordGrade: 2,
    perfectP: 2,
    perfectE: 4,
    perfectR: 3,
    perfectF: 5,
    evaScore: 5,
    clinicalNotes:
      'Orientada sobre posições de defecação e atividade física. Aguardando USG com contraste anal.',
    recordedAt: isoAtOffset(-5, 15, 40),
  },
  {
    id: 'rec-3',
    patientId: 'pat-6',
    anamnesis:
      'Diagnóstico médico de hipotonia, contração paradoxal e incontinência fecal (5 anos). Histerectomia aos 33 anos. Baixa ingesta hídrica (~1L).',
    oxfordGrade: 2,
    perfectP: 2,
    perfectE: 3,
    perfectR: 3,
    perfectF: 4,
    evaScore: 3,
    clinicalNotes:
      'Uso de Movielax e Proctan. Trabalhar coordenação esfincteriana e aumentar ingesta de água.',
    recordedAt: isoAtOffset(-4, 14, 20),
  },
];
