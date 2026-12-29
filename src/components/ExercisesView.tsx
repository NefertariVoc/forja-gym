import React, { useMemo, useState } from 'react';
import { ImagePlus, Plus, Search, Trash2, X } from 'lucide-react';
import type { CatalogExercise, CustomExercise } from '../types/workout';
import { EQUIPMENT_OPTIONS, MUSCLE_GROUPS } from '../utils/constants';
import { createId } from '../utils/metrics';
import { getBestExerciseImageSource } from '../utils/catalog';
import { ExerciseImage } from './ExerciseImage';

interface ExercisesViewProps {
  catalog: CatalogExercise[];
  onOpenDetail: (ex: CatalogExercise) => void;
  onCreateCustom: (custom: CustomExercise) => void;
  onDeleteCustom: (id: string) => void;
}

export const ExercisesView: React.FC<ExercisesViewProps> = ({
  catalog,
  onOpenDetail,
  onCreateCustom,
  onDeleteCustom,
}) => {
  const [query, setQuery] = useState('');
  const [muscle, setMuscle] = useState('Todos');
  const [equipment, setEquipment] = useState('Todos');
  const [onlyCustom, setOnlyCustom] = useState(false);
  const [showCreator, setShowCreator] = useState(false);

  // Creator form state
  const [nameEs, setNameEs] = useState('');
  const [primaryMuscle, setPrimaryMuscle] = useState('Pecho');
  const [eq, setEq] = useState('Mancuernas');
  const [notes, setNotes] = useState('');
  const [images, setImages] = useState<string[]>([]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return catalog
      .filter((ex) => {
        if (onlyCustom && !ex.isCustom) return false;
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
      .slice(0, 120);
  }, [catalog, query, muscle, equipment, onlyCustom]);

  const handleImagePick = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (!files) return;
    Array.from(files)
      .slice(0, 2)
      .forEach((file) => {
        const reader = new FileReader();
        reader.onload = () => {
          if (typeof reader.result === 'string') {
            setImages((prev) => [...prev, reader.result as string].slice(0, 2));
          }
        };
        reader.readAsDataURL(file);
      });
  };

  const handleSaveCustom = () => {
    if (!nameEs.trim()) return;
    onCreateCustom({
      id: createId('custom'),
      nameEs: nameEs.trim(),
      primaryMuscles: [primaryMuscle],
      secondaryMuscles: [],
      equipment: eq,
      category: 'Fuerza',
      notes: notes.trim(),
      imageDataUrls: images,
      createdAt: Date.now(),
    });
    setNameEs('');
    setNotes('');
    setImages([]);
    setShowCreator(false);
  };

  return (
    <div className="mx-auto max-w-lg px-4 pt-4 pb-28 space-y-4 safe-top">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-[#F3F4F6]">Ejercicios</h1>
          <p className="text-xs text-[#9CA3AF]">
            {catalog.length} ejercicios offline (ES/EN)
          </p>
        </div>
        <button
          type="button"
          onClick={() => setShowCreator(true)}
          className="flex min-h-[40px] items-center gap-1.5 rounded-xl bg-[#F5A623] px-3.5 text-xs font-bold text-[#0B0C0F] active:scale-95"
        >
          <Plus className="h-4 w-4 stroke-[2.5]" /> Crear
        </button>
      </div>

      {/* Search + filters */}
      <div className="space-y-2.5">
        <div className="relative">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#6B7280]" />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Buscar ejercicio (ej. Banca, Squat, Polea)..."
            className="min-h-[46px] w-full rounded-2xl border border-[#272B36] bg-[#13151A] pl-10 pr-3 text-base text-[#F3F4F6] placeholder-[#6B7280] focus:border-[#F5A623] focus:outline-none"
          />
        </div>

        <div className="flex gap-1.5 overflow-x-auto no-scrollbar">
          <button
            type="button"
            onClick={() => setOnlyCustom((v) => !v)}
            className={`shrink-0 rounded-lg border px-2.5 py-1.5 text-xs font-semibold ${
              onlyCustom
                ? 'border-[#22C55E] bg-[#22C55E]/15 text-[#22C55E]'
                : 'border-[#272B36] bg-[#13151A] text-[#9CA3AF]'
            }`}
          >
            Mis creados
          </button>
          {['Todos', ...MUSCLE_GROUPS].map((m) => (
            <button
              key={m}
              type="button"
              onClick={() => setMuscle(m)}
              className={`shrink-0 rounded-lg border px-2.5 py-1.5 text-xs font-medium ${
                muscle === m
                  ? 'border-[#F5A623] bg-[#F5A623]/20 text-[#F5A623]'
                  : 'border-[#272B36] bg-[#13151A] text-[#9CA3AF]'
              }`}
            >
              {m}
            </button>
          ))}
        </div>

        <div className="flex gap-1.5 overflow-x-auto no-scrollbar">
          {['Todos', ...EQUIPMENT_OPTIONS].map((item) => (
            <button
              key={item}
              type="button"
              onClick={() => setEquipment(item)}
              className={`shrink-0 rounded-lg border px-2.5 py-1 text-[11px] font-medium ${
                equipment === item
                  ? 'border-[#38BDF8] bg-[#38BDF8]/15 text-[#38BDF8]'
                  : 'border-[#272B36] bg-[#0B0C0F] text-[#9CA3AF]'
              }`}
            >
              {item}
            </button>
          ))}
        </div>
      </div>

      {/* Results list */}
      <div className="space-y-2">
        {filtered.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-[#272B36] bg-[#13151A] p-8 text-center text-sm text-[#6B7280]">
            No se encontraron ejercicios con ese filtro.
          </div>
        ) : (
          filtered.map((ex) => {
            const thumbSrc = getBestExerciseImageSource(ex);
            return (
              <div
                key={ex.id}
                className="flex items-center gap-3 rounded-2xl border border-[#272B36] bg-[#13151A] p-2.5"
              >
                <button
                  type="button"
                  onClick={() => onOpenDetail(ex)}
                  className="flex flex-1 min-w-0 items-center gap-3 text-left"
                >
                  <div className="h-14 w-14 shrink-0 overflow-hidden rounded-xl border border-[#272B36] bg-[#0B0C0F]">
                    <ExerciseImage
                      imageSource={thumbSrc}
                      alt={ex.nameEs}
                      className="h-full w-full object-cover"
                    />
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-1.5">
                      <p className="truncate text-sm font-bold text-[#F3F4F6]">
                        {ex.nameEs}
                      </p>
                      {ex.isCustom && (
                        <span className="shrink-0 rounded bg-[#22C55E]/15 px-1.5 py-0.5 text-[9px] font-bold text-[#22C55E]">
                          TUYO
                        </span>
                      )}
                    </div>
                    <p className="mt-0.5 truncate text-xs text-[#9CA3AF]">
                      {ex.primaryMuscles.join(', ')} · {ex.equipment}
                    </p>
                  </div>
                </button>
                {ex.isCustom && (
                  <button
                    type="button"
                    onClick={() => {
                      if (window.confirm(`¿Borrar "${ex.nameEs}"?`)) {
                        onDeleteCustom(ex.id);
                      }
                    }}
                    className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl text-[#EF4444]/80 active:bg-[#EF4444]/10"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                )}
              </div>
            );
          })
        )}
      </div>

      {/* Custom Exercise Creator Modal */}
      {showCreator && (
        <div
          className="fixed inset-0 z-50 flex items-end justify-center bg-black/80 backdrop-blur-sm sm:items-center sm:p-4"
          onClick={() => setShowCreator(false)}
        >
          <div
            className="w-full max-w-md rounded-t-3xl border border-[#272B36] bg-[#13151A] p-5 space-y-4 safe-bottom sm:rounded-3xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between">
              <h2 className="text-lg font-bold text-[#F3F4F6]">Crear ejercicio propio</h2>
              <button
                type="button"
                onClick={() => setShowCreator(false)}
                className="flex h-9 w-9 items-center justify-center rounded-xl border border-[#272B36] bg-[#1B1E26] text-[#D1D5DB]"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div>
              <label className="mb-1 block text-xs font-semibold text-[#9CA3AF]">Nombre</label>
              <input
                type="text"
                value={nameEs}
                onChange={(e) => setNameEs(e.target.value)}
                placeholder="Ej. Remo Hammer Unilateral"
                className="min-h-[44px] w-full rounded-xl border border-[#272B36] bg-[#0B0C0F] px-3 text-base text-[#F3F4F6] placeholder-[#4B5563] focus:border-[#F5A623] focus:outline-none"
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="mb-1 block text-xs font-semibold text-[#9CA3AF]">Músculo</label>
                <select
                  value={primaryMuscle}
                  onChange={(e) => setPrimaryMuscle(e.target.value)}
                  className="min-h-[44px] w-full rounded-xl border border-[#272B36] bg-[#0B0C0F] px-2.5 text-sm text-[#F3F4F6] focus:border-[#F5A623] focus:outline-none"
                >
                  {MUSCLE_GROUPS.map((m) => (
                    <option key={m} value={m}>
                      {m}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold text-[#9CA3AF]">Equipo</label>
                <select
                  value={eq}
                  onChange={(e) => setEq(e.target.value)}
                  className="min-h-[44px] w-full rounded-xl border border-[#272B36] bg-[#0B0C0F] px-2.5 text-sm text-[#F3F4F6] focus:border-[#F5A623] focus:outline-none"
                >
                  {EQUIPMENT_OPTIONS.map((item) => (
                    <option key={item} value={item}>
                      {item}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div>
              <label className="mb-1 block text-xs font-semibold text-[#9CA3AF]">
                Notas de técnica
              </label>
              <textarea
                rows={2}
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder="Ajuste de asiento, agarre, sensaciones..."
                className="w-full rounded-xl border border-[#272B36] bg-[#0B0C0F] px-3 py-2 text-sm text-[#F3F4F6] placeholder-[#4B5563] focus:border-[#F5A623] focus:outline-none"
              />
            </div>

            <div>
              <label className="flex min-h-[46px] cursor-pointer items-center justify-center gap-2 rounded-xl border border-dashed border-[#272B36] bg-[#0B0C0F] text-xs font-semibold text-[#F5A623]">
                <ImagePlus className="h-4 w-4" />
                Adjuntar hasta 2 fotos/GIF (offline)
                <input
                  type="file"
                  accept="image/*"
                  multiple
                  onChange={handleImagePick}
                  className="hidden"
                />
              </label>
              {images.length > 0 && (
                <div className="mt-2 flex gap-2">
                  {images.map((src, i) => (
                    <div key={i} className="relative h-16 w-16 overflow-hidden rounded-xl border border-[#272B36]">
                      <img src={src} alt="" className="h-full w-full object-cover" />
                      <button
                        type="button"
                        onClick={() => setImages((prev) => prev.filter((_, idx) => idx !== i))}
                        className="absolute right-0.5 top-0.5 rounded bg-black/70 p-0.5 text-white"
                      >
                        <X className="h-3 w-3" />
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>

            <button
              type="button"
              disabled={!nameEs.trim()}
              onClick={handleSaveCustom}
              className="min-h-[48px] w-full rounded-2xl bg-[#F5A623] text-sm font-bold text-[#0B0C0F] disabled:opacity-40"
            >
              Guardar ejercicio
            </button>
          </div>
        </div>
      )}
    </div>
  );
};
