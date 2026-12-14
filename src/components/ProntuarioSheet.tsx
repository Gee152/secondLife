import React, { useState } from 'react';
import { X, FileText, Activity, Plus } from 'lucide-react';
import type { PelvicRecord } from '../types/clinical';

interface ProntuarioSheetProps {
  patientName: string;
  patientId: string;
  records: PelvicRecord[];
  onClose: () => void;
  onAddRecord: (record: Omit<PelvicRecord, 'id' | 'recordedAt'>) => void;
}

export const ProntuarioSheet: React.FC<ProntuarioSheetProps> = ({
  patientName,
  patientId,
  records,
  onClose,
  onAddRecord,
}) => {
  const [showForm, setShowForm] = useState(false);
  const [oxfordGrade, setOxfordGrade] = useState(3);
  const [evaScore, setEvaScore] = useState(0);
  const [perfectP, setPerfectP] = useState(3);
  const [perfectE, setPerfectE] = useState(5);
  const [clinicalNotes, setClinicalNotes] = useState('');

  const latest = records[0];

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!clinicalNotes.trim()) return;
    onAddRecord({
      patientId,
      oxfordGrade,
      evaScore,
      perfectP,
      perfectE,
      clinicalNotes: clinicalNotes.trim(),
    });
    setClinicalNotes('');
    setShowForm(false);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-slate-900/50 backdrop-blur-xs">
      <div className="w-full max-w-[430px] max-h-[88vh] flex flex-col rounded-t-3xl bg-white shadow-2xl">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-slate-100 px-5 py-4">
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-teal-50 text-teal-700">
              <FileText className="h-5 w-5" />
            </div>
            <div>
              <h2 className="text-base font-semibold text-slate-900">
                {patientName}
              </h2>
              <p className="text-xs text-slate-500">Prontuário Pélvico</p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-full p-2 text-slate-400 hover:bg-slate-100 hover:text-slate-600"
            aria-label="Fechar prontuário"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Content */}
        <div className="flex-1 overflow-y-auto px-5 py-4 space-y-4">
          {latest?.anamnesis && (
            <div className="rounded-2xl bg-slate-50 p-3.5">
              <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                Anamnese Resumida
              </p>
              <p className="mt-1 text-sm text-slate-700 leading-relaxed">
                {latest.anamnesis}
              </p>
            </div>
          )}

          {latest && (
            <div className="grid grid-cols-3 gap-2">
              <div className="rounded-2xl border border-slate-100 bg-white p-3 text-center">
                <span className="text-[11px] font-medium text-slate-400">
                  Oxford
                </span>
                <p className="mt-0.5 text-lg font-bold text-teal-700">
                  {latest.oxfordGrade ?? '-'}/5
                </p>
              </div>
              <div className="rounded-2xl border border-slate-100 bg-white p-3 text-center">
                <span className="text-[11px] font-medium text-slate-400">
                  PERFECT (P/E)
                </span>
                <p className="mt-0.5 text-lg font-bold text-teal-700">
                  {latest.perfectP ?? '-'}/{latest.perfectE ?? '-'}s
                </p>
              </div>
              <div className="rounded-2xl border border-slate-100 bg-white p-3 text-center">
                <span className="text-[11px] font-medium text-slate-400">
                  EVA (Dor)
                </span>
                <p className="mt-0.5 text-lg font-bold text-amber-600">
                  {latest.evaScore ?? '-'}/10
                </p>
              </div>
            </div>
          )}

          <div className="flex items-center justify-between pt-1">
            <h3 className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-slate-500">
              <Activity className="h-3.5 w-3.5" />
              Evoluções ({records.length})
            </h3>
            <button
              type="button"
              onClick={() => setShowForm((v) => !v)}
              className="inline-flex items-center gap-1 rounded-full bg-teal-600 px-3 py-1.5 text-xs font-medium text-white active:scale-95"
            >
              <Plus className="h-3.5 w-3.5" />
              Nova Evolução
            </button>
          </div>

          {showForm && (
            <form
              onSubmit={handleSubmit}
              className="rounded-2xl border border-teal-100 bg-teal-50/40 p-3.5 space-y-3"
            >
              <div className="grid grid-cols-2 gap-2.5">
                <label className="block text-xs text-slate-600">
                  Oxford (0–5)
                  <input
                    type="number"
                    min={0}
                    max={5}
                    value={oxfordGrade}
                    onChange={(e) => setOxfordGrade(Number(e.target.value))}
                    className="mt-1 w-full rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-sm"
                  />
                </label>
                <label className="block text-xs text-slate-600">
                  EVA (0–10)
                  <input
                    type="number"
                    min={0}
                    max={10}
                    value={evaScore}
                    onChange={(e) => setEvaScore(Number(e.target.value))}
                    className="mt-1 w-full rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-sm"
                  />
                </label>
                <label className="block text-xs text-slate-600">
                  PERFECT P (0–5)
                  <input
                    type="number"
                    min={0}
                    max={5}
                    value={perfectP}
                    onChange={(e) => setPerfectP(Number(e.target.value))}
                    className="mt-1 w-full rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-sm"
                  />
                </label>
                <label className="block text-xs text-slate-600">
                  PERFECT E (seg)
                  <input
                    type="number"
                    min={0}
                    max={10}
                    value={perfectE}
                    onChange={(e) => setPerfectE(Number(e.target.value))}
                    className="mt-1 w-full rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-sm"
                  />
                </label>
              </div>
              <textarea
                rows={3}
                required
                placeholder="Conduta, biofeedback, resposta da paciente..."
                value={clinicalNotes}
                onChange={(e) => setClinicalNotes(e.target.value)}
                className="w-full rounded-xl border border-slate-200 bg-white p-2.5 text-sm focus:border-teal-500 focus:outline-none"
              />
              <div className="flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setShowForm(false)}
                  className="rounded-xl px-3 py-1.5 text-xs font-medium text-slate-600"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  className="rounded-xl bg-teal-700 px-4 py-1.5 text-xs font-semibold text-white"
                >
                  Salvar Evolução
                </button>
              </div>
            </form>
          )}

          <div className="space-y-2.5 pb-4">
            {records.length === 0 ? (
              <p className="text-center text-sm text-slate-400 py-6">
                Nenhuma evolução registrada ainda.
              </p>
            ) : (
              records.map((rec) => (
                <div
                  key={rec.id}
                  className="rounded-2xl border border-slate-100 bg-white p-3.5 shadow-2xs"
                >
                  <div className="flex items-center justify-between text-[11px] text-slate-400">
                    <span>
                      {new Date(rec.recordedAt).toLocaleDateString('pt-BR', {
                        day: '2-digit',
                        month: 'short',
                        year: 'numeric',
                      })}
                    </span>
                    <span>
                      Oxford {rec.oxfordGrade ?? '-'} · EVA {rec.evaScore ?? '-'}
                    </span>
                  </div>
                  <p className="mt-1.5 text-sm text-slate-700 leading-relaxed">
                    {rec.clinicalNotes}
                  </p>
                </div>
              ))
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
