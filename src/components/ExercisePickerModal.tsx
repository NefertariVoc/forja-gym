import React, { useMemo, useState } from 'react';
import { Maximize2, Plus, Search, X } from 'lucide-react';
import type { CatalogExercise } from '../types/workout';
import { EQUIPMENT_OPTIONS, MUSCLE_GROUPS } from '../utils/constants';
import { getBestExerciseImageSource } from '../utils/catalog';
import { ExerciseImage } from './ExerciseImage';

interface ExercisePickerModalProps {
  catalog: CatalogExercise[];
  onSelect: (exercise: CatalogExercise) => void;
  onPreview?: (exercise: CatalogExercise) => void;
  onClose: () => void;
  title?: string;
}

export const ExercisePickerModal: React.FC<ExercisePickerModalProps> = ({
  catalog,
  onSelect,
  onPreview,
  onClose,
  title = 'Añadir ejercicio',
}) => {
  const [query, setQuery] = useState('');
  const [muscle, setMuscle] = useState<string>('Todos');
  const [equipment, setEquipment] = useState<string>('Todos');

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return catalog
      .filter((ex) => {
        if (muscle !== 'Todos' && !ex.primaryMuscles.includes(muscle)) return false;
        if (equipment !== 'Todos' && ex.equipment !== equipment) return false;
        if (!q) return true;
        return (
          ex.nameEs.toLowerCase().includes(q) ||
          ex.nameEn.toLowerCase().includes(q) ||
          ex.primaryMuscles.some((m) => m.toLowerCase().includes(q)) ||
          ex.equipment.toLowerCase().includes(q)
        );
      })
      .slice(0, 80);
  }, [catalog, query, muscle, equipment]);

  return (
    <div
      className="fixed inset-0 z-[55] flex items-end justify-center bg-black/80 backdrop-blur-sm sm:items-center sm:p-4"
      onClick={(e) => {
        e.stopPropagation();
        onClose();
      }}
    >
      <div
        className="flex h-[88dvh] w-full max-w-lg flex-col overflow-hidden rounded-t-3xl border border-[#272B36] bg-[#13151A] sm:rounded-3xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between border-b border-[#272B36] px-4 py-3.5">
          <h2 className="text-base font-bold text-[#F3F4F6]">{title}</h2>
          <button
            type="button"
            onClick={onClose}
            className="flex h-9 w-9 items-center justify-center rounded-xl border border-[#272B36] bg-[#1B1E26] text-[#D1D5DB]"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="space-y-2.5 border-b border-[#272B36] px-4 py-3">
          <div className="relative">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#6B7280]" />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Buscar en español o inglés..."
              className="min-h-[44px] w-full rounded-xl border border-[#272B36] bg-[#0B0C0F] pl-9 pr-3 text-base text-[#F3F4F6] placeholder-[#6B7280] focus:border-[#F5A623] focus:outline-none"
            />
          </div>

          <div className="flex gap-1.5 overflow-x-auto no-scrollbar pb-0.5">
            {['Todos', ...MUSCLE_GROUPS].map((m) => (
              <button
                key={m}
                type="button"
                onClick={() => setMuscle(m)}
                className={`shrink-0 rounded-lg border px-2.5 py-1.5 text-xs font-medium ${
                  muscle === m
                    ? 'border-[#F5A623] bg-[#F5A623]/20 text-[#F5A623]'
                    : 'border-[#272B36] bg-[#1B1E26] text-[#9CA3AF]'
                }`}
              >
                {m}
              </button>
            ))}
          </div>

          <div className="flex gap-1.5 overflow-x-auto no-scrollbar">
            {['Todos', ...EQUIPMENT_OPTIONS].map((eq) => (
              <button
                key={eq}
                type="button"
                onClick={() => setEquipment(eq)}
                className={`shrink-0 rounded-lg border px-2.5 py-1 text-[11px] font-medium ${
                  equipment === eq
                    ? 'border-[#38BDF8] bg-[#38BDF8]/15 text-[#38BDF8]'
                    : 'border-[#272B36] bg-[#0B0C0F] text-[#9CA3AF]'
                }`}
              >
                {eq}
              </button>
            ))}
          </div>
        </div>

        <div className="flex-1 overflow-y-auto divide-y divide-[#272B36]/60 px-2 py-1 safe-bottom">
          {filtered.length === 0 ? (
            <div className="py-12 text-center text-sm text-[#6B7280]">
              Sin resultados para "{query}".
            </div>
          ) : (
            filtered.map((ex) => {
              const thumbSrc = getBestExerciseImageSource(ex);
              return (
                <div
                  key={ex.id}
                  className="flex w-full items-center gap-3 rounded-xl px-2 py-2.5"
                >
                  {/* Clickable image box + info to preview before adding */}
                  <button
                    type="button"
                    onClick={() => (onPreview ? onPreview(ex) : onSelect(ex))}
                    aria-label={`Ver vista previa de ${ex.nameEs}`}
                    className="group flex min-w-0 flex-1 items-center gap-3 rounded-xl text-left active:bg-[#1B1E26]"
                  >
                    <div className="relative h-14 w-14 shrink-0 overflow-hidden rounded-xl border border-[#272B36] bg-[#0B0C0F]">
                      <ExerciseImage
                        imageSource={thumbSrc}
                        alt={ex.nameEs}
                        className="h-full w-full object-cover"
                      />
                      {onPreview && (
                        <span className="absolute bottom-1 right-1 flex h-5 w-5 items-center justify-center rounded-md bg-black/75 text-[#F5A623]">
                          <Maximize2 className="h-3 w-3" />
                        </span>
                      )}
                    </div>
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-sm font-semibold text-[#F3F4F6] group-active:text-[#F5A623]">
                        {ex.nameEs}
                      </p>
                      <p className="truncate text-xs text-[#9CA3AF]">
                        {ex.primaryMuscles.join(', ')} · {ex.equipment}
                      </p>
                      {onPreview && (
                        <p className="mt-0.5 text-[10px] font-medium text-[#F5A623]/90">
                          Toca para ver técnica
                        </p>
                      )}
                    </div>
                  </button>

                  {/* Explicit add button */}
                  <button
                    type="button"
                    onClick={() => onSelect(ex)}
                    aria-label={`Añadir ${ex.nameEs}`}
                    className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-[#F5A623]/30 bg-[#F5A623]/15 text-[#F5A623] active:scale-95"
                  >
                    <Plus className="h-5 w-5" />
                  </button>
                </div>
              );
            })
          )}
        </div>
      </div>
    </div>
  );
};
