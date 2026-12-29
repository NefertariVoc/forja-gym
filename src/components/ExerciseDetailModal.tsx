import React, { useEffect, useState } from 'react';
import { Columns2, ImageOff, Pause, Play, Trophy, X } from 'lucide-react';
import type { CatalogExercise, WorkoutSession } from '../types/workout';
import {
  formatNumber,
  formatRelativeDate,
  getExerciseProgressSeries,
  getHistoricalBestStats,
} from '../utils/metrics';
import { getExerciseImageSources } from '../utils/catalog';
import { ExerciseImage } from './ExerciseImage';

interface ExerciseDetailModalProps {
  exercise: CatalogExercise | null;
  history: WorkoutSession[];
  unit: 'kg' | 'lb';
  onClose: () => void;
  actionLabel?: string;
  onAction?: (exercise: CatalogExercise) => void;
}

export const ExerciseDetailModal: React.FC<ExerciseDetailModalProps> = ({
  exercise,
  history,
  unit,
  onClose,
  actionLabel,
  onAction,
}) => {
  const [playing, setPlaying] = useState(true);
  const [frameIdx, setFrameIdx] = useState(0);
  const [sideBySide, setSideBySide] = useState(false);
  const [showEnglish, setShowEnglish] = useState(false);

  const imageSources = exercise ? getExerciseImageSources(exercise) : [];

  useEffect(() => {
    setFrameIdx(imageSources.length > 1 ? 1 : 0);
    setPlaying(true);
    setSideBySide(false);
  }, [exercise?.id, imageSources.length]);

  useEffect(() => {
    if (!exercise || !playing || sideBySide || imageSources.length < 2) return;
    const id = window.setInterval(() => {
      setFrameIdx((prev) => (prev + 1) % imageSources.length);
    }, 900);
    return () => window.clearInterval(id);
  }, [exercise, playing, sideBySide, imageSources.length]);

  if (!exercise) return null;

  const best = getHistoricalBestStats(exercise.id, history);
  const series = getExerciseProgressSeries(exercise.id, history).slice(-5).reverse();
  const instructions =
    showEnglish && exercise.instructionsEn.length > 0
      ? exercise.instructionsEn
      : exercise.instructionsEs;

  return (
    <div
      className="fixed inset-0 z-[60] flex items-end justify-center bg-black/75 backdrop-blur-sm sm:items-center sm:p-4"
      onClick={(e) => {
        e.stopPropagation();
        onClose();
      }}
    >
      <div
        className="flex max-h-[92dvh] w-full max-w-lg flex-col overflow-hidden rounded-t-3xl border border-[#272B36] bg-[#13151A] sm:rounded-3xl"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-start justify-between gap-3 border-b border-[#272B36] px-5 py-4">
          <div className="min-w-0">
            <h2 className="text-lg font-bold leading-snug text-[#F3F4F6]">
              {exercise.nameEs}
            </h2>
            {exercise.nameEn && exercise.nameEn !== exercise.nameEs && (
              <p className="text-xs text-[#9CA3AF]">{exercise.nameEn}</p>
            )}
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Cerrar"
            className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-[#272B36] bg-[#1B1E26] text-[#D1D5DB] active:scale-95"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Scrollable body */}
        <div className="overflow-y-auto px-5 py-4 space-y-5 safe-bottom">
          {/* Media flipbook */}
          {imageSources.length > 0 ? (
            <div className="space-y-2.5">
              {sideBySide && imageSources.length >= 2 ? (
                <div className="grid grid-cols-2 gap-2">
                  {imageSources.slice(0, 2).map((src, idx) => (
                    <div
                      key={src}
                      className="relative aspect-[4/3] overflow-hidden rounded-2xl border border-[#272B36] bg-[#0B0C0F]"
                    >
                      <ExerciseImage
                        imageSource={src}
                        alt={`${exercise.nameEs} ${idx + 1}`}
                        className="h-full w-full object-contain"
                        largeFallback
                      />
                      <span className="absolute bottom-2 left-2 rounded-md bg-black/75 px-2 py-0.5 text-[10px] font-bold tracking-wide text-[#F5A623]">
                        {idx === 0 ? 'INICIO' : 'CONTRACCIÓN'}
                      </span>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="relative aspect-[16/11] w-full overflow-hidden rounded-2xl border border-[#272B36] bg-[#0B0C0F]">
                  <ExerciseImage
                    imageSource={imageSources[frameIdx] ?? null}
                    alt={`${exercise.nameEs} paso ${frameIdx + 1}`}
                    className="h-full w-full object-contain"
                    largeFallback
                  />
                  {imageSources.length >= 2 && (
                    <span className="absolute top-3 left-3 rounded-lg bg-black/80 px-2.5 py-1 text-[11px] font-bold tracking-wider text-[#F5A623] border border-[#F5A623]/30">
                      {frameIdx === 0 ? 'INICIO' : frameIdx === 1 ? 'CONTRACCIÓN' : `PASO ${frameIdx + 1}`}
                    </span>
                  )}
                </div>
              )}

              {imageSources.length >= 2 && (
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      setSideBySide(false);
                      setPlaying((p) => !p);
                    }}
                    className="flex min-h-[40px] flex-1 items-center justify-center gap-2 rounded-xl border border-[#272B36] bg-[#1B1E26] text-xs font-semibold text-[#F3F4F6]"
                  >
                    {playing && !sideBySide ? (
                      <>
                        <Pause className="h-4 w-4 text-[#F5A623]" />
                        Pausar flipbook
                      </>
                    ) : (
                      <>
                        <Play className="h-4 w-4 text-[#F5A623]" />
                        Animar técnica
                      </>
                    )}
                  </button>
                  <button
                    type="button"
                    onClick={() => setSideBySide((v) => !v)}
                    className={`flex min-h-[40px] items-center justify-center gap-1.5 rounded-xl border px-3 text-xs font-semibold ${
                      sideBySide
                        ? 'border-[#F5A623] bg-[#F5A623]/15 text-[#F5A623]'
                        : 'border-[#272B36] bg-[#1B1E26] text-[#D1D5DB]'
                    }`}
                  >
                    <Columns2 className="h-4 w-4" />
                    Lado a lado
                  </button>
                </div>
              )}
            </div>
          ) : (
            <div className="flex h-36 flex-col items-center justify-center rounded-2xl border border-dashed border-[#272B36] bg-[#0B0C0F] text-[#6B7280]">
              <ImageOff className="h-7 w-7 mb-1.5" />
              <span className="text-xs">Sin imagen adjunta</span>
            </div>
          )}

          {/* Taxonomy chips */}
          <div className="flex flex-wrap gap-1.5">
            {exercise.primaryMuscles.map((m) => (
              <span
                key={m}
                className="rounded-lg bg-[#F5A623]/15 px-2.5 py-1 text-xs font-semibold text-[#F5A623]"
              >
                {m}
              </span>
            ))}
            {exercise.secondaryMuscles.map((m) => (
              <span
                key={m}
                className="rounded-lg bg-[#1B1E26] px-2.5 py-1 text-xs text-[#9CA3AF] border border-[#272B36]"
              >
                {m}
              </span>
            ))}
            <span className="rounded-lg bg-[#38BDF8]/15 px-2.5 py-1 text-xs font-medium text-[#38BDF8]">
              {exercise.equipment}
            </span>
            {exercise.mechanic && (
              <span className="rounded-lg bg-[#1B1E26] px-2.5 py-1 text-xs text-[#D1D5DB] border border-[#272B36]">
                {exercise.mechanic}
              </span>
            )}
          </div>

          {/* PR summary */}
          {best.maxWeight > 0 && (
            <div className="grid grid-cols-3 gap-2">
              <div className="rounded-xl border border-[#272B36] bg-[#0B0C0F] p-3">
                <p className="text-[10px] uppercase tracking-wider text-[#9CA3AF] flex items-center gap-1">
                  <Trophy className="h-3 w-3 text-[#F5A623]" />
                  Máx peso
                </p>
                <p className="mt-1 font-mono text-base font-bold tabular-nums text-[#F3F4F6]">
                  {formatNumber(best.maxWeight)} {unit}
                </p>
              </div>
              <div className="rounded-xl border border-[#272B36] bg-[#0B0C0F] p-3">
                <p className="text-[10px] uppercase tracking-wider text-[#9CA3AF]">1RM Est.</p>
                <p className="mt-1 font-mono text-base font-bold tabular-nums text-[#22C55E]">
                  {formatNumber(best.max1RM)} {unit}
                </p>
              </div>
              <div className="rounded-xl border border-[#272B36] bg-[#0B0C0F] p-3">
                <p className="text-[10px] uppercase tracking-wider text-[#9CA3AF]">Mejor serie</p>
                <p className="mt-1 font-mono text-base font-bold tabular-nums text-[#38BDF8]">
                  {formatNumber(best.maxSetVolume)}
                </p>
              </div>
            </div>
          )}

          {/* Instructions */}
          <div>
            <div className="mb-2 flex items-center justify-between">
              <h3 className="text-sm font-bold text-[#F3F4F6]">Ejecución</h3>
              {exercise.instructionsEn.length > 0 && !exercise.curated && (
                <button
                  type="button"
                  onClick={() => setShowEnglish((v) => !v)}
                  className="text-xs font-medium text-[#F5A623]"
                >
                  {showEnglish ? 'Ver resumen ES' : 'Ver guía detallada (EN)'}
                </button>
              )}
            </div>
            <ol className="space-y-2 text-sm text-[#D1D5DB]">
              {instructions.map((step, i) => (
                <li key={i} className="flex gap-2.5 leading-relaxed">
                  <span className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-[#1B1E26] font-mono text-[11px] font-bold text-[#F5A623]">
                    {i + 1}
                  </span>
                  <span>{step}</span>
                </li>
              ))}
            </ol>
          </div>

          {/* Recent history */}
          {series.length > 0 && (
            <div>
              <h3 className="mb-2 text-sm font-bold text-[#F3F4F6]">Últimas sesiones</h3>
              <div className="space-y-2">
                {series.map((pt, i) => (
                  <div
                    key={i}
                    className="rounded-xl border border-[#272B36] bg-[#0B0C0F] px-3 py-2.5"
                  >
                    <div className="flex items-center justify-between text-xs mb-1.5">
                      <span className="font-semibold text-[#E5E7EB]">
                        {formatRelativeDate(pt.date)} · {pt.sessionName}
                      </span>
                      <span className="font-mono text-[#22C55E] tabular-nums">
                        {formatNumber(pt.totalVolume)} {unit} vol
                      </span>
                    </div>
                    <div className="flex flex-wrap gap-1.5">
                      {pt.sets.map((s, idx) => (
                        <span
                          key={idx}
                          className="rounded-md bg-[#1B1E26] px-2 py-0.5 font-mono text-[11px] tabular-nums text-[#D1D5DB]"
                        >
                          {s.weight ?? 0}×{s.reps ?? 0}
                          {s.rir !== null ? ` · RIR${s.rir}` : ''}
                        </span>
                      ))}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>

        {actionLabel && onAction && (
          <div className="border-t border-[#272B36] bg-[#13151A] p-4 safe-bottom">
            <button
              type="button"
              onClick={() => onAction(exercise)}
              className="min-h-[48px] w-full rounded-2xl bg-[#F5A623] text-sm font-bold text-[#0B0C0F] active:scale-[0.98]"
            >
              {actionLabel}
            </button>
          </div>
        )}
      </div>
    </div>
  );
};
