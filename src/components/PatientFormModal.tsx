import React, { useState } from 'react';
import {
  Phone,
  UserPlus,
  X,
  MessageCircle,
  Plus,
  Check,
  Calendar,
  ChevronLeft,
  ChevronRight,
  ChevronDown,
  Clock,
} from 'lucide-react';
import type { Appointment, AppointmentStatus } from '../types/clinical';

interface PatientFormModalProps {
  initialAppointment?: Appointment | null;
  patientAppointments?: Appointment[];
  onOpenProntuario?: () => void;
  onClose: () => void;
  onSave: (appointments: Appointment[]) => void;
}

function formatPhoneInput(value: string): string {
  const digits = value.replace(/\D/g, '').slice(0, 11);
  if (digits.length <= 2) return digits;
  if (digits.length <= 7) return `(${digits.slice(0, 2)}) ${digits.slice(2)}`;
  return `(${digits.slice(0, 2)}) ${digits.slice(2, 7)}-${digits.slice(7)}`;
}

function defaultTomorrowDate(): string {
  const d = new Date();
  d.setDate(d.getDate() + 1);
  return d.toISOString().split('T')[0];
}

const DEFAULT_PLANS = [
  'Particular',
  'Unimed',
  'Bradesco Saúde',
  'SulAmérica',
  'Pacote Mensal',
  'Outro',
];
const CUSTOM_PLANS_KEY = 'carol_custom_plans';

const TIME_SLOTS = [
  '07:00', '07:30', '08:00', '08:30', '09:00', '09:30',
  '10:00', '10:30', '11:00', '11:30', '12:00', '13:00',
  '13:30', '14:00', '14:30', '15:00', '15:30', '16:00',
  '16:30', '17:00', '17:30', '18:00', '18:30', '19:00',
];

const WEEKDAYS = [
  { day: 0, short: 'D', label: 'Domingo' },
  { day: 1, short: 'S', label: 'Segunda' },
  { day: 2, short: 'T', label: 'Terça' },
  { day: 3, short: 'Q', label: 'Quarta' },
  { day: 4, short: 'Q', label: 'Quinta' },
  { day: 5, short: 'S', label: 'Sexta' },
  { day: 6, short: 'S', label: 'Sábado' },
];

function getDatesForWeekdays(baseDateStr: string, days: number[]): string[] {
  if (days.length === 0) return [baseDateStr];
  const [y, m, d] = baseDateStr.split('-').map(Number);
  const base = new Date(y, m - 1, d);
  base.setHours(0, 0, 0, 0);

  const dates: string[] = [];
  for (let offset = 0; offset < 7; offset++) {
    const candidate = new Date(base);
    candidate.setDate(base.getDate() + offset);
    if (days.includes(candidate.getDay())) {
      const cy = candidate.getFullYear();
      const cm = String(candidate.getMonth() + 1).padStart(2, '0');
      const cd = String(candidate.getDate()).padStart(2, '0');
      dates.push(`${cy}-${cm}-${cd}`);
    }
  }
  return dates.length > 0 ? dates : [baseDateStr];
}

const STATUS_OPTIONS: { value: AppointmentStatus; label: string }[] = [
  { value: 'a_confirmar', label: 'A confirmar' },
  { value: 'confirmado', label: 'Confirmado' },
  { value: 'avaliacao', label: 'Avaliação' },
  { value: 'faltou', label: 'Faltou' },
  { value: 'liberada', label: 'Liberada' },
  { value: 'nao_atendo_mais', label: 'Não atendo mais' },
];

export const PatientFormModal: React.FC<PatientFormModalProps> = ({
  initialAppointment,
  patientAppointments = [],
  onOpenProntuario,
  onClose,
  onSave,
}) => {
  const [fullName, setFullName] = useState(
    initialAppointment?.patientName ?? ''
  );
  const [phone, setPhone] = useState(
    initialAppointment ? formatPhoneInput(initialAppointment.patientPhone) : ''
  );
  const [date, setDate] = useState(() => {
    if (initialAppointment?.scheduledAt) {
      return initialAppointment.scheduledAt.split('T')[0];
    }
    return defaultTomorrowDate();
  });
  const [showDatePicker, setShowDatePicker] = useState(false);
  const [pickerMonth, setPickerMonth] = useState(() => {
    const d = initialAppointment?.scheduledAt
      ? new Date(initialAppointment.scheduledAt)
      : new Date();
    return new Date(d.getFullYear(), d.getMonth(), 1);
  });
  const [time, setTime] = useState(() => {
    if (initialAppointment?.scheduledAt) {
      return new Date(initialAppointment.scheduledAt).toLocaleTimeString(
        'pt-BR',
        { hour: '2-digit', minute: '2-digit' }
      );
    }
    return '09:00';
  });
  const [showTimePicker, setShowTimePicker] = useState(false);
  const [status, setStatus] = useState<AppointmentStatus>(
    initialAppointment?.status ?? 'a_confirmar'
  );
  const [showStatusPicker, setShowStatusPicker] = useState(false);
  const [showPlanPicker, setShowPlanPicker] = useState(false);
  const [plans, setPlans] = useState<string[]>(() => {
    try {
      const saved = JSON.parse(
        localStorage.getItem(CUSTOM_PLANS_KEY) ?? '[]'
      ) as string[];
      return Array.from(new Set([...DEFAULT_PLANS, ...saved]));
    } catch {
      return DEFAULT_PLANS;
    }
  });
  const [planType, setPlanType] = useState(
    initialAppointment?.planType ?? 'Particular'
  );
  const [addingPlan, setAddingPlan] = useState(false);
  const [newPlanName, setNewPlanName] = useState('');
  const [selectedWeekdays, setSelectedWeekdays] = useState<number[]>(() => {
    const days = new Set<number>();
    if (initialAppointment?.attendanceFrequency) {
      const labels = initialAppointment.attendanceFrequency
        .split(',')
        .map((s) => s.trim());
      WEEKDAYS.filter((w) => labels.includes(w.label)).forEach((w) =>
        days.add(w.day)
      );
    }
    for (const apt of patientAppointments) {
      days.add(new Date(apt.scheduledAt).getDay());
    }
    if (days.size === 0 && initialAppointment?.scheduledAt) {
      days.add(new Date(initialAppointment.scheduledAt).getDay());
    }
    return Array.from(days).sort((a, b) => a - b);
  });
  const [notes, setNotes] = useState(initialAppointment?.notes ?? '');
  const [formError, setFormError] = useState<string | null>(null);

  const toggleWeekday = (day: number) => {
    setFormError(null);
    const next = selectedWeekdays.includes(day)
      ? selectedWeekdays.filter((d) => d !== day)
      : [...selectedWeekdays, day].sort((a, b) => a - b);
    setSelectedWeekdays(next);
    if (next.length > 0) {
      const todayStr = new Date().toISOString().split('T')[0];
      const nextDate = getDatesForWeekdays(todayStr, next)[0];
      setDate(nextDate);
      const [y, m] = nextDate.split('-').map(Number);
      setPickerMonth(new Date(y, m - 1, 1));
    }
  };

  const handleAddPlan = () => {
    const trimmed = newPlanName.trim();
    if (!trimmed) return;
    if (!plans.includes(trimmed)) {
      const updated = [...plans, trimmed];
      setPlans(updated);
      const customOnly = updated.filter((p) => !DEFAULT_PLANS.includes(p));
      localStorage.setItem(CUSTOM_PLANS_KEY, JSON.stringify(customOnly));
    }
    setPlanType(trimmed);
    setNewPlanName('');
    setAddingPlan(false);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);

    const cleanPhone = phone.replace(/\D/g, '');
    if (!fullName.trim()) {
      setFormError('Informe o nome completo da paciente.');
      return;
    }
    if (cleanPhone.length < 10) {
      setFormError('Informe um telefone WhatsApp válido com DDD.');
      return;
    }

    const todayStr = new Date().toISOString().split('T')[0];
    if (date < todayStr) {
      setFormError('Não é possível agendar em uma data passada.');
      return;
    }

    const frequencyLabel =
      selectedWeekdays.length > 0
        ? WEEKDAYS.filter((w) => selectedWeekdays.includes(w.day))
            .map((w) => w.label)
            .join(', ')
        : undefined;

    const targetDates =
      !initialAppointment && selectedWeekdays.length > 0
        ? getDatesForWeekdays(date, selectedWeekdays)
        : [date];

    const sharedPatientId =
      initialAppointment?.patientId ?? `pat-${Date.now()}`;

    const appointmentsToSave: Appointment[] = targetDates.map((d, idx) => ({
      id: initialAppointment?.id ?? `apt-${Date.now()}-${idx}`,
      patientId: sharedPatientId,
      patientName: fullName.trim(),
      patientPhone: cleanPhone,
      planType,
      scheduledAt: new Date(`${d}T${time}:00`).toISOString(),
      durationMinutes: initialAppointment?.durationMinutes ?? 40,
      status,
      attendanceFrequency: frequencyLabel,
      notes: notes.trim() || undefined,
    }));

    onSave(appointmentsToSave);
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-slate-900/50 backdrop-blur-xs">
      <div className="w-full max-w-[430px] rounded-t-3xl bg-white p-5 shadow-2xl">
        <div className="flex items-center justify-between border-b border-slate-100 pb-3">
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-teal-50 text-teal-700">
              <UserPlus className="h-5 w-5" />
            </div>
            <div>
              <h2 className="text-base font-semibold text-slate-900">
                {initialAppointment ? 'Editar Paciente' : 'Novo Cadastro'}
              </h2>
              <p className="text-xs text-slate-500">
                {initialAppointment
                  ? 'Atualizar nome, contato e dados gerais'
                  : 'Paciente & agendamento rápido'}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-full p-2 text-slate-400 hover:bg-slate-100"
            aria-label="Fechar cadastro"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="mt-4 space-y-3.5">
          {/* Foco no Telefone WhatsApp */}
          <div className="rounded-2xl border border-emerald-200 bg-emerald-50/60 p-3.5">
            <label className="flex items-center gap-1.5 text-xs font-semibold text-emerald-800">
              <Phone className="h-3.5 w-3.5" />
              Telefone WhatsApp (obrigatório)
            </label>
            <input
              type="tel"
              required
              autoFocus
              placeholder="(11) 99999-9999"
              value={phone}
              onChange={(e) => setPhone(formatPhoneInput(e.target.value))}
              className="mt-1.5 w-full rounded-xl border border-emerald-200 bg-white px-3.5 py-2.5 text-base font-semibold text-slate-900 focus:border-emerald-500 focus:outline-none"
            />
            <p className="mt-1.5 flex items-center gap-1 text-[11px] text-emerald-700">
              <MessageCircle className="h-3 w-3 shrink-0" />
              Este número será usado para os disparos de confirmação em 1 toque.
            </p>
          </div>

          <label className="block text-xs font-medium text-slate-600">
            Nome completo da paciente
            <input
              type="text"
              required
              placeholder="Ex: Mariana Silva"
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
              className="mt-1 w-full rounded-xl border border-slate-200 px-3.5 py-2 text-sm text-slate-900 focus:border-teal-500 focus:outline-none"
            />
          </label>

          <div className="grid grid-cols-2 gap-2.5">
            <div className="relative block text-xs font-medium text-slate-600">
              <span>Data</span>
              <button
                type="button"
                onClick={() => setShowDatePicker((v) => !v)}
                className="mt-1 flex w-full items-center justify-between rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900"
              >
                <span>
                  {new Date(`${date}T12:00:00`).toLocaleDateString('pt-BR')}
                </span>
                <Calendar className="h-4 w-4 text-slate-400" />
              </button>

              {showDatePicker && (
                <div className="absolute left-0 top-full z-20 mt-1.5 w-64 rounded-2xl border border-slate-200 bg-white p-3 shadow-xl">
                  <div className="flex items-center justify-between mb-2">
                    <button
                      type="button"
                      onClick={() =>
                        setPickerMonth(
                          new Date(
                            pickerMonth.getFullYear(),
                            pickerMonth.getMonth() - 1,
                            1
                          )
                        )
                      }
                      className="rounded-lg p-1 hover:bg-slate-100"
                    >
                      <ChevronLeft className="h-4 w-4" />
                    </button>
                    <span className="text-xs font-semibold capitalize text-slate-800">
                      {pickerMonth.toLocaleDateString('pt-BR', {
                        month: 'long',
                        year: 'numeric',
                      })}
                    </span>
                    <button
                      type="button"
                      onClick={() =>
                        setPickerMonth(
                          new Date(
                            pickerMonth.getFullYear(),
                            pickerMonth.getMonth() + 1,
                            1
                          )
                        )
                      }
                      className="rounded-lg p-1 hover:bg-slate-100"
                    >
                      <ChevronRight className="h-4 w-4" />
                    </button>
                  </div>

                  <div className="grid grid-cols-7 gap-1 text-center text-[10px] font-semibold text-slate-400 mb-1">
                    <span>D</span>
                    <span>S</span>
                    <span>T</span>
                    <span>Q</span>
                    <span>Q</span>
                    <span>S</span>
                    <span>S</span>
                  </div>

                  <div className="grid grid-cols-7 gap-1">
                    {Array.from(
                      { length: pickerMonth.getDay() },
                      (_, i) => <div key={`e-${i}`} />
                    )}
                    {Array.from(
                      {
                        length: new Date(
                          pickerMonth.getFullYear(),
                          pickerMonth.getMonth() + 1,
                          0
                        ).getDate(),
                      },
                      (_, i) => {
                        const day = i + 1;
                        const iso = `${pickerMonth.getFullYear()}-${String(
                          pickerMonth.getMonth() + 1
                        ).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
                        const isSelected = iso === date;
                        return (
                          <button
                            key={iso}
                            type="button"
                            onClick={() => {
                              setDate(iso);
                              setShowDatePicker(false);
                            }}
                            className={`h-7 rounded-lg text-xs font-medium ${
                              isSelected
                                ? 'bg-teal-700 text-white'
                                : 'text-slate-700 hover:bg-slate-100'
                            }`}
                          >
                            {day}
                          </button>
                        );
                      }
                    )}
                  </div>
                </div>
              )}
            </div>

            <div className="relative block text-xs font-medium text-slate-600">
              <span>Horário</span>
              <button
                type="button"
                onClick={() => {
                  setShowTimePicker((v) => !v);
                  setShowDatePicker(false);
                  setShowStatusPicker(false);
                  setShowPlanPicker(false);
                }}
                className="mt-1 flex w-full items-center justify-between rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900"
              >
                <span>{time}</span>
                <Clock className="h-4 w-4 text-slate-400" />
              </button>

              {showTimePicker && (
                <div className="absolute right-0 top-full z-20 mt-1.5 grid w-52 grid-cols-3 gap-1 rounded-2xl border border-slate-200 bg-white p-2 shadow-xl max-h-48 overflow-y-auto">
                  {TIME_SLOTS.map((slot) => (
                    <button
                      key={slot}
                      type="button"
                      onClick={() => {
                        setTime(slot);
                        setShowTimePicker(false);
                      }}
                      className={`rounded-lg py-1.5 text-xs font-medium ${
                        slot === time
                          ? 'bg-teal-700 text-white'
                          : 'text-slate-700 hover:bg-slate-100'
                      }`}
                    >
                      {slot}
                    </button>
                  ))}
                </div>
              )}
            </div>
          </div>

          <div className="grid grid-cols-2 gap-2.5">
            <div className="relative block text-xs font-medium text-slate-600">
              <span>Estado inicial</span>
              <button
                type="button"
                onClick={() => {
                  setShowStatusPicker((v) => !v);
                  setShowDatePicker(false);
                  setShowTimePicker(false);
                  setShowPlanPicker(false);
                }}
                className="mt-1 flex w-full items-center justify-between rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900"
              >
                <span className="truncate">
                  {STATUS_OPTIONS.find((s) => s.value === status)?.label}
                </span>
                <ChevronDown className="h-4 w-4 shrink-0 text-slate-400" />
              </button>

              {showStatusPicker && (
                <div className="absolute left-0 top-full z-20 mt-1.5 w-full rounded-2xl border border-slate-200 bg-white p-1.5 shadow-xl">
                  {STATUS_OPTIONS.map((opt) => (
                    <button
                      key={opt.value}
                      type="button"
                      onClick={() => {
                        setStatus(opt.value);
                        setShowStatusPicker(false);
                      }}
                      className={`block w-full rounded-xl px-2.5 py-1.5 text-left text-xs font-medium ${
                        opt.value === status
                          ? 'bg-teal-700 text-white'
                          : 'text-slate-700 hover:bg-slate-100'
                      }`}
                    >
                      {opt.label}
                    </button>
                  ))}
                </div>
              )}
            </div>

            <div className="relative block text-xs font-medium text-slate-600">
              <span>Tipo de Plano</span>
              {addingPlan ? (
                <div className="mt-1 flex items-center gap-1">
                  <input
                    type="text"
                    placeholder="Nome do plano"
                    value={newPlanName}
                    onChange={(e) => setNewPlanName(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') {
                        e.preventDefault();
                        handleAddPlan();
                      }
                    }}
                    className="w-full rounded-xl border border-teal-300 bg-white px-2.5 py-2 text-sm text-slate-900 focus:outline-none"
                  />
                  <button
                    type="button"
                    onClick={handleAddPlan}
                    className="rounded-xl bg-teal-700 p-2 text-white"
                    title="Salvar plano"
                  >
                    <Check className="h-4 w-4" />
                  </button>
                </div>
              ) : (
                <div className="mt-1 flex items-center gap-1">
                  <button
                    type="button"
                    onClick={() => {
                      setShowPlanPicker((v) => !v);
                      setShowDatePicker(false);
                      setShowTimePicker(false);
                      setShowStatusPicker(false);
                    }}
                    className="flex w-full items-center justify-between rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900"
                  >
                    <span className="truncate">{planType}</span>
                    <ChevronDown className="h-4 w-4 shrink-0 text-slate-400" />
                  </button>
                  <button
                    type="button"
                    onClick={() => setAddingPlan(true)}
                    className="shrink-0 rounded-xl border border-slate-200 bg-slate-50 p-2 text-teal-700 hover:bg-teal-50"
                    title="Adicionar novo plano de saúde"
                  >
                    <Plus className="h-4 w-4" />
                  </button>
                </div>
              )}

              {showPlanPicker && !addingPlan && (
                <div className="absolute right-0 top-full z-20 mt-1.5 w-full rounded-2xl border border-slate-200 bg-white p-1.5 shadow-xl max-h-44 overflow-y-auto">
                  {plans.map((p) => (
                    <button
                      key={p}
                      type="button"
                      onClick={() => {
                        setPlanType(p);
                        setShowPlanPicker(false);
                      }}
                      className={`block w-full rounded-xl px-2.5 py-1.5 text-left text-xs font-medium ${
                        p === planType
                          ? 'bg-teal-700 text-white'
                          : 'text-slate-700 hover:bg-slate-100'
                      }`}
                    >
                      {p}
                    </button>
                  ))}
                </div>
              )}
            </div>
          </div>

          <label className="block text-xs font-medium text-slate-600">
            Observação / Queixa (opcional)
            <input
              type="text"
              placeholder="Ex: Retorno pós-parto"
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              className="mt-1 w-full rounded-xl border border-slate-200 px-3.5 py-2 text-sm text-slate-900"
            />
          </label>

          <div className="block text-xs font-medium text-slate-600">
            <span>Dias da semana que atende esse paciente</span>
            <div className="mt-1.5 grid grid-cols-7 gap-1.5">
              {WEEKDAYS.map(({ day, short, label }) => {
                const checked = selectedWeekdays.includes(day);
                return (
                  <label
                    key={day}
                    title={label}
                    className={`flex cursor-pointer flex-col items-center justify-center gap-1 rounded-xl border py-2 text-xs font-semibold transition ${
                      checked
                        ? 'border-teal-600 bg-teal-50 text-teal-800'
                        : 'border-slate-200 bg-white text-slate-600 hover:bg-slate-50'
                    }`}
                  >
                    <input
                      type="checkbox"
                      checked={checked}
                      onChange={() => toggleWeekday(day)}
                      className="sr-only"
                    />
                    <span>{short}</span>
                  </label>
                );
              })}
            </div>
          </div>

          {formError && (
            <p className="rounded-xl bg-rose-50 px-3 py-2 text-xs font-medium text-rose-700">
              {formError}
            </p>
          )}

          {initialAppointment && onOpenProntuario && (
            <button
              type="button"
              onClick={() => {
                onClose();
                onOpenProntuario();
              }}
              className="w-full rounded-2xl border border-teal-200 bg-teal-50 py-2.5 text-xs font-semibold text-teal-800 hover:bg-teal-100"
            >
              Ver Histórico de Evolução (Prontuário)
            </button>
          )}

          <button
            type="submit"
            className="w-full rounded-2xl bg-teal-700 py-3 text-sm font-semibold text-white shadow-sm active:scale-98"
          >
            {initialAppointment ? 'Salvar Alterações' : 'Cadastrar e Agendar'}
          </button>
        </form>
      </div>
    </div>
  );
};
