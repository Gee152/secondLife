import React, { useMemo, useState } from 'react';
import { CalendarDays, Clock, Mail, MessageCircle, X } from 'lucide-react';
import type { Appointment } from '../types/clinical';

interface AgendaDashboardProps {
  appointments: Appointment[];
  statusLabels: Record<string, { label: string; badgeClass: string }>;
  onEditAppointment?: (apt: Appointment) => void;
}

type PeriodView = 'day' | 'week' | 'month';

function toDateKey(d: Date): string {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(
    d.getDate()
  ).padStart(2, '0')}`;
}

export const AgendaDashboard: React.FC<AgendaDashboardProps> = ({
  appointments,
  statusLabels,
  onEditAppointment,
}) => {
  const [view, setView] = useState<PeriodView>('week');
  const [reportChannel, setReportChannel] = useState<'whatsapp' | 'email' | null>(null);
  const [reportTarget, setReportTarget] = useState('');
  const today = useMemo(() => {
    const d = new Date();
    d.setHours(0, 0, 0, 0);
    return d;
  }, []);

  const [selectedDateStr, setSelectedDateStr] = useState<string>(
    toDateKey(today)
  );

  // Semana vigente (Domingo a Sábado a partir do dia atual)
  const weekDays = useMemo(() => {
    const start = new Date(today);
    start.setDate(today.getDate() - today.getDay());
    return Array.from({ length: 7 }, (_, i) => {
      const d = new Date(start);
      d.setDate(start.getDate() + i);
      return d;
    });
  }, [today]);

  // Mês vigente
  const monthDays = useMemo(() => {
    const year = today.getFullYear();
    const month = today.getMonth();
    const firstDay = new Date(year, month, 1);
    const lastDay = new Date(year, month + 1, 0);
    const leadingEmpty = firstDay.getDay();
    const days: (Date | null)[] = Array.from(
      { length: leadingEmpty },
      () => null
    );
    for (let day = 1; day <= lastDay.getDate(); day++) {
      days.push(new Date(year, month, day));
    }
    return days;
  }, [today]);

  const countByDate = useMemo(() => {
    const map = new Map<string, number>();
    for (const apt of appointments) {
      const key = toDateKey(new Date(apt.scheduledAt));
      map.set(key, (map.get(key) ?? 0) + 1);
    }
    return map;
  }, [appointments]);

  const selectedAppointments = useMemo(() => {
    return appointments
      .filter((a) => toDateKey(new Date(a.scheduledAt)) === selectedDateStr)
      .sort(
        (a, b) =>
          new Date(a.scheduledAt).getTime() - new Date(b.scheduledAt).getTime()
      );
  }, [appointments, selectedDateStr]);

  const reportAppointments = useMemo(() => {
    if (view === 'day') return selectedAppointments;

    const targetDates =
      view === 'week'
        ? new Set(weekDays.map((d) => toDateKey(d)))
        : new Set(
            monthDays
              .filter((d): d is Date => d !== null)
              .map((d) => toDateKey(d))
          );

    return appointments
      .filter((a) => targetDates.has(toDateKey(new Date(a.scheduledAt))))
      .sort(
        (a, b) =>
          new Date(a.scheduledAt).getTime() - new Date(b.scheduledAt).getTime()
      );
  }, [appointments, view, selectedAppointments, weekDays, monthDays]);

  const monthTitle = today.toLocaleDateString('pt-BR', {
    month: 'long',
    year: 'numeric',
  });

  const buildReportText = () => {
    const periodLabel =
      view === 'day'
        ? `Dia ${new Date(`${selectedDateStr}T12:00:00`).toLocaleDateString('pt-BR')}`
        : view === 'week'
        ? 'Semana Vigente'
        : `Mês (${monthTitle})`;

    if (reportAppointments.length === 0) {
      return `Relatório de Atendimentos — ${periodLabel}\n\nNenhum atendimento encontrado.`;
    }

    const lines = reportAppointments.map((apt) => {
      const d = new Date(apt.scheduledAt);
      const dateStr = d.toLocaleDateString('pt-BR', {
        day: '2-digit',
        month: '2-digit',
      });
      const timeStr = d.toLocaleTimeString('pt-BR', {
        hour: '2-digit',
        minute: '2-digit',
      });
      const statusLabel = statusLabels[apt.status]?.label ?? apt.status;
      const plan = apt.planType ? ` [${apt.planType}]` : '';
      return `• ${dateStr} ${timeStr} — ${apt.patientName}${plan} (${statusLabel})`;
    });

    return `Relatório de Atendimentos — Dra. Ana Carolina\nPeríodo: ${periodLabel}\nTotal: ${reportAppointments.length} sessões\n\n${lines.join('\n')}`;
  };

  const handleSendReport = (e: React.FormEvent) => {
    e.preventDefault();
    const text = buildReportText();
    if (reportChannel === 'whatsapp') {
      const digits = reportTarget.replace(/\D/g, '');
      const phone = digits.startsWith('55') ? digits : `55${digits}`;
      window.open(
        `https://wa.me/${phone}?text=${encodeURIComponent(text)}`,
        '_blank',
        'noopener,noreferrer'
      );
    } else if (reportChannel === 'email') {
      const subject = encodeURIComponent(
        `Relatório de Atendimentos (${view === 'day' ? 'Dia' : view === 'week' ? 'Semana' : 'Mês'})`
      );
      window.location.href = `mailto:${encodeURIComponent(
        reportTarget.trim()
      )}?subject=${subject}&body=${encodeURIComponent(text)}`;
    }
    setReportChannel(null);
    setReportTarget('');
  };

  return (
    <section className="space-y-3">
      <div className="flex items-center justify-between rounded-2xl border border-slate-200/80 bg-white px-3.5 py-2.5">
        <div className="flex items-center gap-2">
          <CalendarDays className="h-4 w-4 text-teal-700" />
          <span className="text-xs font-semibold capitalize text-slate-800">
            {monthTitle}
          </span>
        </div>
        <div className="flex rounded-xl bg-slate-100 p-0.5 text-[11px] font-semibold">
          <button
            type="button"
            onClick={() => setView('day')}
            className={`rounded-lg px-2.5 py-1 ${
              view === 'day' ? 'bg-white text-teal-700 shadow-2xs' : 'text-slate-500'
            }`}
          >
            Dia
          </button>
          <button
            type="button"
            onClick={() => setView('week')}
            className={`rounded-lg px-2.5 py-1 ${
              view === 'week' ? 'bg-white text-teal-700 shadow-2xs' : 'text-slate-500'
            }`}
          >
            Semana
          </button>
          <button
            type="button"
            onClick={() => setView('month')}
            className={`rounded-lg px-2.5 py-1 ${
              view === 'month' ? 'bg-white text-teal-700 shadow-2xs' : 'text-slate-500'
            }`}
          >
            Mês
          </button>
        </div>
      </div>

      {view !== 'month' ? (
        <div className="grid grid-cols-7 gap-1 rounded-2xl border border-slate-200/80 bg-white p-2">
          {weekDays.map((d) => {
            const key = toDateKey(d);
            const isToday = key === toDateKey(today);
            const isSelected = key === selectedDateStr;
            const count = countByDate.get(key) ?? 0;

            return (
              <button
                key={key}
                type="button"
                onClick={() => setSelectedDateStr(key)}
                className={`flex flex-col items-center rounded-xl py-2 text-center transition ${
                  isSelected
                    ? 'bg-teal-700 text-white'
                    : isToday
                    ? 'bg-teal-50 text-teal-800'
                    : 'text-slate-700 hover:bg-slate-50'
                }`}
              >
                <span className="text-[10px] uppercase opacity-75">
                  {d.toLocaleDateString('pt-BR', { weekday: 'short' }).slice(0, 3)}
                </span>
                <span className="mt-0.5 text-sm font-bold">{d.getDate()}</span>
                <span
                  className={`mt-1 h-1.5 w-1.5 rounded-full ${
                    count > 0
                      ? isSelected
                        ? 'bg-teal-200'
                        : 'bg-teal-600'
                      : 'bg-transparent'
                  }`}
                />
              </button>
            );
          })}
        </div>
      ) : (
        <div className="rounded-2xl border border-slate-200/80 bg-white p-3">
          <div className="grid grid-cols-7 gap-1 text-center text-[10px] font-semibold uppercase text-slate-400 mb-1.5">
            <span>D</span>
            <span>S</span>
            <span>T</span>
            <span>Q</span>
            <span>Q</span>
            <span>S</span>
            <span>S</span>
          </div>
          <div className="grid grid-cols-7 gap-1">
            {monthDays.map((d, idx) => {
              if (!d) return <div key={`empty-${idx}`} />;
              const key = toDateKey(d);
              const isToday = key === toDateKey(today);
              const isSelected = key === selectedDateStr;
              const count = countByDate.get(key) ?? 0;

              return (
                <button
                  key={key}
                  type="button"
                  onClick={() => setSelectedDateStr(key)}
                  className={`relative flex h-9 flex-col items-center justify-center rounded-xl text-xs font-semibold ${
                    isSelected
                      ? 'bg-teal-700 text-white'
                      : isToday
                      ? 'bg-teal-50 text-teal-800 ring-1 ring-teal-300'
                      : 'text-slate-700 hover:bg-slate-50'
                  }`}
                >
                  {d.getDate()}
                  {count > 0 && (
                    <span
                      className={`absolute bottom-1 h-1 w-1 rounded-full ${
                        isSelected ? 'bg-teal-200' : 'bg-teal-600'
                      }`}
                    />
                  )}
                </button>
              );
            })}
          </div>
        </div>
      )}

      {/* Enviar Relatório (Dia / Semana / Mês) */}
      <div className="flex items-center justify-between rounded-2xl border border-slate-200/80 bg-white px-3.5 py-2.5">
        <span className="text-xs font-semibold text-slate-700">
          Relatório ({reportAppointments.length})
        </span>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => {
              setReportTarget('');
              setReportChannel('whatsapp');
            }}
            className="inline-flex items-center gap-1 rounded-xl bg-emerald-600 px-3 py-1.5 text-xs font-semibold text-white active:scale-95"
          >
            <MessageCircle className="h-3.5 w-3.5" />
            WhatsApp
          </button>
          <button
            type="button"
            onClick={() => {
              setReportTarget('');
              setReportChannel('email');
            }}
            className="inline-flex items-center gap-1 rounded-xl border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-semibold text-slate-700 active:scale-95"
          >
            <Mail className="h-3.5 w-3.5" />
            E-mail
          </button>
        </div>
      </div>

      {/* Lista do dia selecionado */}
      <div className="space-y-2">
        <p className="text-xs font-semibold text-slate-500 px-1">
          {new Date(`${selectedDateStr}T12:00:00`).toLocaleDateString('pt-BR', {
            weekday: 'long',
            day: '2-digit',
            month: 'long',
          })}{' '}
          ({selectedAppointments.length})
        </p>
        {selectedAppointments.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-slate-200 bg-white py-6 text-center text-xs text-slate-400">
            Sem atendimentos neste dia.
          </div>
        ) : (
          selectedAppointments.map((apt) => {
            const meta = statusLabels[apt.status];
            return (
              <div
                key={apt.id}
                className="flex items-center justify-between rounded-2xl border border-slate-200/80 bg-white px-3.5 py-2.5"
              >
                <div>
                  <div className="flex items-center gap-2">
                    <span className="inline-flex items-center gap-1 text-xs font-bold text-teal-700">
                      <Clock className="h-3 w-3" />
                      {new Date(apt.scheduledAt).toLocaleTimeString('pt-BR', {
                        hour: '2-digit',
                        minute: '2-digit',
                      })}
                    </span>
                    <button
                      type="button"
                      onClick={() => onEditAppointment?.(apt)}
                      className="text-left text-sm font-semibold text-slate-900 hover:text-teal-700 hover:underline"
                    >
                      {apt.patientName}
                    </button>
                  </div>
                  {apt.notes && (
                    <p className="text-[11px] text-slate-500">{apt.notes}</p>
                  )}
                </div>
                {meta && (
                  <span
                    className={`rounded-full border px-2 py-0.5 text-[10px] font-semibold ${meta.badgeClass}`}
                  >
                    {meta.label}
                  </span>
                )}
              </div>
            );
          })
        )}
      </div>
      {reportChannel && (
        <div className="fixed inset-0 z-50 flex items-end justify-center bg-slate-900/50 backdrop-blur-xs">
          <div className="w-full max-w-[430px] rounded-t-3xl bg-white p-5 shadow-2xl">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <h3 className="text-base font-semibold text-slate-900">
                {reportChannel === 'whatsapp'
                  ? 'Enviar Relatório via WhatsApp'
                  : 'Enviar Relatório por E-mail'}
              </h3>
              <button
                type="button"
                onClick={() => setReportChannel(null)}
                className="rounded-full p-1.5 text-slate-400 hover:bg-slate-100"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <form onSubmit={handleSendReport} className="mt-4 space-y-3">
              <label className="block text-xs font-medium text-slate-600">
                {reportChannel === 'whatsapp'
                  ? 'Número do WhatsApp'
                  : 'Endereço de E-mail'}
                <input
                  type={reportChannel === 'whatsapp' ? 'tel' : 'email'}
                  required
                  autoFocus
                  placeholder={
                    reportChannel === 'whatsapp'
                      ? '(81) 99999-9999'
                      : 'destino@clinica.com'
                  }
                  value={reportTarget}
                  onChange={(e) => setReportTarget(e.target.value)}
                  className="mt-1.5 w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm text-slate-900 focus:border-teal-500 focus:outline-none"
                />
              </label>

              <button
                type="submit"
                className={`w-full rounded-2xl py-3 text-sm font-semibold text-white shadow-sm ${
                  reportChannel === 'whatsapp' ? 'bg-emerald-600' : 'bg-teal-700'
                }`}
              >
                Enviar Relatório
              </button>
            </form>
          </div>
        </div>
      )}
    </section>
  );
};
