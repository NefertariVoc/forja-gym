import React, { useState } from 'react';
import {
  ArrowDown,
  ArrowUp,
  Maximize2,
  Plus,
  Trash2,
  X,
} from 'lucide-react';
import type {
  CatalogExercise,
  Routine,
  RoutineExercise,
  WorkoutSession,
} from '../types/workout';
import { ROUTINE_COLORS } from '../utils/constants';
import { getBestExerciseImageSource } from '../utils/catalog';
import { createId, formatDuration } from '../utils/metrics';
import { ExercisePickerModal } from './ExercisePickerModal';
import { ExerciseDetailModal } from './ExerciseDetailModal';
import { ExerciseImage } from './ExerciseImage';

interface RoutineEditorModalProps {
  initial?: Routine | null;
  catalog: CatalogExercise[];
  catalogMap: Map<string, CatalogExercise>;
  history: WorkoutSession[];
  unit: 'kg' | 'lb';
  defaultRestSeconds: number;
  onSave: (routine: Routine) => void;
  onClose: () => void;
}

export const RoutineEditorModal: React.FC<RoutineEditorModalProps> = ({
  initial,
  catalog,
  catalogMap,
  history,
  unit,
  defaultRestSeconds,
  onSave,
  onClose,
}) => {
  const [name, setName] = useState(initial?.name ?? '');
  const [notes, setNotes] = useState(initial?.notes ?? '');
  const [color, setColor] = useState(initial?.color ?? ROUTINE_COLORS[0]);
  const [exercises, setExercises] = useState<RoutineExercise[]>(initial?.exercises ?? []);
  const [showPicker, setShowPicker] = useState(false);
  const [previewState, setPreviewState] = useState<{
    exercise: CatalogExercise;
    fromPicker: boolean;
  } | null>(null);

  const addExerciseToRoutine = (ex: CatalogExercise) => {
    setExercises((prev) => [
      ...prev,
      {
        exerciseId: ex.id,
        defaultSets: 3,
        defaultRestSeconds,
      },
    ]);
  };

  const handleSave = () => {
    const cleanName = name.trim();
    if (!cleanName) return;
    onSave({
      id: initial?.id ?? createId('routine'),
      name: cleanName,
      color,
      notes: notes.trim(),
      exercises,
      updatedAt: Date.now(),
    });
  };

  const move = (idx: number, dir: -1 | 1) => {
    const nextIdx = idx + dir;
    if (nextIdx < 0 || nextIdx >= exercises.length) return;
    const copy = [...exercises];
    const [item] = copy.splice(idx, 1);
    copy.splice(nextIdx, 0, item);
    setExercises(copy);
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-black/80 backdrop-blur-sm sm:items-center sm:p-4"
      onClick={onClose}
    >
      <div
        className="flex max-h-[92dvh] w-full max-w-lg flex-col overflow-hidden rounded-t-3xl border border-[#272B36] bg-[#13151A] sm:rounded-3xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between border-b border-[#272B36] px-5 py-4">
          <h2 className="text-lg font-bold text-[#F3F4F6]">
            {initial ? 'Editar rutina' : 'Nueva rutina'}
          </h2>
          <button
            type="button"
            onClick={onClose}
            className="flex h-9 w-9 items-center justify-center rounded-xl border border-[#272B36] bg-[#1B1E26] text-[#D1D5DB]"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto px-5 py-4 space-y-4">
          <div>
            <label className="mb-1.5 block text-xs font-semibold text-[#9CA3AF]">
              Nombre de la rutina
            </label>
            <input
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Ej. Torso A · Fuerza"
              className="min-h-[46px] w-full rounded-xl border border-[#272B36] bg-[#0B0C0F] px-3.5 text-base font-semibold text-[#F3F4F6] placeholder-[#4B5563] focus:border-[#F5A623] focus:outline-none"
            />
          </div>

          <div>
            <label className="mb-1.5 block text-xs font-semibold text-[#9CA3AF]">
              Color identificador
            </label>
            <div className="flex gap-2.5">
              {ROUTINE_COLORS.map((c) => (
                <button
                  key={c}
                  type="button"
                  onClick={() => setColor(c)}
                  className={`h-8 w-8 rounded-full border-2 transition-transform ${
                    color === c ? 'scale-110 border-white' : 'border-transparent opacity-70'
                  }`}
                  style={{ backgroundColor: c }}
                />
              ))}
            </div>
          </div>

          <div>
            <label className="mb-1.5 block text-xs font-semibold text-[#9CA3AF]">
              Notas (opcional)
            </label>
            <input
              type="text"
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="Enfoque, rangos de reps..."
              className="min-h-[42px] w-full rounded-xl border border-[#272B36] bg-[#0B0C0F] px-3 text-sm text-[#F3F4F6] placeholder-[#4B5563] focus:border-[#F5A623] focus:outline-none"
            />
          </div>

          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold uppercase tracking-wider text-[#9CA3AF]">
                Ejercicios ({exercises.length})
              </span>
              <button
                type="button"
                onClick={() => setShowPicker(true)}
                className="flex items-center gap-1 rounded-lg bg-[#F5A623]/15 px-2.5 py-1.5 text-xs font-bold text-[#F5A623]"
              >
                <Plus className="h-3.5 w-3.5" /> Añadir
              </button>
            </div>

            {exercises.length === 0 ? (
              <div className="rounded-xl border border-dashed border-[#272B36] bg-[#0B0C0F] p-5 text-center text-xs text-[#6B7280]">
                Añade los ejercicios de esta rutina.
              </div>
            ) : (
              <div className="space-y-2">
                {exercises.map((item, idx) => {
                  const cat = catalogMap.get(item.exerciseId);
                  const thumbSrc = cat ? getBestExerciseImageSource(cat) : null;
                  return (
                    <div
                      key={`${item.exerciseId}-${idx}`}
                      className="rounded-xl border border-[#272B36] bg-[#0B0C0F] p-3"
                    >
                      <div className="flex items-start justify-between gap-2.5">
                        <button
                          type="button"
                          disabled={!cat}
                          onClick={() =>
                            cat && setPreviewState({ exercise: cat, fromPicker: false })
                          }
                          aria-label={`Ver vista previa de ${cat?.nameEs ?? item.exerciseId}`}
                          className="group flex min-w-0 flex-1 items-center gap-2.5 text-left"
                        >
                          <div className="relative h-12 w-12 shrink-0 overflow-hidden rounded-xl border border-[#272B36] bg-[#13151A]">
                            <ExerciseImage
                              imageSource={thumbSrc}
                              alt={cat?.nameEs ?? item.exerciseId}
                              className="h-full w-full object-cover"
                            />
                            {cat && (
                              <span className="absolute bottom-0.5 right-0.5 flex h-4 w-4 items-center justify-center rounded bg-black/75 text-[#F5A623]">
                                <Maximize2 className="h-2.5 w-2.5" />
                              </span>
                            )}
                          </div>
                          <div className="min-w-0">
                            <p className="truncate text-sm font-semibold text-[#F3F4F6] group-active:text-[#F5A623]">
                              {cat?.nameEs ?? item.exerciseId}
                            </p>
                            <p className="truncate text-[11px] text-[#9CA3AF]">
                              {cat?.primaryMuscles.join(', ')}
                            </p>
                          </div>
                        </button>
                        <div className="flex items-center gap-1 shrink-0">
                          <button
                            type="button"
                            disabled={idx === 0}
                            onClick={() => move(idx, -1)}
                            className="p-1 text-[#9CA3AF] disabled:opacity-30"
                          >
                            <ArrowUp className="h-4 w-4" />
                          </button>
                          <button
                            type="button"
                            disabled={idx === exercises.length - 1}
                            onClick={() => move(idx, 1)}
                            className="p-1 text-[#9CA3AF] disabled:opacity-30"
                          >
                            <ArrowDown className="h-4 w-4" />
                          </button>
                          <button
                            type="button"
                            onClick={() =>
                              setExercises((prev) => prev.filter((_, i) => i !== idx))
                            }
                            className="p-1 text-[#EF4444]"
                          >
                            <Trash2 className="h-4 w-4" />
                          </button>
                        </div>
                      </div>
                      <div className="mt-2.5 flex items-center gap-3 text-xs">
                        <div className="flex items-center gap-1.5">
                          <span className="text-[#9CA3AF]">Series:</span>
                          <button
                            type="button"
                            onClick={() =>
                              setExercises((prev) =>
                                prev.map((e, i) =>
                                  i === idx
                                    ? { ...e, defaultSets: Math.max(1, e.defaultSets - 1) }
                                    : e
                                )
                              )
                            }
                            className="h-7 w-7 rounded-lg bg-[#1B1E26] font-mono font-bold text-[#F3F4F6]"
                          >
                            -
                          </button>
                          <span className="w-4 text-center font-mono font-bold text-[#F3F4F6]">
                            {item.defaultSets}
                          </span>
                          <button
                            type="button"
                            onClick={() =>
                              setExercises((prev) =>
                                prev.map((e, i) =>
                                  i === idx
                                    ? { ...e, defaultSets: Math.min(12, e.defaultSets + 1) }
                                    : e
                                )
                              )
                            }
                            className="h-7 w-7 rounded-lg bg-[#1B1E26] font-mono font-bold text-[#F3F4F6]"
                          >
                            +
                          </button>
                        </div>
                        <div className="flex items-center gap-1.5 ml-auto">
                          <span className="text-[#9CA3AF]">Descanso:</span>
                          <button
                            type="button"
                            onClick={() =>
                              setExercises((prev) =>
                                prev.map((e, i) =>
                                  i === idx
                                    ? {
                                        ...e,
                                        defaultRestSeconds: Math.max(
                                          30,
                                          e.defaultRestSeconds - 15
                                        ),
                                      }
                                    : e
                                )
                              )
                            }
                            className="h-7 w-7 rounded-lg bg-[#1B1E26] font-mono font-bold text-[#F3F4F6]"
                          >
                            -
                          </button>
                          <span className="w-11 text-center font-mono text-[11px] font-bold text-[#F5A623]">
                            {formatDuration(item.defaultRestSeconds)}
                          </span>
                          <button
                            type="button"
                            onClick={() =>
                              setExercises((prev) =>
                                prev.map((e, i) =>
                                  i === idx
                                    ? {
                                        ...e,
                                        defaultRestSeconds: Math.min(
                                          360,
                                          e.defaultRestSeconds + 15
                                        ),
                                      }
                                    : e
                                )
                              )
                            }
                            className="h-7 w-7 rounded-lg bg-[#1B1E26] font-mono font-bold text-[#F3F4F6]"
                          >
                            +
                          </button>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>

        <div className="border-t border-[#272B36] p-4 safe-bottom">
          <button
            type="button"
            disabled={!name.trim()}
            onClick={handleSave}
            className="min-h-[48px] w-full rounded-2xl bg-[#F5A623] text-sm font-bold text-[#0B0C0F] disabled:opacity-40 active:scale-[0.98]"
          >
            Guardar rutina
          </button>
        </div>
      </div>

      {showPicker && (
        <ExercisePickerModal
          catalog={catalog}
          onClose={() => setShowPicker(false)}
          onPreview={(ex) => setPreviewState({ exercise: ex, fromPicker: true })}
          onSelect={(ex) => {
            addExerciseToRoutine(ex);
            setShowPicker(false);
          }}
        />
      )}

      <ExerciseDetailModal
        exercise={previewState?.exercise ?? null}
        history={history}
        unit={unit}
        onClose={() => setPreviewState(null)}
        actionLabel={previewState?.fromPicker ? 'Añadir a la rutina' : undefined}
        onAction={
          previewState?.fromPicker
            ? (ex) => {
                addExerciseToRoutine(ex);
                setPreviewState(null);
                setShowPicker(false);
              }
            : undefined
        }
      />
    </div>
  );
};
