import React, { useState } from 'react';
import {
  Copy,
  Dumbbell,
  Edit3,
  Flame,
  Play,
  Plus,
  Trash2,
} from 'lucide-react';
import type { CatalogExercise, Routine, WorkoutSession } from '../types/workout';
import { formatRelativeDate } from '../utils/metrics';
import { RoutineEditorModal } from './RoutineEditorModal';

interface TrainViewProps {
  routines: Routine[];
  history: WorkoutSession[];
  catalog: CatalogExercise[];
  catalogMap: Map<string, CatalogExercise>;
  unit: 'kg' | 'lb';
  defaultRestSeconds: number;
  onStartFreeWorkout: () => void;
  onStartRoutine: (routine: Routine) => void;
  onSaveRoutine: (routine: Routine) => void;
  onDuplicateRoutine: (routine: Routine) => void;
  onDeleteRoutine: (routineId: string) => void;
}

export const TrainView: React.FC<TrainViewProps> = ({
  routines,
  history,
  catalog,
  catalogMap,
  unit,
  defaultRestSeconds,
  onStartFreeWorkout,
  onStartRoutine,
  onSaveRoutine,
  onDuplicateRoutine,
  onDeleteRoutine,
}) => {
  const [editingRoutine, setEditingRoutine] = useState<Routine | null | 'new'>(null);

  const completed = history.filter((s) => s.finishedAt !== null);
  const weekAgo = Date.now() - 7 * 24 * 60 * 60 * 1000;
  const sessionsThisWeek = completed.filter((s) => (s.finishedAt ?? 0) >= weekAgo).length;

  const getLastRoutineDate = (routineId: string): number | null => {
    const match = completed
      .filter((s) => s.routineId === routineId)
      .sort((a, b) => (b.finishedAt ?? 0) - (a.finishedAt ?? 0))[0];
    return match?.finishedAt ?? null;
  };

  return (
    <div className="mx-auto max-w-lg px-4 pt-4 pb-28 space-y-5 safe-top">
      {/* Header brand */}
      <div className="flex items-center justify-between">
        <div>
          <div className="flex items-center gap-2">
            <span className="inline-block h-2.5 w-2.5 rounded-full bg-[#F5A623]" />
            <h1 className="text-2xl font-bold tracking-tight text-[#F3F4F6]">FORJA</h1>
          </div>
          <p className="text-xs text-[#9CA3AF]">Tu consola personal · 100% offline</p>
        </div>
        <div className="flex items-center gap-1.5 rounded-xl border border-[#272B36] bg-[#13151A] px-3 py-2">
          <Flame className="h-4 w-4 text-[#F5A623]" />
          <span className="font-mono text-sm font-bold tabular-nums text-[#F3F4F6]">
            {sessionsThisWeek}
          </span>
          <span className="text-[11px] text-[#9CA3AF]">esta sem.</span>
        </div>
      </div>

      {/* Quick free workout CTA */}
      <button
        type="button"
        onClick={onStartFreeWorkout}
        className="flex min-h-[58px] w-full items-center justify-between rounded-2xl bg-[#F5A623] px-5 text-[#0B0C0F] shadow-lg shadow-[#F5A623]/15 active:scale-[0.98] transition-transform"
      >
        <div className="text-left">
          <p className="text-base font-bold leading-tight">Entrenamiento libre</p>
          <p className="text-xs font-medium text-[#0B0C0F]/75">
            Empieza ya y añade ejercicios al vuelo
          </p>
        </div>
        <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#0B0C0F]/15">
          <Plus className="h-6 w-6 stroke-[2.5]" />
        </div>
      </button>

      {/* Routines section */}
      <div className="space-y-3">
        <div className="flex items-center justify-between">
          <h2 className="text-sm font-bold uppercase tracking-wider text-[#9CA3AF]">
            Mis rutinas ({routines.length})
          </h2>
          <button
            type="button"
            onClick={() => setEditingRoutine('new')}
            className="flex items-center gap-1 rounded-xl border border-[#272B36] bg-[#13151A] px-3 py-1.5 text-xs font-semibold text-[#F5A623] active:scale-95"
          >
            <Plus className="h-3.5 w-3.5" /> Nueva
          </button>
        </div>

        {routines.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-[#272B36] bg-[#13151A] p-8 text-center">
            <Dumbbell className="mx-auto h-8 w-8 text-[#6B7280] mb-2" />
            <p className="text-sm font-semibold text-[#D1D5DB]">Sin rutinas guardadas</p>
            <p className="mt-1 text-xs text-[#6B7280]">
              Crea una plantilla para arrancar cada sesión en un toque.
            </p>
          </div>
        ) : (
          <div className="space-y-3">
            {routines.map((routine) => {
              const lastDate = getLastRoutineDate(routine.id);
              const muscles = Array.from(
                new Set(
                  routine.exercises.flatMap(
                    (e) => catalogMap.get(e.exerciseId)?.primaryMuscles ?? []
                  )
                )
              ).slice(0, 4);

              return (
                <div
                  key={routine.id}
                  className="relative overflow-hidden rounded-2xl border border-[#272B36] bg-[#13151A]"
                >
                  <div
                    className="absolute bottom-0 left-0 top-0 w-1"
                    style={{ backgroundColor: routine.color }}
                  />
                  <div className="p-4 pl-5">
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <h3 className="truncate text-base font-bold text-[#F3F4F6]">
                          {routine.name}
                        </h3>
                        <p className="mt-0.5 text-xs text-[#9CA3AF]">
                          {routine.exercises.length} ejercicios
                          {lastDate ? ` · Última vez: ${formatRelativeDate(lastDate)}` : ' · Sin estrenar'}
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => onStartRoutine(routine)}
                        className="flex min-h-[40px] shrink-0 items-center gap-1.5 rounded-xl bg-[#1B1E26] border border-[#272B36] px-3.5 text-xs font-bold text-[#F5A623] active:scale-95"
                      >
                        <Play className="h-3.5 w-3.5 fill-current" />
                        Iniciar
                      </button>
                    </div>

                    {muscles.length > 0 && (
                      <div className="mt-2.5 flex flex-wrap gap-1.5">
                        {muscles.map((m) => (
                          <span
                            key={m}
                            className="rounded-md bg-[#0B0C0F] px-2 py-0.5 text-[10px] font-medium text-[#9CA3AF] border border-[#272B36]"
                          >
                            {m}
                          </span>
                        ))}
                      </div>
                    )}

                    {routine.notes && (
                      <p className="mt-2 text-xs text-[#6B7280] line-clamp-1">
                        {routine.notes}
                      </p>
                    )}

                    <div className="mt-3 flex items-center gap-2 border-t border-[#272B36]/60 pt-2.5">
                      <button
                        type="button"
                        onClick={() => setEditingRoutine(routine)}
                        className="flex items-center gap-1 rounded-lg px-2 py-1 text-xs font-medium text-[#9CA3AF] active:bg-[#1B1E26]"
                      >
                        <Edit3 className="h-3.5 w-3.5" /> Editar
                      </button>
                      <button
                        type="button"
                        onClick={() => onDuplicateRoutine(routine)}
                        className="flex items-center gap-1 rounded-lg px-2 py-1 text-xs font-medium text-[#9CA3AF] active:bg-[#1B1E26]"
                      >
                        <Copy className="h-3.5 w-3.5" /> Duplicar
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          if (window.confirm(`¿Eliminar rutina "${routine.name}"?`)) {
                            onDeleteRoutine(routine.id);
                          }
                        }}
                        className="ml-auto flex items-center gap-1 rounded-lg px-2 py-1 text-xs font-medium text-[#EF4444]/80 active:bg-[#EF4444]/10"
                      >
                        <Trash2 className="h-3.5 w-3.5" /> Borrar
                      </button>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {editingRoutine !== null && (
        <RoutineEditorModal
          initial={editingRoutine === 'new' ? null : editingRoutine}
          catalog={catalog}
          catalogMap={catalogMap}
          history={history}
          unit={unit}
          defaultRestSeconds={defaultRestSeconds}
          onClose={() => setEditingRoutine(null)}
          onSave={(r) => {
            onSaveRoutine(r);
            setEditingRoutine(null);
          }}
        />
      )}
    </div>
  );
};
