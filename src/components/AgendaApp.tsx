import React, { useEffect, useMemo, useState } from 'react';
import {
  Calendar,
  CheckCircle2,
  Clock,
  FileText,
  Lock,
  MessageCircle,
  RefreshCw,
  UserPlus,
  Wifi,
  WifiOff,
  Download,
  Settings,
} from 'lucide-react';
import type {
  Appointment,
  AppointmentStatus,
  PelvicRecord,
} from '../types/clinical';
import {
  loadClinicalData,
  saveAppointmentToDb,
  savePelvicRecordToDb,
  updateAppointmentStatusInDb,
} from '../lib/clinicalDb';
import { buildWhatsAppUrl } from '../lib/whatsapp';
import { ProntuarioSheet } from './ProntuarioSheet';
import { PatientFormModal } from './PatientFormModal';
import { AgendaDashboard } from './AgendaDashboard';
import { AuthScreen } from './AuthScreen';
import { ReminderSettingsModal } from './ReminderSettingsModal';
import {
  clearAuthSession,
  getActiveSession,
  type AuthSession,
} from '../lib/auth';

const STATUS_META: Record<
  AppointmentStatus,
  { label: string; badgeClass: string }
> = {
  a_confirmar: {
    label: 'A confirmar',
    badgeClass: 'bg-amber-50 text-amber-700 border-amber-200',
  },
  confirmado: {
    label: 'Confirmado',
    badgeClass: 'bg-emerald-50 text-emerald-700 border-emerald-200',
  },
  avaliacao: {
    label: 'Avaliação',
    badgeClass: 'bg-sky-50 text-sky-700 border-sky-200',
  },
  faltou: {
    label: 'Faltou',
    badgeClass: 'bg-rose-50 text-rose-700 border-rose-200',
  },
  liberada: {
    label: 'Liberada',
    badgeClass: 'bg-teal-50 text-teal-700 border-teal-200',
  },
  nao_atendo_mais: {
    label: 'Não atendo mais',
    badgeClass: 'bg-slate-100 text-slate-600 border-slate-300',
  },
};

const ALL_STATUSES = Object.keys(STATUS_META) as AppointmentStatus[];

type DayFilter = 'tomorrow' | 'today' | 'dashboard';

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }>;
}

export const AgendaApp: React.FC = () => {
  const [dayFilter, setDayFilter] = useState<DayFilter>('tomorrow');
  const [appointments, setAppointments] = useState<Appointment[]>([]);
  const [records, setRecords] = useState<PelvicRecord[]>([]);
  const [isOnline, setIsOnline] = useState<boolean>(true);
  const [session, setSession] = useState<AuthSession | null>(null);
  const [authChecked, setAuthChecked] = useState<boolean>(false);
  const [showNewPatient, setShowNewPatient] = useState<boolean>(false);
  const [editingAppointment, setEditingAppointment] =
    useState<Appointment | null>(null);
  const [showInstallGuide, setShowInstallGuide] = useState<boolean>(false);
  const [showSettings, setShowSettings] = useState<boolean>(false);
  const [openStatusId, setOpenStatusId] = useState<string | null>(null);
  const [selectedPatient, setSelectedPatient] = useState<{
    id: string;
    name: string;
  } | null>(null);
  const [installPrompt, setInstallPrompt] =
    useState<BeforeInstallPromptEvent | null>(null);

  useEffect(() => {
    setSession(getActiveSession());
    setAuthChecked(true);
    setIsOnline(navigator.onLine);
    const onOnline = () => setIsOnline(true);
    const onOffline = () => setIsOnline(false);
    window.addEventListener('online', onOnline);
    window.addEventListener('offline', onOffline);

    const onBeforeInstall = (e: Event) => {
      e.preventDefault();
      setInstallPrompt(e as BeforeInstallPromptEvent);
    };
    window.addEventListener('beforeinstallprompt', onBeforeInstall);

    return () => {
      window.removeEventListener('online', onOnline);
      window.removeEventListener('offline', onOffline);
      window.removeEventListener('beforeinstallprompt', onBeforeInstall);
    };
  }, []);

  useEffect(() => {
    if (!session?.userId) {
      setAppointments([]);
      setRecords([]);
      return;
    }

    (async () => {
      try {
        const data = await loadClinicalData(session.userId);
        setAppointments(data.appointments);
        setRecords(data.records);
      } catch (err) {
        console.error('Erro ao carregar dados do Supabase:', err);
      }
    })();
  }, [session?.userId]);

  const filteredAppointments = useMemo(() => {
    if (dayFilter === 'dashboard') return [];
    const target = new Date();
    if (dayFilter === 'tomorrow') {
      target.setDate(target.getDate() + 1);
    }
    const targetDateStr = target.toDateString();
    return appointments
      .filter((a) => new Date(a.scheduledAt).toDateString() === targetDateStr)
      .sort(
        (a, b) =>
          new Date(a.scheduledAt).getTime() - new Date(b.scheduledAt).getTime()
      );
  }, [appointments, dayFilter]);

  const stats = useMemo(() => {
    const total = filteredAppointments.length;
    const confirmed = filteredAppointments.filter(
      (a) => a.status === 'confirmado'
    ).length;
    const pending = filteredAppointments.filter(
      (a) => a.status === 'a_confirmar'
    ).length;
    return { total, confirmed, pending };
  }, [filteredAppointments]);

  const updateStatus = async (id: string, status: AppointmentStatus) => {
    setAppointments((prev) =>
      prev.map((a) => (a.id === id ? { ...a, status } : a))
    );
    setOpenStatusId(null);
    if (session?.userId) {
      try {
        await updateAppointmentStatusInDb(session.userId, id, status);
      } catch (err) {
        console.error('Erro ao atualizar status no Supabase:', err);
      }
    }
  };

  const handleSaveAppointment = async (savedList: Appointment[]) => {
    let resolvedPatientId: string | undefined;
    const persistedList: Appointment[] = [];

    try {
      for (const apt of savedList) {
        const withPatient = resolvedPatientId
          ? { ...apt, patientId: resolvedPatientId }
          : apt;
        const persisted = session?.userId
          ? await saveAppointmentToDb(session.userId, withPatient)
          : withPatient;
        resolvedPatientId = persisted.patientId;
        persistedList.push(persisted);
      }

      setAppointments((prev) => {
        let next = [...prev];
        for (const persisted of persistedList) {
          const exists = next.some((a) => a.id === persisted.id);
          next = exists
            ? next.map((a) => (a.id === persisted.id ? persisted : a))
            : [...next, persisted];
        }
        return next;
      });
    } catch (err) {
      console.error('Erro ao salvar no Supabase:', err);
      alert(
        err instanceof Error
          ? `Erro ao salvar no banco: ${err.message}`
          : 'Erro ao salvar no banco.'
      );
    }
  };

  const handleWhatsAppClick = async (apt: Appointment) => {
    const url = buildWhatsAppUrl({
      phone: apt.patientPhone,
      patientName: apt.patientName,
      scheduledAt: apt.scheduledAt,
    });
    window.open(url, '_blank', 'noopener,noreferrer');
  };

  const handleOpenProntuario = async (apt: Appointment) => {
    setSelectedPatient({ id: apt.patientId, name: apt.patientName });
  };

  const handleAddRecord = async (
    newRec: Omit<PelvicRecord, 'id' | 'recordedAt'>
  ) => {
    const draft: PelvicRecord = {
      ...newRec,
      id: `rec-${Date.now()}`,
      recordedAt: new Date().toISOString(),
    };
    const persisted = session?.userId
      ? await savePelvicRecordToDb(session.userId, draft)
      : draft;
    setRecords((prev) => [persisted, ...prev]);
  };

  const handleLockAndClear = async () => {
    clearAuthSession();
    setAppointments([]);
    setRecords([]);
    setSession(null);
  };

  const handleInstallPwa = async () => {
    if (!installPrompt) {
      setShowInstallGuide(true);
      return;
    }
    await installPrompt.prompt();
    await installPrompt.userChoice;
    setInstallPrompt(null);
  };

  if (!authChecked) {
    return null;
  }

  if (!session) {
    return <AuthScreen onAuthenticated={(s) => setSession(s)} />;
  }

  return (
    <div className="mx-auto min-h-screen max-w-[430px] bg-slate-50 pb-20 text-slate-900">
      {/* Top Bar */}
      <header className="sticky top-0 z-30 border-b border-slate-200/80 bg-white/95 px-4 py-3 backdrop-blur-md">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-base font-bold tracking-tight text-slate-900">
              Second Life
            </h1>
            <div className="flex items-center gap-1.5 text-[11px] text-slate-500">
              {isOnline ? (
                <>
                  <Wifi className="h-3 w-3 text-emerald-600" />
                  <span>Online · Sincronizado</span>
                </>
              ) : (
                <>
                  <WifiOff className="h-3 w-3 text-amber-600" />
                  <span>Offline · Cache AES-256 ativo</span>
                </>
              )}
            </div>
          </div>

          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={handleInstallPwa}
              className="inline-flex items-center gap-1 rounded-xl border border-teal-200 bg-teal-50 px-2.5 py-1.5 text-xs font-semibold text-teal-800 active:scale-95"
              title="Baixar / Instalar PWA"
            >
              <Download className="h-3.5 w-3.5" />
              App
            </button>
            <button
              type="button"
              onClick={() => setShowNewPatient(true)}
              className="inline-flex items-center gap-1 rounded-xl bg-teal-700 px-2.5 py-1.5 text-xs font-semibold text-white active:scale-95"
            >
              <UserPlus className="h-3.5 w-3.5" />
              Novo
            </button>
            <button
              type="button"
              onClick={() => setShowSettings(true)}
              className="inline-flex items-center justify-center rounded-xl border border-slate-200 bg-white p-1.5 text-slate-600 active:scale-95"
              title="Configurar lembrete automático (Root)"
            >
              <Settings className="h-4 w-4" />
            </button>
            <button
              type="button"
              onClick={handleLockAndClear}
              className="inline-flex items-center gap-1 rounded-xl border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-600 active:scale-95"
              title="Bloquear e limpar cache local (LGPD)"
            >
              <Lock className="h-3.5 w-3.5" />
              Sair
            </button>
          </div>
        </div>

        {/* Navigation Tabs */}
        <div className="mt-3 grid grid-cols-3 gap-1 rounded-2xl bg-slate-100 p-1">
          <button
            type="button"
            onClick={() => setDayFilter('tomorrow')}
            className={`rounded-xl py-2 text-xs font-semibold transition ${
              dayFilter === 'tomorrow'
                ? 'bg-white text-teal-700 shadow-xs'
                : 'text-slate-500'
            }`}
          >
            Amanhã
          </button>
          <button
            type="button"
            onClick={() => setDayFilter('today')}
            className={`rounded-xl py-2 text-xs font-semibold transition ${
              dayFilter === 'today'
                ? 'bg-white text-teal-700 shadow-xs'
                : 'text-slate-500'
            }`}
          >
            Hoje
          </button>
          <button
            type="button"
            onClick={() => setDayFilter('dashboard')}
            className={`rounded-xl py-2 text-xs font-semibold transition ${
              dayFilter === 'dashboard'
                ? 'bg-white text-teal-700 shadow-xs'
                : 'text-slate-500'
            }`}
          >
            Agenda
          </button>
        </div>
      </header>

      <main className="px-4 pt-4 space-y-3">
        {installPrompt && (
          <div className="flex items-center justify-between rounded-2xl bg-teal-700 px-4 py-3 text-white shadow-sm">
            <div className="text-xs">
              <p className="font-semibold">Instalar App na Tela Inicial</p>
              <p className="text-teal-100">Acesso 1-toque e leitura offline</p>
            </div>
            <button
              type="button"
              onClick={handleInstallPwa}
              className="inline-flex items-center gap-1 rounded-xl bg-white px-3 py-1.5 text-xs font-bold text-teal-800"
            >
              <Download className="h-3.5 w-3.5" />
              Instalar
            </button>
          </div>
        )}

        {dayFilter === 'dashboard' ? (
          <AgendaDashboard
            appointments={appointments}
            statusLabels={STATUS_META}
            onEditAppointment={(apt) => setEditingAppointment(apt)}
          />
        ) : (
          <>
            {/* Quick Summary */}
            <div className="flex items-center justify-between rounded-2xl border border-slate-200/70 bg-white px-4 py-2.5 text-xs">
              <span className="flex items-center gap-1.5 font-medium text-slate-600">
                <Calendar className="h-3.5 w-3.5 text-teal-600" />
                {stats.total} sessões
              </span>
              <div className="flex items-center gap-3">
                <span className="text-amber-600 font-semibold">
                  {stats.pending} a confirmar
                </span>
                <span className="text-emerald-600 font-semibold">
                  {stats.confirmed} confirmadas
                </span>
              </div>
            </div>

            {/* Appointment List */}
            {filteredAppointments.length === 0 ? (
              <div className="rounded-3xl border border-dashed border-slate-200 bg-white py-12 text-center">
                <p className="text-sm font-medium text-slate-500">
                  Nenhum atendimento agendado para{' '}
                  {dayFilter === 'tomorrow' ? 'amanhã' : 'hoje'}.
                </p>
              </div>
            ) : (
              filteredAppointments.map((apt) => {
                const meta = STATUS_META[apt.status];
                const timeLabel = new Date(apt.scheduledAt).toLocaleTimeString(
                  'pt-BR',
                  { hour: '2-digit', minute: '2-digit' }
                );
                const isStatusOpen = openStatusId === apt.id;

                return (
                  <article
                    key={apt.id}
                    className="relative rounded-3xl border border-slate-200/80 bg-white p-4 shadow-2xs space-y-3"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <div className="flex items-center gap-2">
                          <span className="inline-flex items-center gap-1 text-sm font-bold text-teal-700">
                            <Clock className="h-3.5 w-3.5" />
                            {timeLabel}
                          </span>
                          <button
                            type="button"
                            onClick={() =>
                              setOpenStatusId(isStatusOpen ? null : apt.id)
                            }
                            className={`rounded-full border px-2.5 py-0.5 text-[11px] font-semibold ${meta.badgeClass}`}
                          >
                            {meta.label}
                          </button>
                        </div>
                        <button
                          type="button"
                          onClick={() => setEditingAppointment(apt)}
                          className="mt-1 block text-left w-full"
                        >
                          <h2 className="text-base font-semibold text-slate-900 hover:text-teal-700">
                            {apt.patientName}
                            {apt.planType && (
                              <span className="ml-2 rounded-md bg-slate-100 px-2 py-0.5 text-[10px] font-medium text-slate-600">
                                {apt.planType}
                              </span>
                            )}
                          </h2>
                          {apt.notes && (
                            <p className="text-xs text-slate-500">{apt.notes}</p>
                          )}
                        </button>
                      </div>
                    </div>

                    {/* Tooltip / Popover de Estado do Paciente */}
                    {isStatusOpen && (
                      <div className="rounded-2xl border border-slate-200 bg-slate-50 p-2 shadow-md">
                        <p className="px-2 pb-1.5 text-[10px] font-semibold uppercase tracking-wider text-slate-400">
                          Alterar estado do paciente
                        </p>
                        <div className="grid grid-cols-2 gap-1.5">
                          {ALL_STATUSES.map((st) => (
                            <button
                              key={st}
                              type="button"
                              onClick={() => updateStatus(apt.id, st)}
                              className={`rounded-xl border px-2.5 py-1.5 text-left text-xs font-semibold transition ${
                                apt.status === st
                                  ? STATUS_META[st].badgeClass
                                  : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-100'
                              }`}
                            >
                              {STATUS_META[st].label}
                            </button>
                          ))}
                        </div>
                      </div>
                    )}

                    {/* 1-Tap Actions */}
                    <div className="grid grid-cols-3 gap-2 pt-1">
                      <button
                        type="button"
                        onClick={() => handleWhatsAppClick(apt)}
                        className="flex items-center justify-center gap-1.5 rounded-2xl bg-emerald-600 py-2.5 text-xs font-semibold text-white shadow-2xs active:scale-95"
                      >
                        <MessageCircle className="h-4 w-4" />
                        WhatsApp
                      </button>

                      <button
                        type="button"
                        onClick={() =>
                          setOpenStatusId(isStatusOpen ? null : apt.id)
                        }
                        className="flex items-center justify-center gap-1.5 rounded-2xl border border-slate-200 bg-slate-50 py-2.5 text-xs font-semibold text-slate-700 active:scale-95"
                      >
                        {apt.status === 'confirmado' ? (
                          <CheckCircle2 className="h-4 w-4 text-emerald-600" />
                        ) : (
                          <RefreshCw className="h-3.5 w-3.5 text-slate-500" />
                        )}
                        Status
                      </button>

                      <button
                        type="button"
                        onClick={() => handleOpenProntuario(apt)}
                        className="flex items-center justify-center gap-1.5 rounded-2xl border border-teal-200 bg-teal-50 py-2.5 text-xs font-semibold text-teal-800 active:scale-95"
                      >
                        <FileText className="h-4 w-4" />
                        Prontuário
                      </button>
                    </div>
                  </article>
                );
              })
            )}
          </>
        )}
      </main>

      {showInstallGuide && (
        <div className="fixed inset-0 z-50 flex items-end justify-center bg-slate-900/50 backdrop-blur-xs">
          <div className="w-full max-w-[430px] rounded-t-3xl bg-white p-5 shadow-2xl space-y-3">
            <h2 className="text-base font-bold text-slate-900">
              Instalar App na Tela Inicial
            </h2>
            <p className="text-xs text-slate-600 leading-relaxed">
              <strong>Android (Chrome):</strong> toque no menu <strong>⋮</strong>{' '}
              no canto superior direito e selecione{' '}
              <strong>Instalar aplicativo</strong>.
            </p>
            <p className="text-xs text-slate-600 leading-relaxed">
              <strong>iPhone (Safari):</strong> toque no ícone de{' '}
              <strong>Compartilhar</strong> na barra inferior e escolha{' '}
              <strong>Adicionar à Tela de Início</strong>.
            </p>
            <button
              type="button"
              onClick={() => setShowInstallGuide(false)}
              className="w-full rounded-2xl bg-teal-700 py-2.5 text-sm font-semibold text-white"
            >
              Entendi
            </button>
          </div>
        </div>
      )}

      {showSettings && (
        <ReminderSettingsModal onClose={() => setShowSettings(false)} />
      )}

      {(showNewPatient || editingAppointment) && (
        <PatientFormModal
          initialAppointment={editingAppointment}
          patientAppointments={
            editingAppointment
              ? appointments.filter(
                  (a) => a.patientId === editingAppointment.patientId
                )
              : []
          }
          onOpenProntuario={
            editingAppointment
              ? () => handleOpenProntuario(editingAppointment)
              : undefined
          }
          onClose={() => {
            setShowNewPatient(false);
            setEditingAppointment(null);
          }}
          onSave={handleSaveAppointment}
        />
      )}

      {selectedPatient && (
        <ProntuarioSheet
          patientId={selectedPatient.id}
          patientName={selectedPatient.name}
          records={records.filter((r) => r.patientId === selectedPatient.id)}
          onClose={() => setSelectedPatient(null)}
          onAddRecord={handleAddRecord}
        />
      )}
    </div>
  );
};
