import type {
  RestTimerState,
  WorkoutExercise,
  WorkoutSession,
  WorkoutSet,
} from '../types/workout';

/**
 * Estimates 1RM using Epley formula.
 * Returns weight directly for 1 rep and 0 for invalid inputs.
 */
export function estimate1RM(weight: number | null, reps: number | null): number {
  if (!weight || !reps || weight <= 0 || reps <= 0) return 0;
  if (reps === 1) return Number(weight.toFixed(2));
  const val = weight * (1 + reps / 30);
  return Number(val.toFixed(2));
}

/**
 * Returns total volume (weight × reps) for a set.
 * Warmup sets are excluded from working volume.
 */
export function calculateSetVolume(set: WorkoutSet): number {
  if (set.type === 'warmup') return 0;
  if (!set.weight || !set.reps || set.weight <= 0 || set.reps <= 0) return 0;
  return Number((set.weight * set.reps).toFixed(2));
}

/**
 * Returns working volume of a single exercise (only completed non-warmup sets).
 */
export function calculateExerciseVolume(exercise: WorkoutExercise): number {
  return Number(
    exercise.sets
      .filter((s) => s.completed)
      .reduce((acc, s) => acc + calculateSetVolume(s), 0)
      .toFixed(2)
  );
}

export interface SessionSummary {
  totalVolume: number;
  completedSets: number;
  completedWorkingSets: number;
  prCount: number;
  exerciseCount: number;
}

export function calculateSessionSummary(session: WorkoutSession): SessionSummary {
  let totalVolume = 0;
  let completedSets = 0;
  let completedWorkingSets = 0;
  let prCount = 0;

  for (const ex of session.exercises) {
    for (const s of ex.sets) {
      if (!s.completed) continue;
      completedSets += 1;
      if (s.type !== 'warmup') {
        completedWorkingSets += 1;
        totalVolume += calculateSetVolume(s);
      }
      if (s.isPrWeight || s.isPr1RM || s.isPrVolume) {
        prCount += 1;
      }
    }
  }

  return {
    totalVolume: Number(totalVolume.toFixed(2)),
    completedSets,
    completedWorkingSets,
    prCount,
    exerciseCount: session.exercises.length,
  };
}

export interface PlateLoadResult {
  perSide: number[];
  weightPerSide: number;
  achievedTotal: number;
  remainderTotal: number;
}

/**
 * Greedy plate loader calculating plates per side for a target barbell weight.
 */
export function calculatePlatesPerSide(
  targetWeight: number,
  barWeight: number,
  availablePlates: number[]
): PlateLoadResult {
  if (targetWeight <= barWeight || barWeight < 0) {
    return {
      perSide: [],
      weightPerSide: 0,
      achievedTotal: barWeight,
      remainderTotal: Math.max(0, Number((targetWeight - barWeight).toFixed(2))),
    };
  }

  const sorted = [...availablePlates].filter((p) => p > 0).sort((a, b) => b - a);
  let remainingPerSide = (targetWeight - barWeight) / 2;
  const perSide: number[] = [];

  for (const plate of sorted) {
    // Small epsilon to prevent float precision misses (e.g. 1.2499999)
    while (remainingPerSide + 1e-6 >= plate) {
      perSide.push(plate);
      remainingPerSide = Math.max(0, Number((remainingPerSide - plate).toFixed(4)));
    }
  }

  const weightPerSide = Number(perSide.reduce((sum, p) => sum + p, 0).toFixed(2));
  const achievedTotal = Number((barWeight + weightPerSide * 2).toFixed(2));
  const remainderTotal = Number((targetWeight - achievedTotal).toFixed(2));

  return {
    perSide,
    weightPerSide,
    achievedTotal,
    remainderTotal: Math.abs(remainderTotal) < 0.01 ? 0 : remainderTotal,
  };
}

export interface ExerciseBestStats {
  maxWeight: number;
  max1RM: number;
  maxSetVolume: number;
  maxSessionVolume: number;
}

export function getHistoricalBestStats(
  exerciseId: string,
  previousSessions: WorkoutSession[]
): ExerciseBestStats {
  let maxWeight = 0;
  let max1RM = 0;
  let maxSetVolume = 0;
  let maxSessionVolume = 0;

  for (const session of previousSessions) {
    if (!session.finishedAt) continue;
    let sessionVol = 0;
    for (const ex of session.exercises) {
      if (ex.exerciseId !== exerciseId) continue;
      for (const s of ex.sets) {
        if (!s.completed || s.type === 'warmup') continue;
        const w = s.weight ?? 0;
        const r = s.reps ?? 0;
        if (w > maxWeight) maxWeight = w;
        const e1rm = estimate1RM(w, r);
        if (e1rm > max1RM) max1RM = e1rm;
        const vol = calculateSetVolume(s);
        if (vol > maxSetVolume) maxSetVolume = vol;
        sessionVol += vol;
      }
    }
    if (sessionVol > maxSessionVolume) maxSessionVolume = sessionVol;
  }

  return { maxWeight, max1RM, maxSetVolume, maxSessionVolume };
}

/**
 * Evaluates PR flags on each completed non-warmup set of an exercise against history
 * and earlier sets in the same exercise.
 */
export function detectExercisePRs(
  exerciseId: string,
  sets: WorkoutSet[],
  previousSessions: WorkoutSession[]
): WorkoutSet[] {
  const hasHistory = previousSessions.some(
    (sess) =>
      sess.finishedAt &&
      sess.exercises.some(
        (ex) =>
          ex.exerciseId === exerciseId &&
          ex.sets.some((s) => s.completed && s.type !== 'warmup' && (s.weight ?? 0) > 0)
      )
  );

  const best = getHistoricalBestStats(exerciseId, previousSessions);
  let runningMaxWeight = best.maxWeight;
  let runningMax1RM = best.max1RM;
  let runningMaxSetVol = best.maxSetVolume;

  return sets.map((s) => {
    if (!s.completed || s.type === 'warmup' || !s.weight || !s.reps || s.weight <= 0 || s.reps <= 0) {
      return { ...s, isPrWeight: false, isPr1RM: false, isPrVolume: false };
    }

    const e1rm = estimate1RM(s.weight, s.reps);
    const vol = calculateSetVolume(s);

    const isPrWeight = hasHistory && s.weight > runningMaxWeight;
    const isPr1RM = hasHistory && e1rm > runningMax1RM;
    const isPrVolume = hasHistory && vol > runningMaxSetVol;

    if (s.weight > runningMaxWeight) runningMaxWeight = s.weight;
    if (e1rm > runningMax1RM) runningMax1RM = e1rm;
    if (vol > runningMaxSetVol) runningMaxSetVol = vol;

    return { ...s, isPrWeight, isPr1RM, isPrVolume };
  });
}

export interface LastPerformance {
  sessionId: string;
  sessionName: string;
  date: number;
  sets: WorkoutSet[];
  totalVolume: number;
  topWeight: number;
}

/**
 * Finds the most recent completed session containing this exercise.
 */
export function getLastExercisePerformance(
  exerciseId: string,
  history: WorkoutSession[]
): LastPerformance | null {
  const completed = [...history]
    .filter((s) => s.finishedAt !== null)
    .sort((a, b) => (b.finishedAt ?? 0) - (a.finishedAt ?? 0));

  for (const session of completed) {
    const match = session.exercises.find(
      (ex) => ex.exerciseId === exerciseId && ex.sets.some((st) => st.completed)
    );
    if (match) {
      const doneSets = match.sets.filter((st) => st.completed);
      const totalVolume = doneSets.reduce((sum, st) => sum + calculateSetVolume(st), 0);
      const topWeight = doneSets
        .filter((st) => st.type !== 'warmup')
        .reduce((max, st) => Math.max(max, st.weight ?? 0), 0);
      return {
        sessionId: session.id,
        sessionName: session.name,
        date: session.finishedAt ?? session.startedAt,
        sets: doneSets,
        totalVolume: Number(totalVolume.toFixed(2)),
        topWeight,
      };
    }
  }
  return null;
}

/**
 * Timestamp-based rest countdown calculation so iOS background/screen-lock recovers accurately.
 */
export function getRestRemainingSeconds(timer: RestTimerState, now: number = Date.now()): number {
  if (!timer.running || !timer.endsAt) return 0;
  return Math.max(0, Math.ceil((timer.endsAt - now) / 1000));
}

export function formatDuration(totalSeconds: number): string {
  const safe = Math.max(0, Math.floor(totalSeconds));
  const hrs = Math.floor(safe / 3600);
  const mins = Math.floor((safe % 3600) / 60);
  const secs = safe % 60;
  if (hrs > 0) {
    return `${hrs}:${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
  }
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

export function formatNumber(val: number): string {
  return Number.isInteger(val) ? String(val) : val.toFixed(2).replace(/\.?0+$/, '');
}

export function formatRelativeDate(timestamp: number): string {
  const diffMs = Date.now() - timestamp;
  const diffDays = Math.floor(diffMs / (1000 * 60 * 60 * 24));
  if (diffDays <= 0) return 'Hoy';
  if (diffDays === 1) return 'Ayer';
  if (diffDays < 7) return `Hace ${diffDays} días`;
  const d = new Date(timestamp);
  return d.toLocaleDateString('es-ES', { day: 'numeric', month: 'short' });
}

export function formatWeight(val: number | null, unit: 'kg' | 'lb'): string {
  if (val === null || val === undefined) return '—';
  return `${formatNumber(val)} ${unit}`;
}

export interface ExerciseHistoryPoint {
  date: number;
  sessionName: string;
  maxWeight: number;
  estimated1RM: number;
  totalVolume: number;
  sets: WorkoutSet[];
}

export function getExerciseProgressSeries(
  exerciseId: string,
  history: WorkoutSession[]
): ExerciseHistoryPoint[] {
  const completed = [...history]
    .filter((s) => s.finishedAt !== null)
    .sort((a, b) => (a.finishedAt ?? 0) - (b.finishedAt ?? 0));

  const points: ExerciseHistoryPoint[] = [];

  for (const session of completed) {
    const matches = session.exercises.filter((ex) => ex.exerciseId === exerciseId);
    if (matches.length === 0) continue;

    const allSets = matches.flatMap((m) => m.sets).filter((st) => st.completed);
    if (allSets.length === 0) continue;

    let maxWeight = 0;
    let best1RM = 0;
    let totalVolume = 0;

    for (const st of allSets) {
      if (st.type === 'warmup') continue;
      const w = st.weight ?? 0;
      const r = st.reps ?? 0;
      if (w > maxWeight) maxWeight = w;
      const e = estimate1RM(w, r);
      if (e > best1RM) best1RM = e;
      totalVolume += calculateSetVolume(st);
    }

    points.push({
      date: session.finishedAt ?? session.startedAt,
      sessionName: session.name,
      maxWeight,
      estimated1RM: best1RM,
      totalVolume: Number(totalVolume.toFixed(2)),
      sets: allSets,
    });
  }

  return points;
}

export function getExerciseImageUrl(imagePath: string): string {
  return `https://cdn.jsdelivr.net/gh/yuhonas/free-exercise-db@main/exercises/${imagePath}`;
}

export function getExerciseImageFallbackUrl(imagePath: string): string {
  return `https://raw.githubusercontent.com/yuhonas/free-exercise-db/main/exercises/${imagePath}`;
}

export function createId(prefix = 'id'): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return `${prefix}_${crypto.randomUUID().slice(0, 8)}`;
  }
  return `${prefix}_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 7)}`;
}
