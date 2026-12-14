import React, { useState } from 'react';
import { Bell, X } from 'lucide-react';

const SETTINGS_KEY = 'carol_reminder_settings';

export interface ReminderSettings {
  enabled: boolean;
  minutesBefore: number;
  template: string;
}

const DEFAULT_SETTINGS: ReminderSettings = {
  enabled: true,
  minutesBefore: 30,
  template:
    'Olá, {nome}! 😊 Seu atendimento de Fisioterapia Pélvica está marcado para daqui a {minutos} minutos ({horario}). Estamos te aguardando! (Mensagem automática)',
};

export function loadReminderSettings(): ReminderSettings {
  try {
    const raw = localStorage.getItem(SETTINGS_KEY);
    if (!raw) return DEFAULT_SETTINGS;
    return { ...DEFAULT_SETTINGS, ...(JSON.parse(raw) as Partial<ReminderSettings>) };
  } catch {
    return DEFAULT_SETTINGS;
  }
}

interface ReminderSettingsModalProps {
  onClose: () => void;
}

export const ReminderSettingsModal: React.FC<ReminderSettingsModalProps> = ({
  onClose,
}) => {
  const [settings, setSettings] = useState<ReminderSettings>(loadReminderSettings);

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    localStorage.setItem(SETTINGS_KEY, JSON.stringify(settings));
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-slate-900/50 backdrop-blur-xs">
      <div className="w-full max-w-[430px] rounded-t-3xl bg-white p-5 shadow-2xl">
        <div className="flex items-center justify-between border-b border-slate-100 pb-3">
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-teal-50 text-teal-700">
              <Bell className="h-5 w-5" />
            </div>
            <div>
              <h2 className="text-base font-semibold text-slate-900">
                Lembrete Automático (Root)
              </h2>
              <p className="text-xs text-slate-500">
                Configuração de disparo antes da sessão
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-full p-2 text-slate-400 hover:bg-slate-100"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <form onSubmit={handleSave} className="mt-4 space-y-3.5">
          <label className="flex items-center justify-between rounded-2xl border border-slate-200 px-3.5 py-2.5 text-sm font-medium text-slate-800">
            <span>Ativar envio automático</span>
            <input
              type="checkbox"
              checked={settings.enabled}
              onChange={(e) =>
                setSettings({ ...settings, enabled: e.target.checked })
              }
              className="h-4 w-4 accent-teal-700"
            />
          </label>

          <label className="block text-xs font-medium text-slate-600">
            Enviar quantos minutos antes do atendimento?
            <input
              type="number"
              min={5}
              max={240}
              required
              value={settings.minutesBefore}
              onChange={(e) =>
                setSettings({
                  ...settings,
                  minutesBefore: Number(e.target.value),
                })
              }
              className="mt-1 w-full rounded-xl border border-slate-200 px-3.5 py-2 text-sm text-slate-900"
            />
          </label>

          <label className="block text-xs font-medium text-slate-600">
            Texto da mensagem automática
            <textarea
              rows={4}
              required
              value={settings.template}
              onChange={(e) =>
                setSettings({ ...settings, template: e.target.value })
              }
              className="mt-1 w-full rounded-xl border border-slate-200 p-3 text-sm text-slate-900 focus:border-teal-500 focus:outline-none"
            />
            <span className="mt-1 block text-[11px] text-slate-400">
              Variáveis: <code>{'{nome}'}</code>, <code>{'{horario}'}</code>,{' '}
              <code>{'{minutos}'}</code>
            </span>
          </label>

          <button
            type="submit"
            className="w-full rounded-2xl bg-teal-700 py-3 text-sm font-semibold text-white shadow-sm"
          >
            Salvar Configuração
          </button>
        </form>
      </div>
    </div>
  );
};
