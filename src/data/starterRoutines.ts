import type { Routine } from '../types/workout';

const now = Date.now();

export const STARTER_ROUTINES: Routine[] = [
  {
    id: 'routine_push',
    name: 'Empuje · Pecho, Hombro y Tríceps',
    color: '#F5A623',
    notes: 'Descanso 2–3 min en básicos, 90 s en aislamiento.',
    updatedAt: now,
    exercises: [
      {
        exerciseId: 'Barbell_Bench_Press_-_Medium_Grip',
        defaultSets: 4,
        defaultRestSeconds: 150,
      },
      {
        exerciseId: 'Incline_Dumbbell_Press',
        defaultSets: 3,
        defaultRestSeconds: 120,
      },
      {
        exerciseId: 'Dumbbell_Shoulder_Press',
        defaultSets: 3,
        defaultRestSeconds: 120,
      },
      {
        exerciseId: 'Side_Lateral_Raise',
        defaultSets: 4,
        defaultRestSeconds: 60,
      },
      {
        exerciseId: 'Cable_Crossover',
        defaultSets: 3,
        defaultRestSeconds: 90,
      },
      {
        exerciseId: 'Triceps_Pushdown_-_Rope_Attachment',
        defaultSets: 3,
        defaultRestSeconds: 75,
      },
    ],
  },
  {
    id: 'routine_pull',
    name: 'Tirón · Espalda y Bíceps',
    color: '#38BDF8',
    notes: 'Enfoque en control excéntrico y retracción escapular.',
    updatedAt: now - 1000,
    exercises: [
      {
        exerciseId: 'Wide-Grip_Lat_Pulldown',
        defaultSets: 4,
        defaultRestSeconds: 120,
      },
      {
        exerciseId: 'Bent_Over_Barbell_Row',
        defaultSets: 4,
        defaultRestSeconds: 150,
      },
      {
        exerciseId: 'Seated_Cable_Rows',
        defaultSets: 3,
        defaultRestSeconds: 90,
      },
      {
        exerciseId: 'Face_Pull',
        defaultSets: 3,
        defaultRestSeconds: 60,
      },
      {
        exerciseId: 'EZ-Bar_Curl',
        defaultSets: 3,
        defaultRestSeconds: 75,
      },
      {
        exerciseId: 'Alternate_Hammer_Curl',
        defaultSets: 3,
        defaultRestSeconds: 60,
      },
    ],
  },
  {
    id: 'routine_legs',
    name: 'Pierna · Fuerza y Glúteo',
    color: '#22C55E',
    notes: 'Control total en la bajada, pausa firme en el estiramiento.',
    updatedAt: now - 2000,
    exercises: [
      {
        exerciseId: 'Barbell_Squat',
        defaultSets: 4,
        defaultRestSeconds: 180,
      },
      {
        exerciseId: 'Romanian_Deadlift',
        defaultSets: 3,
        defaultRestSeconds: 150,
      },
      {
        exerciseId: 'Leg_Press',
        defaultSets: 3,
        defaultRestSeconds: 120,
      },
      {
        exerciseId: 'Leg_Extensions',
        defaultSets: 3,
        defaultRestSeconds: 75,
      },
      {
        exerciseId: 'Seated_Leg_Curl',
        defaultSets: 3,
        defaultRestSeconds: 75,
      },
      {
        exerciseId: 'Standing_Calf_Raises',
        defaultSets: 4,
        defaultRestSeconds: 60,
      },
    ],
  },
  {
    id: 'routine_full',
    name: 'Full Body · Sesión Rápida',
    color: '#A78BFA',
    notes: 'Ideal cuando solo tienes 45–50 minutos.',
    updatedAt: now - 3000,
    exercises: [
      {
        exerciseId: 'Barbell_Squat',
        defaultSets: 3,
        defaultRestSeconds: 150,
      },
      {
        exerciseId: 'Barbell_Bench_Press_-_Medium_Grip',
        defaultSets: 3,
        defaultRestSeconds: 120,
      },
      {
        exerciseId: 'One-Arm_Dumbbell_Row',
        defaultSets: 3,
        defaultRestSeconds: 90,
      },
      {
        exerciseId: 'Romanian_Deadlift',
        defaultSets: 3,
        defaultRestSeconds: 120,
      },
      {
        exerciseId: 'Side_Lateral_Raise',
        defaultSets: 3,
        defaultRestSeconds: 60,
      },
    ],
  },
];
