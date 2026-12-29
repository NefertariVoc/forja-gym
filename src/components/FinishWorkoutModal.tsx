import React, { useState } from 'react';
import { CheckCircle2, Trophy, X } from 'lucide-react';
import type { WorkoutSession } from '../types/workout';
import { calculateSessionSummary, formatDuration, formatNumber } from '../utils/metrics';

interface FinishWorkoutModalProps {
  session: WorkoutSession;
  unit: 'kg' | 'lb';
  hasRoutineTemplate: boolean;
  onConfirmFinish: (notes: string, updateRoutine: boolean) => void;
  onClose: () => void;
}

export const FinishWorkoutModal: React.FC<FinishWorkoutModalProps> = ({
  session,
  unit,
  hasRoutineTemplate,
  onConfirmFinish,
  onClose,
}) => {
  const [notes, setNotes] = useState(session.notes);
  const [updateRoutine, setUpdateRoutine] = useState(false);

  const summary = calculateSessionSummary(session);
  const durationSeconds = Math.max(0, Math.floor((Date.now() - session.startedAt) / 1000));

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-black/80 backdrop-blur-sm sm:items-center sm:p-4"
      onClick={onClose}
    >
      <div
        className="w-full max-w-md rounded-t-3xl border border-[#272B36] bg-[#13151A] p-5 space-y-4 safe-bottom sm:rounded-3xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between">
          <div className="flex items-center gap-2.5">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#22C55E]/20 text-[#22C55E]">
              <CheckCircle2 className="h-6 w-6" />
            </div>
            <div>
              <h2 className="text-lg font-bold text-[#F3F4F6]">Finalizar sesión</h2>
              <p className="text-xs text-[#9CA3AF]">{session.name}</p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="flex h-9 w-9 items-center justify-center rounded-xl border border-[#272B36] bg-[#1B1E26] text-[#D1D5DB]"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="grid grid-cols-3 gap-2">
          <div className="rounded-xl border border-[#272B36] bg-[#0B0C0F] p-3 text-center">
            <p className="text-[10px] uppercase tracking-wider text-[#9CA3AF]">Tiempo</p>
            <p className="mt-1 font-mono text-base font-bold tabular-nums text-[#F3F4F6]">
              {formatDuration(durationSeconds)}
            </p>
          </div>
          <div className="rounded-xl border border-[#272B36] bg-[#0B0C0F] p-3 text-center">
            <p className="text-[10px] uppercase tracking-wider text-[#9CA3AF]">Volumen</p>
            <p className="mt-1 font-mono text-base font-bold tabular-nums text-[#F5A623]">
              {formatNumber(summary.totalVolume)}
            </p>
            <p className="text-[9px] text-[#6B7280]">{unit}</p>
          </div>
          <div className="rounded-xl border border-[#272B36] bg-[#0B0C0F] p-3 text-center">
            <p className="text-[10px] uppercase tracking-wider text-[#9CA3AF]">Series</p>
            <p className="mt-1 font-mono text-base font-bold tabular-nums text-[#22C55E]">
              {summary.completedWorkingSets}
            </p>
          </div>
        </div>

        {summary.prCount > 0 && (
          <div className="flex items-center gap-2 rounded-xl border border-[#22C55E]/40 bg-[#22C55E]/15 px-3.5 py-2.5 text-sm font-bold text-[#22C55E]">
            <Trophy className="h-5 w-5" />
            <span>
              ¡{summary.prCount} {summary.prCount === 1 ? 'nuevo récord personal' : 'nuevos récords personales'}!
            </span>
          </div>
        )}

        <div>
          <label className="mb-1 block text-xs font-semibold text-[#9CA3AF]">
            Notas de la sesión (opcional)
          </label>
          <textarea
            rows={2}
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            placeholder="Sensaciones, energía, sueño..."
            className="w-full rounded-xl border border-[#272B36] bg-[#0B0C0F] px-3 py-2 text-sm text-[#F3F4F6] placeholder-[#4B5563] focus:border-[#F5A623] focus:outline-none"
          />
        </div>

        {hasRoutineTemplate && (
          <label className="flex cursor-pointer items-center gap-2.5 rounded-xl border border-[#272B36] bg-[#0B0C0F] px-3 py-2.5">
            <input
              type="checkbox"
              checked={updateRoutine}
              onChange={(e) => setUpdateRoutine(e.target.checked)}
              className="h-4 w-4 accent-[#F5A623]"
            />
            <span className="text-xs text-[#D1D5DB]">
              Actualizar plantilla de rutina con estos ejercicios/series
            </span>
          </label>
        )}

        <button
          type="button"
          onClick={() => onConfirmFinish(notes, updateRoutine)}
          className="min-h-[48px] w-full rounded-2xl bg-[#22C55E] text-sm font-bold text-[#0B0C0F] active:scale-[0.98]"
        >
          Guardar entrenamiento
        </button>
      </div>
    </div>
  );
};
