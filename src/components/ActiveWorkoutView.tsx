import React, { useMemo, useState } from 'react';
import {
  ArrowDown,
  ArrowUp,
  Disc,
  Link2,
  MoreHorizontal,
  Play,
  Plus,
  Timer,
  Trash2,
  Trophy,
  Zap,
  Check,
} from 'lucide-react';
import type {
  AppSettings,
  CatalogExercise,
  SetType,
  WorkoutExercise,
  WorkoutSession,
  WorkoutSet,
} from '../types/workout';
import {
  calculateExerciseVolume,
  calculateSessionSummary,
  createId,
  detectExercisePRs,
  formatDuration,
  formatNumber,
  getLastExercisePerformance,
} from '../utils/metrics';
import {
  SET_TYPE_LIST,
  SET_TYPES,
  SUPERSET_COLORS,
  TEMPO_PRESETS,
} from '../utils/constants';
import { ExercisePickerModal } from './ExercisePickerModal';
import { PlateCalculatorModal } from './PlateCalculatorModal';

interface ActiveWorkoutViewProps {
  session: WorkoutSession;
  history: WorkoutSession[];
  catalog: CatalogExercise[];
  catalogMap: Map<string, CatalogExercise>;
  settings: AppSettings;
  elapsedSeconds: number;
  onUpdateSession: (next: WorkoutSession) => void;
  onCompleteSetFeedback: (exerciseName: string, restSeconds: number, isWarmup: boolean) => void;
  onOpenExerciseDetail: (ex: CatalogExercise) => void;
  onRequestFinish: () => void;
  onCancelWorkout: () => void;
  onStartManualRest: (seconds: number, exerciseName: string) => void;
}

export const ActiveWorkoutView: React.FC<ActiveWorkoutViewProps> = ({
  session,
  history,
  catalog,
  catalogMap,
  settings,
  elapsedSeconds,
  onUpdateSession,
  onCompleteSetFeedback,
  onOpenExerciseDetail,
  onRequestFinish,
  onCancelWorkout,
  onStartManualRest,
}) => {
  const [showPicker, setShowPicker] = useState(false);
  const [expandedTray, setExpandedTray] = useState<string | null>(null); // setId
  const [openTypeMenu, setOpenTypeMenu] = useState<string | null>(null); // setId
  const [openExMenu, setOpenExMenu] = useState<string | null>(null); // workoutExercise.id
  const [focusedField, setFocusedField] = useState<{
    exId: string;
    setId: string;
    field: 'weight' | 'reps';
  } | null>(null);
  const [plateCalcTarget, setPlateCalcTarget] = useState<{
    weight: number;
    exId?: string;
    setId?: string;
  } | null>(null);

  const summary = useMemo(() => calculateSessionSummary(session), [session]);

  const supersetColorMap = useMemo(() => {
    const map = new Map<string, string>();
    let idx = 0;
    for (const ex of session.exercises) {
      if (ex.supersetGroupId && !map.has(ex.supersetGroupId)) {
        map.set(ex.supersetGroupId, SUPERSET_COLORS[idx % SUPERSET_COLORS.length]);
        idx += 1;
      }
    }
    return map;
  }, [session.exercises]);

  const mutateExercise = (
    exId: string,
    fn: (ex: WorkoutExercise) => WorkoutExercise
  ) => {
    const nextExercises = session.exercises.map((ex) => {
      if (ex.id !== exId) return ex;
      const updated = fn(ex);
      return {
        ...updated,
        sets: detectExercisePRs(updated.exerciseId, updated.sets, history),
      };
    });
    onUpdateSession({ ...session, exercises: nextExercises });
  };

  const mutateSet = (
    exId: string,
    setId: string,
    fn: (st: WorkoutSet) => WorkoutSet
  ) => {
    mutateExercise(exId, (ex) => ({
      ...ex,
      sets: ex.sets.map((st) => (st.id === setId ? fn(st) : st)),
    }));
  };

  const handleToggleComplete = (ex: WorkoutExercise, st: WorkoutSet) => {
    const willComplete = !st.completed;
    mutateSet(ex.id, st.id, (cur) => ({
      ...cur,
      completed: willComplete,
      completedAt: willComplete ? Date.now() : null,
    }));

    if (willComplete) {
      const cat = catalogMap.get(ex.exerciseId);
      onCompleteSetFeedback(cat?.nameEs ?? 'Ejercicio', ex.restSeconds, st.type === 'warmup');
    }
  };

  const handleCopyLastSession = (ex: WorkoutExercise) => {
    const last = getLastExercisePerformance(ex.exerciseId, history);
    if (!last || last.sets.length === 0) return;

    mutateExercise(ex.id, (cur) => {
      const updatedSets = cur.sets.map((st, idx) => {
        if (st.completed) return st;
        const src = last.sets[idx] ?? last.sets[last.sets.length - 1];
        if (!src) return st;
        return {
          ...st,
          weight: src.weight,
          reps: src.reps,
          type: src.type === 'warmup' ? 'warmup' : st.type,
        };
      });
      return { ...cur, sets: updatedSets };
    });
  };

  const handleAddSet = (ex: WorkoutExercise) => {
    const prev = ex.sets[ex.sets.length - 1];
    const newSet: WorkoutSet = {
      id: createId('set'),
      type: 'normal',
      weight: prev?.weight ?? null,
      reps: prev?.reps ?? null,
      completed: false,
      completedAt: null,
      rir: null,
      rpe: null,
      tempo: prev?.tempo ?? '',
      note: '',
    };
    mutateExercise(ex.id, (cur) => ({ ...cur, sets: [...cur.sets, newSet] }));
  };

  const handleDeleteSet = (ex: WorkoutExercise, setId: string) => {
    if (ex.sets.length <= 1) return;
    mutateExercise(ex.id, (cur) => ({
      ...cur,
      sets: cur.sets.filter((s) => s.id !== setId),
    }));
    if (expandedTray === setId) setExpandedTray(null);
    if (openTypeMenu === setId) setOpenTypeMenu(null);
  };

  const handleAddExercise = (cat: CatalogExercise) => {
    const last = getLastExercisePerformance(cat.id, history);
    const defaultCount = last && last.sets.length > 0 ? Math.min(Math.max(last.sets.length, 3), 6) : 3;
    const sets: WorkoutSet[] = Array.from({ length: defaultCount }, (_, idx) => ({
      id: createId('set'),
      type: last?.sets[idx]?.type === 'warmup' ? 'warmup' : 'normal',
      weight: last?.sets[idx]?.weight ?? null,
      reps: last?.sets[idx]?.reps ?? null,
      completed: false,
      completedAt: null,
      rir: null,
      rpe: null,
      tempo: '',
      note: '',
    }));

    const newEx: WorkoutExercise = {
      id: createId('wex'),
      exerciseId: cat.id,
      supersetGroupId: null,
      restSeconds: settings.defaultRestSeconds,
      notes: '',
      sets,
    };

    onUpdateSession({ ...session, exercises: [...session.exercises, newEx] });
    setShowPicker(false);
  };

  const handleMoveExercise = (idx: number, dir: -1 | 1) => {
    const nextIdx = idx + dir;
    if (nextIdx < 0 || nextIdx >= session.exercises.length) return;
    const arr = [...session.exercises];
    const [item] = arr.splice(idx, 1);
    arr.splice(nextIdx, 0, item);
    onUpdateSession({ ...session, exercises: arr });
    setOpenExMenu(null);
  };

  const handleToggleSuperset = (idx: number) => {
    const cur = session.exercises[idx];
    const prev = idx > 0 ? session.exercises[idx - 1] : null;
    if (!cur) return;

    if (cur.supersetGroupId) {
      mutateExercise(cur.id, (e) => ({ ...e, supersetGroupId: null }));
    } else if (prev) {
      const groupId = prev.supersetGroupId ?? createId('ss');
      const next = session.exercises.map((ex, i) => {
        if (i === idx - 1 || i === idx) {
          return { ...ex, supersetGroupId: groupId };
        }
        return ex;
      });
      onUpdateSession({ ...session, exercises: next });
    }
    setOpenExMenu(null);
  };

  const applyQuickDelta = (delta: number) => {
    if (!focusedField) return;
    mutateSet(focusedField.exId, focusedField.setId, (cur) => {
      if (focusedField.field === 'weight') {
        const next = Math.max(0, Number(((cur.weight ?? 0) + delta).toFixed(2)));
        return { ...cur, weight: next };
      }
      const next = Math.max(0, Math.round((cur.reps ?? 0) + delta));
      return { ...cur, reps: next };
    });
  };

  const weightDeltas = [-5, -settings.weightStep, settings.weightStep, 5];
  const repDeltas = [-2, -1, 1, 2];

  return (
    <div className="pb-44">
      {/* Sticky session telemetry bar */}
      <div className="sticky top-0 z-30 border-b border-[#272B36] bg-[#0B0C0F]/95 backdrop-blur-xl safe-top">
        <div className="mx-auto flex max-w-lg items-center justify-between gap-2 px-3 py-2.5">
          <div className="min-w-0 flex-1">
            <input
              type="text"
              value={session.name}
              onChange={(e) => onUpdateSession({ ...session, name: e.target.value })}
              className="w-full truncate bg-transparent text-sm font-bold text-[#F3F4F6] focus:outline-none"
            />
            <div className="mt-0.5 flex items-center gap-3 font-mono text-[11px] tabular-nums text-[#9CA3AF]">
              <span className="text-[#F5A623]">{formatDuration(elapsedSeconds)}</span>
              <span>
                {summary.completedWorkingSets}{' '}
                {summary.completedWorkingSets === 1 ? 'serie' : 'series'}
              </span>
              <span>{formatNumber(summary.totalVolume)} {settings.unit}</span>
              {summary.prCount > 0 && (
                <span className="flex items-center gap-0.5 text-[#22C55E]">
                  <Trophy className="h-3 w-3" />
                  {summary.prCount}
                </span>
              )}
            </div>
          </div>
          <button
            type="button"
            onClick={onRequestFinish}
            className="min-h-[40px] shrink-0 rounded-xl bg-[#22C55E] px-4 text-xs font-bold text-[#0B0C0F] active:scale-95"
          >
            Terminar
          </button>
        </div>

        {/* Active numeric stepper strip */}
        {focusedField && (
          <div className="border-t border-[#272B36] bg-[#13151A] px-3 py-2">
            <div className="mx-auto flex max-w-lg items-center justify-between gap-1.5">
              <span className="text-[10px] font-bold uppercase tracking-wider text-[#F5A623] shrink-0">
                {focusedField.field === 'weight' ? settings.unit : 'REPS'}
              </span>
              <div className="flex flex-1 items-center justify-center gap-1.5">
                {(focusedField.field === 'weight' ? weightDeltas : repDeltas).map((d) => (
                  <button
                    key={d}
                    type="button"
                    onMouseDown={(e) => e.preventDefault()}
                    onClick={() => applyQuickDelta(d)}
                    className="min-h-[34px] flex-1 rounded-lg border border-[#272B36] bg-[#1B1E26] font-mono text-xs font-bold text-[#F3F4F6] active:scale-95"
                  >
                    {d > 0 ? `+${formatNumber(d)}` : formatNumber(d)}
                  </button>
                ))}
              </div>
              <button
                type="button"
                onClick={() => setFocusedField(null)}
                className="min-h-[34px] rounded-lg px-2 text-xs font-semibold text-[#9CA3AF]"
              >
                OK
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Exercise list */}
      <div className="mx-auto max-w-lg space-y-3 px-3 pt-3">
        {session.exercises.length === 0 && (
          <div className="rounded-2xl border border-dashed border-[#272B36] bg-[#13151A] px-5 py-10 text-center">
            <p className="text-sm font-semibold text-[#E5E7EB]">
              Sesión libre lista para empezar
            </p>
            <p className="mt-1 text-xs text-[#9CA3AF]">
              Añade tu primer ejercicio para registrar peso, reps, RIR, tempo y descansos.
            </p>
          </div>
        )}

        {session.exercises.map((ex, exIdx) => {
          const cat = catalogMap.get(ex.exerciseId);
          const last = getLastExercisePerformance(ex.exerciseId, history);
          const curVol = calculateExerciseVolume(ex);
          const volDelta = last ? Number((curVol - last.totalVolume).toFixed(0)) : null;
          const hasAnyPr = ex.sets.some(
            (s) => s.completed && (s.isPrWeight || s.isPr1RM || s.isPrVolume)
          );
          const ssColor = ex.supersetGroupId ? supersetColorMap.get(ex.supersetGroupId) : null;

          // Compute displayed normal set numbers
          let normalCounter = 0;

          return (
            <div
              key={ex.id}
              className="relative overflow-hidden rounded-2xl border border-[#272B36] bg-[#13151A]"
            >
              {ssColor && (
                <div
                  className="absolute bottom-0 left-0 top-0 w-1"
                  style={{ backgroundColor: ssColor }}
                />
              )}

              {/* Card header */}
              <div className="flex items-start justify-between gap-2 px-3.5 pt-3 pb-2">
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-1.5">
                    {ssColor && (
                      <span
                        className="rounded px-1.5 py-0.5 text-[9px] font-bold uppercase text-[#0B0C0F]"
                        style={{ backgroundColor: ssColor }}
                      >
                        SS
                      </span>
                    )}
                    <button
                      type="button"
                      onClick={() => cat && onOpenExerciseDetail(cat)}
                      className="truncate text-left text-[15px] font-bold text-[#F3F4F6] active:text-[#F5A623]"
                    >
                      {cat?.nameEs ?? ex.exerciseId}
                    </button>
                  </div>
                  <div className="mt-1 flex flex-wrap items-center gap-1.5">
                    {cat?.primaryMuscles[0] && (
                      <span className="rounded bg-[#1B1E26] px-1.5 py-0.5 text-[10px] font-medium text-[#9CA3AF]">
                        {cat.primaryMuscles[0]}
                      </span>
                    )}
                    {hasAnyPr && (
                      <span className="flex items-center gap-0.5 rounded bg-[#22C55E]/15 px-1.5 py-0.5 text-[10px] font-bold text-[#22C55E]">
                        <Trophy className="h-2.5 w-2.5" /> PR
                      </span>
                    )}
                    {volDelta !== null && curVol > 0 && (
                      <span
                        className={`rounded px-1.5 py-0.5 font-mono text-[10px] font-bold tabular-nums ${
                          volDelta >= 0
                            ? 'bg-[#22C55E]/15 text-[#22C55E]'
                            : 'bg-[#F5A623]/15 text-[#F5A623]'
                        }`}
                      >
                        {volDelta >= 0 ? `+${volDelta}` : volDelta} {settings.unit}
                      </span>
                    )}
                  </div>
                </div>

                {/* Quick actions */}
                <div className="flex items-center gap-1 shrink-0">
                  {cat && (
                    <button
                      type="button"
                      onClick={() => onOpenExerciseDetail(cat)}
                      title="Ver técnica"
                      className="flex h-8 w-8 items-center justify-center rounded-lg border border-[#272B36] bg-[#1B1E26] text-[#F5A623] active:scale-95"
                    >
                      <Play className="h-3.5 w-3.5" />
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => {
                      const sample =
                        ex.sets.find((s) => !s.completed && s.weight)?.weight ??
                        ex.sets[0]?.weight ??
                        60;
                      setPlateCalcTarget({ weight: sample });
                    }}
                    title="Calculadora de discos"
                    className="flex h-8 w-8 items-center justify-center rounded-lg border border-[#272B36] bg-[#1B1E26] text-[#D1D5DB] active:scale-95"
                  >
                    <Disc className="h-3.5 w-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      setOpenExMenu((cur) => (cur === ex.id ? null : ex.id))
                    }
                    className="flex h-8 w-8 items-center justify-center rounded-lg border border-[#272B36] bg-[#1B1E26] text-[#9CA3AF] active:scale-95"
                  >
                    <MoreHorizontal className="h-4 w-4" />
                  </button>
                </div>
              </div>

              {/* Exercise action bar (Copy last + rest timer selector) */}
              <div className="flex items-center justify-between gap-2 px-3.5 pb-2.5">
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => onStartManualRest(ex.restSeconds, cat?.nameEs ?? 'Ejercicio')}
                    className="flex items-center gap-1 rounded-lg border border-[#272B36] bg-[#0B0C0F] px-2 py-1 font-mono text-[11px] font-semibold text-[#F5A623] active:scale-95"
                  >
                    <Timer className="h-3 w-3" />
                    {formatDuration(ex.restSeconds)}
                  </button>
                  {last && (
                    <button
                      type="button"
                      onClick={() => handleCopyLastSession(ex)}
                      className="flex items-center gap-1 rounded-lg border border-[#22C55E]/30 bg-[#22C55E]/10 px-2 py-1 text-[11px] font-semibold text-[#22C55E] active:scale-95"
                    >
                      <Zap className="h-3 w-3" />
                      Copiar última
                    </button>
                  )}
                </div>
                {openExMenu === ex.id && (
                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      onClick={() =>
                        mutateExercise(ex.id, (e) => ({
                          ...e,
                          restSeconds: Math.max(30, e.restSeconds - 15),
                        }))
                      }
                      className="rounded bg-[#1B1E26] px-1.5 py-0.5 font-mono text-[10px] text-[#D1D5DB]"
                    >
                      -15s
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        mutateExercise(ex.id, (e) => ({
                          ...e,
                          restSeconds: Math.min(360, e.restSeconds + 15),
                        }))
                      }
                      className="rounded bg-[#1B1E26] px-1.5 py-0.5 font-mono text-[10px] text-[#D1D5DB]"
                    >
                      +15s
                    </button>
                  </div>
                )}
              </div>

              {/* Exercise options drawer */}
              {openExMenu === ex.id && (
                <div className="mx-3.5 mb-2.5 flex flex-wrap gap-1.5 rounded-xl border border-[#272B36] bg-[#0B0C0F] p-2">
                  <button
                    type="button"
                    disabled={exIdx === 0}
                    onClick={() => handleMoveExercise(exIdx, -1)}
                    className="flex items-center gap-1 rounded-lg bg-[#1B1E26] px-2.5 py-1.5 text-xs text-[#D1D5DB] disabled:opacity-40"
                  >
                    <ArrowUp className="h-3.5 w-3.5" /> Subir
                  </button>
                  <button
                    type="button"
                    disabled={exIdx === session.exercises.length - 1}
                    onClick={() => handleMoveExercise(exIdx, 1)}
                    className="flex items-center gap-1 rounded-lg bg-[#1B1E26] px-2.5 py-1.5 text-xs text-[#D1D5DB] disabled:opacity-40"
                  >
                    <ArrowDown className="h-3.5 w-3.5" /> Bajar
                  </button>
                  {(exIdx > 0 || ex.supersetGroupId) && (
                    <button
                      type="button"
                      onClick={() => handleToggleSuperset(exIdx)}
                      className="flex items-center gap-1 rounded-lg bg-[#1B1E26] px-2.5 py-1.5 text-xs text-[#38BDF8]"
                    >
                      <Link2 className="h-3.5 w-3.5" />
                      {ex.supersetGroupId ? 'Quitar SS' : 'Unir superserie'}
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => {
                      onUpdateSession({
                        ...session,
                        exercises: session.exercises.filter((x) => x.id !== ex.id),
                      });
                      setOpenExMenu(null);
                    }}
                    className="flex items-center gap-1 rounded-lg bg-[#EF4444]/15 px-2.5 py-1.5 text-xs text-[#EF4444] ml-auto"
                  >
                    <Trash2 className="h-3.5 w-3.5" /> Quitar
                  </button>
                </div>
              )}

              {/* Column headers */}
              <div className="grid grid-cols-[36px_1fr_68px_56px_32px_40px] items-center gap-1.5 border-y border-[#272B36]/60 bg-[#0B0C0F]/50 px-3 py-1.5 text-[10px] font-bold uppercase tracking-wider text-[#6B7280]">
                <span className="text-center">#</span>
                <span>Anterior</span>
                <span className="text-center">{settings.unit}</span>
                <span className="text-center">Reps</span>
                <span className="text-center">+</span>
                <span className="text-center">OK</span>
              </div>

              {/* Set rows */}
              <div className="divide-y divide-[#272B36]/40">
                {ex.sets.map((st, sIdx) => {
                  const meta = SET_TYPES[st.type];
                  if (st.type !== 'warmup') normalCounter += 1;
                  const displayBadge = meta.code || String(normalCounter);
                  const prevSet = last?.sets[sIdx] ?? null;
                  const isTrayOpen = expandedTray === st.id;
                  const isTypeOpen = openTypeMenu === st.id;
                  const hasMicroData =
                    st.rir !== null || st.rpe !== null || Boolean(st.tempo) || Boolean(st.note);

                  return (
                    <div
                      key={st.id}
                      className={`transition-colors ${
                        st.completed ? 'bg-[#22C55E]/[0.07]' : ''
                      }`}
                    >
                      <div className="grid grid-cols-[36px_1fr_68px_56px_32px_40px] items-center gap-1.5 px-3 py-2">
                        {/* Set type badge */}
                        <button
                          type="button"
                          onClick={() =>
                            setOpenTypeMenu((cur) => (cur === st.id ? null : st.id))
                          }
                          className={`flex h-9 w-9 items-center justify-center rounded-xl border font-mono text-xs font-bold active:scale-95 ${meta.bgClass} ${meta.borderClass} ${meta.textClass}`}
                        >
                          {displayBadge}
                        </button>

                        {/* Previous session chip (tap to copy row) */}
                        <button
                          type="button"
                          disabled={!prevSet}
                          onClick={() => {
                            if (!prevSet) return;
                            mutateSet(ex.id, st.id, (cur) => ({
                              ...cur,
                              weight: prevSet.weight,
                              reps: prevSet.reps,
                            }));
                          }}
                          className="flex min-w-0 flex-col items-start rounded-lg px-1 py-0.5 text-left active:bg-[#1B1E26] disabled:opacity-50"
                        >
                          <span className="truncate font-mono text-xs tabular-nums text-[#9CA3AF]">
                            {prevSet
                              ? `${formatNumber(prevSet.weight ?? 0)}×${prevSet.reps ?? 0}`
                              : '—'}
                          </span>
                          {(hasMicroData || st.isPrWeight || st.isPr1RM || st.isPrVolume) && (
                            <div className="mt-0.5 flex flex-wrap gap-1">
                              {(st.isPrWeight || st.isPr1RM || st.isPrVolume) && st.completed && (
                                <span className="text-[9px] font-bold text-[#F5A623]">PR</span>
                              )}
                              {st.rir !== null && (
                                <span className="font-mono text-[9px] text-[#38BDF8]">
                                  RIR{st.rir}
                                </span>
                              )}
                              {st.rpe !== null && (
                                <span className="font-mono text-[9px] text-[#A78BFA]">
                                  RPE{st.rpe}
                                </span>
                              )}
                              {st.tempo && (
                                <span className="font-mono text-[9px] text-[#9CA3AF]">
                                  {st.tempo}
                                </span>
                              )}
                            </div>
                          )}
                        </button>

                        {/* Weight input */}
                        <input
                          type="number"
                          inputMode="decimal"
                          placeholder={prevSet?.weight !== null && prevSet?.weight !== undefined ? String(prevSet.weight) : '0'}
                          value={st.weight ?? ''}
                          onFocus={() =>
                            setFocusedField({ exId: ex.id, setId: st.id, field: 'weight' })
                          }
                          onChange={(e) => {
                            const raw = e.target.value;
                            mutateSet(ex.id, st.id, (cur) => ({
                              ...cur,
                              weight: raw === '' ? null : Number(raw),
                            }));
                          }}
                          className={`h-10 w-full rounded-xl border text-center font-mono text-base font-bold tabular-nums focus:border-[#F5A623] focus:outline-none ${
                            st.completed
                              ? 'border-[#22C55E]/40 bg-[#0B0C0F] text-[#22C55E]'
                              : 'border-[#272B36] bg-[#1B1E26] text-[#F3F4F6] placeholder-[#4B5563]'
                          }`}
                        />

                        {/* Reps input */}
                        <input
                          type="number"
                          inputMode="numeric"
                          placeholder={prevSet?.reps !== null && prevSet?.reps !== undefined ? String(prevSet.reps) : '0'}
                          value={st.reps ?? ''}
                          onFocus={() =>
                            setFocusedField({ exId: ex.id, setId: st.id, field: 'reps' })
                          }
                          onChange={(e) => {
                            const raw = e.target.value;
                            mutateSet(ex.id, st.id, (cur) => ({
                              ...cur,
                              reps: raw === '' ? null : Number(raw),
                            }));
                          }}
                          className={`h-10 w-full rounded-xl border text-center font-mono text-base font-bold tabular-nums focus:border-[#F5A623] focus:outline-none ${
                            st.completed
                              ? 'border-[#22C55E]/40 bg-[#0B0C0F] text-[#22C55E]'
                              : 'border-[#272B36] bg-[#1B1E26] text-[#F3F4F6] placeholder-[#4B5563]'
                          }`}
                        />

                        {/* Micro-tray toggle */}
                        <button
                          type="button"
                          onClick={() =>
                            setExpandedTray((cur) => (cur === st.id ? null : st.id))
                          }
                          aria-label="Detalles de serie"
                          className={`flex h-9 w-8 items-center justify-center rounded-xl border transition-colors ${
                            isTrayOpen || hasMicroData
                              ? 'border-[#F5A623]/50 bg-[#F5A623]/15 text-[#F5A623]'
                              : 'border-[#272B36] bg-[#1B1E26] text-[#6B7280]'
                          }`}
                        >
                          <MoreHorizontal className="h-4 w-4" />
                        </button>

                        {/* Complete check */}
                        <button
                          type="button"
                          onClick={() => handleToggleComplete(ex, st)}
                          aria-label="Completar serie"
                          className={`flex h-10 w-10 items-center justify-center rounded-xl border font-bold transition-all active:scale-90 ${
                            st.completed
                              ? 'border-[#22C55E] bg-[#22C55E] text-[#0B0C0F]'
                              : 'border-[#272B36] bg-[#1B1E26] text-[#6B7280]'
                          }`}
                        >
                          <Check className="h-5 w-5 stroke-[2.8]" />
                        </button>
                      </div>

                      {/* Set type selector bar */}
                      {isTypeOpen && (
                        <div className="mx-3 mb-2 flex flex-wrap items-center gap-1.5 rounded-xl border border-[#272B36] bg-[#0B0C0F] p-2">
                          {SET_TYPE_LIST.map((t: SetType) => {
                            const tm = SET_TYPES[t];
                            return (
                              <button
                                key={t}
                                type="button"
                                onClick={() => {
                                  mutateSet(ex.id, st.id, (cur) => ({ ...cur, type: t }));
                                  setOpenTypeMenu(null);
                                }}
                                className={`rounded-lg border px-2 py-1 text-[11px] font-semibold ${
                                  st.type === t
                                    ? `${tm.bgClass} ${tm.borderClass} ${tm.textClass}`
                                    : 'border-[#272B36] bg-[#1B1E26] text-[#9CA3AF]'
                                }`}
                              >
                                {tm.code ? `${tm.code} · ` : ''}
                                {tm.shortLabel}
                              </button>
                            );
                          })}
                          {ex.sets.length > 1 && (
                            <button
                              type="button"
                              onClick={() => handleDeleteSet(ex, st.id)}
                              className="ml-auto flex items-center gap-1 rounded-lg bg-[#EF4444]/15 px-2 py-1 text-[11px] font-semibold text-[#EF4444]"
                            >
                              <Trash2 className="h-3 w-3" /> Borrar
                            </button>
                          )}
                        </div>
                      )}

                      {/* Micro-Tray: RIR, RPE, Tempo, Note */}
                      {isTrayOpen && (
                        <div className="mx-3 mb-2.5 space-y-2.5 rounded-xl border border-[#F5A623]/25 bg-[#0B0C0F] p-3">
                          <div className="flex items-center justify-between gap-2">
                            <span className="text-[11px] font-bold uppercase tracking-wider text-[#38BDF8] w-10">
                              RIR
                            </span>
                            <div className="flex flex-1 gap-1">
                              {[0, 1, 2, 3, 4].map((v) => (
                                <button
                                  key={v}
                                  type="button"
                                  onClick={() =>
                                    mutateSet(ex.id, st.id, (cur) => ({
                                      ...cur,
                                      rir: cur.rir === v ? null : v,
                                    }))
                                  }
                                  className={`min-h-[32px] flex-1 rounded-lg border font-mono text-xs font-bold ${
                                    st.rir === v
                                      ? 'border-[#38BDF8] bg-[#38BDF8]/20 text-[#38BDF8]'
                                      : 'border-[#272B36] bg-[#1B1E26] text-[#9CA3AF]'
                                  }`}
                                >
                                  {v === 4 ? '4+' : v}
                                </button>
                              ))}
                            </div>
                          </div>

                          <div className="flex items-center justify-between gap-2">
                            <span className="text-[11px] font-bold uppercase tracking-wider text-[#A78BFA] w-10">
                              RPE
                            </span>
                            <div className="flex flex-1 gap-1">
                              {[6, 7, 8, 9, 10].map((v) => (
                                <button
                                  key={v}
                                  type="button"
                                  onClick={() =>
                                    mutateSet(ex.id, st.id, (cur) => ({
                                      ...cur,
                                      rpe: cur.rpe === v ? null : v,
                                    }))
                                  }
                                  className={`min-h-[32px] flex-1 rounded-lg border font-mono text-xs font-bold ${
                                    st.rpe === v
                                      ? 'border-[#A78BFA] bg-[#A78BFA]/20 text-[#A78BFA]'
                                      : 'border-[#272B36] bg-[#1B1E26] text-[#9CA3AF]'
                                  }`}
                                >
                                  {v}
                                </button>
                              ))}
                            </div>
                          </div>

                          <div className="space-y-1.5">
                            <div className="flex items-center gap-2">
                              <span className="text-[11px] font-bold uppercase tracking-wider text-[#9CA3AF] w-10">
                                Tempo
                              </span>
                              <input
                                type="text"
                                placeholder="ej. 3-1-1-0"
                                value={st.tempo}
                                onChange={(e) =>
                                  mutateSet(ex.id, st.id, (cur) => ({
                                    ...cur,
                                    tempo: e.target.value,
                                  }))
                                }
                                className="min-h-[36px] flex-1 rounded-lg border border-[#272B36] bg-[#1B1E26] px-2.5 font-mono text-sm text-[#F3F4F6] placeholder-[#4B5563] focus:border-[#F5A623] focus:outline-none"
                              />
                            </div>
                            <div className="flex gap-1 overflow-x-auto no-scrollbar pl-12">
                              {TEMPO_PRESETS.map((tp) => (
                                <button
                                  key={tp}
                                  type="button"
                                  onClick={() =>
                                    mutateSet(ex.id, st.id, (cur) => ({
                                      ...cur,
                                      tempo: cur.tempo === tp ? '' : tp,
                                    }))
                                  }
                                  className={`shrink-0 rounded-md border px-2 py-0.5 font-mono text-[10px] ${
                                    st.tempo === tp
                                      ? 'border-[#F5A623] bg-[#F5A623]/15 text-[#F5A623]'
                                      : 'border-[#272B36] bg-[#1B1E26] text-[#9CA3AF]'
                                  }`}
                                >
                                  {tp}
                                </button>
                              ))}
                            </div>
                          </div>

                          <input
                            type="text"
                            placeholder="Nota rápida (agarre, pausa, molestia...)"
                            value={st.note}
                            onChange={(e) =>
                              mutateSet(ex.id, st.id, (cur) => ({
                                ...cur,
                                note: e.target.value,
                              }))
                            }
                            className="min-h-[38px] w-full rounded-lg border border-[#272B36] bg-[#1B1E26] px-2.5 text-sm text-[#F3F4F6] placeholder-[#4B5563] focus:border-[#F5A623] focus:outline-none"
                          />
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>

              {/* Add set footer */}
              <div className="px-3 py-2 border-t border-[#272B36]/40">
                <button
                  type="button"
                  onClick={() => handleAddSet(ex)}
                  className="flex min-h-[38px] w-full items-center justify-center gap-1.5 rounded-xl bg-[#1B1E26] text-xs font-semibold text-[#D1D5DB] active:bg-[#272B36]"
                >
                  <Plus className="h-4 w-4 text-[#F5A623]" />
                  Añadir serie
                </button>
              </div>
            </div>
          );
        })}

        {/* Add exercise & discard buttons */}
        <button
          type="button"
          onClick={() => setShowPicker(true)}
          className="flex min-h-[50px] w-full items-center justify-center gap-2 rounded-2xl border border-[#F5A623]/40 bg-[#F5A623]/15 text-sm font-bold text-[#F5A623] active:scale-[0.98]"
        >
          <Plus className="h-5 w-5" />
          Añadir ejercicio
        </button>

        <button
          type="button"
          onClick={onCancelWorkout}
          className="flex min-h-[44px] w-full items-center justify-center rounded-2xl text-xs font-semibold text-[#EF4444]/80 active:text-[#EF4444]"
        >
          Descartar entrenamiento
        </button>
      </div>

      {showPicker && (
        <ExercisePickerModal
          catalog={catalog}
          onPreview={onOpenExerciseDetail}
          onSelect={handleAddExercise}
          onClose={() => setShowPicker(false)}
        />
      )}

      {plateCalcTarget && (
        <PlateCalculatorModal
          initialWeight={plateCalcTarget.weight}
          barWeight={settings.barWeight}
          availablePlates={settings.availablePlates}
          unit={settings.unit}
          onClose={() => setPlateCalcTarget(null)}
        />
      )}
    </div>
  );
};
