import { describe, expect, it } from 'vitest';
import {
  calculatePlatesPerSide,
  calculateSessionSummary,
  calculateSetVolume,
  detectExercisePRs,
  estimate1RM,
  formatDuration,
  getLastExercisePerformance,
  getRestRemainingSeconds,
} from './metrics';
import type { WorkoutSession, WorkoutSet } from '../types/workout';

function makeSet(overrides: Partial<WorkoutSet> = {}): WorkoutSet {
  return {
    id: 's1',
    type: 'normal',
    weight: 80,
    reps: 8,
    completed: true,
    completedAt: 1000,
    rir: null,
    rpe: null,
    tempo: '',
    note: '',
    ...overrides,
  };
}

function makeSession(overrides: Partial<WorkoutSession> = {}): WorkoutSession {
  return {
    id: 'sess1',
    routineId: null,
    name: 'Empuje',
    startedAt: 1000,
    finishedAt: 2000,
    durationSeconds: 3600,
    notes: '',
    exercises: [
      {
        id: 'ex1',
        exerciseId: 'Barbell_Bench_Press_-_Medium_Grip',
        supersetGroupId: null,
        restSeconds: 120,
        notes: '',
        sets: [
          makeSet({ id: 'w1', type: 'warmup', weight: 40, reps: 10 }),
          makeSet({ id: 's1', type: 'normal', weight: 80, reps: 8 }),
          makeSet({ id: 's2', type: 'normal', weight: 80, reps: 7 }),
        ],
      },
    ],
    ...overrides,
  };
}

describe('estimate1RM', () => {
  it('returns exact weight for 1 rep', () => {
    expect(estimate1RM(100, 1)).toBe(100);
  });

  it('computes Epley 1RM for multiple reps', () => {
    expect(estimate1RM(100, 10)).toBeCloseTo(133.33, 2);
  });

  it('returns 0 for null or invalid inputs', () => {
    expect(estimate1RM(null, 8)).toBe(0);
    expect(estimate1RM(80, 0)).toBe(0);
    expect(estimate1RM(-10, 5)).toBe(0);
  });
});

describe('calculateSetVolume & calculateSessionSummary', () => {
  it('excludes warmup sets from volume', () => {
    expect(calculateSetVolume(makeSet({ type: 'warmup', weight: 60, reps: 10 }))).toBe(0);
    expect(calculateSetVolume(makeSet({ type: 'normal', weight: 80, reps: 8 }))).toBe(640);
  });

  it('summarizes completed sets and working volume accurately', () => {
    const summary = calculateSessionSummary(makeSession());
    expect(summary.completedSets).toBe(3);
    expect(summary.completedWorkingSets).toBe(2);
    expect(summary.totalVolume).toBe(80 * 8 + 80 * 7);
    expect(summary.exerciseCount).toBe(1);
  });
});

describe('calculatePlatesPerSide', () => {
  const plates = [25, 20, 15, 10, 5, 2.5, 1.25];

  it('computes exact plate breakdown per side', () => {
    const res = calculatePlatesPerSide(100, 20, plates);
    expect(res.perSide).toEqual([25, 15]);
    expect(res.weightPerSide).toBe(40);
    expect(res.achievedTotal).toBe(100);
    expect(res.remainderTotal).toBe(0);
  });

  it('handles micro-plate loading', () => {
    const res = calculatePlatesPerSide(82.5, 20, plates);
    expect(res.perSide).toEqual([25, 5, 1.25]);
    expect(res.achievedTotal).toBe(82.5);
    expect(res.remainderTotal).toBe(0);
  });

  it('returns empty list when target <= bar weight', () => {
    const res = calculatePlatesPerSide(20, 20, plates);
    expect(res.perSide).toEqual([]);
    expect(res.achievedTotal).toBe(20);
  });

  it('reports remainder when exact weight cannot be loaded', () => {
    const res = calculatePlatesPerSide(81, 20, plates);
    expect(res.achievedTotal).toBe(80);
    expect(res.remainderTotal).toBe(1);
  });
});

describe('detectExercisePRs', () => {
  it('flags weight, 1RM and volume PRs against history', () => {
    const prev = [makeSession()];
    const currentSets = [
      makeSet({ id: 'c1', type: 'warmup', weight: 100, reps: 10 }), // warmup ignored
      makeSet({ id: 'c2', type: 'normal', weight: 80, reps: 8 }), // tie, no PR
      makeSet({ id: 'c3', type: 'normal', weight: 85, reps: 8 }), // PR in all 3
    ];

    const flagged = detectExercisePRs('Barbell_Bench_Press_-_Medium_Grip', currentSets, prev);
    expect(flagged[0].isPrWeight).toBe(false);
    expect(flagged[1].isPrWeight).toBe(false);
    expect(flagged[2].isPrWeight).toBe(true);
    expect(flagged[2].isPr1RM).toBe(true);
    expect(flagged[2].isPrVolume).toBe(true);
  });

  it('does not flag PRs when there is no prior history', () => {
    const flagged = detectExercisePRs('New_Ex', [makeSet({ weight: 60, reps: 10 })], []);
    expect(flagged[0].isPrWeight).toBe(false);
    expect(flagged[0].isPr1RM).toBe(false);
    expect(flagged[0].isPrVolume).toBe(false);
  });
});

describe('getLastExercisePerformance', () => {
  it('picks the most recent finished session containing the exercise', () => {
    const older = makeSession({ id: 'old', finishedAt: 1000 });
    const newer = makeSession({
      id: 'new',
      finishedAt: 5000,
      exercises: [
        {
          id: 'ex2',
          exerciseId: 'Barbell_Bench_Press_-_Medium_Grip',
          supersetGroupId: null,
          restSeconds: 120,
          notes: '',
          sets: [makeSet({ weight: 90, reps: 5 })],
        },
      ],
    });

    const last = getLastExercisePerformance('Barbell_Bench_Press_-_Medium_Grip', [older, newer]);
    expect(last?.sessionId).toBe('new');
    expect(last?.topWeight).toBe(90);
  });
});

describe('getRestRemainingSeconds & formatDuration', () => {
  it('calculates remaining seconds strictly from endsAt timestamp', () => {
    const now = 100_000;
    const timer = {
      running: true,
      endsAt: now + 90_000,
      durationSeconds: 90,
      exerciseName: 'Press Banca',
    };
    expect(getRestRemainingSeconds(timer, now)).toBe(90);
    expect(getRestRemainingSeconds(timer, now + 45_200)).toBe(45);
    expect(getRestRemainingSeconds(timer, now + 120_000)).toBe(0);
  });

  it('formats durations cleanly', () => {
    expect(formatDuration(90)).toBe('01:30');
    expect(formatDuration(3661)).toBe('1:01:01');
  });
});
