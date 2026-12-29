export type SetType = 'normal' | 'warmup' | 'drop' | 'failure' | 'myo';

export interface CatalogExercise {
  id: string;
  nameEs: string;
  nameEn: string;
  primaryMuscles: string[];
  secondaryMuscles: string[];
  equipment: string;
  category: string;
  level: string;
  mechanic: string | null;
  force: string | null;
  images: string[];
  instructionsEs: string[];
  instructionsEn: string[];
  curated?: boolean;
  isCustom?: boolean;
  customImageDataUrls?: string[];
}

export interface CustomExercise {
  id: string;
  nameEs: string;
  primaryMuscles: string[];
  secondaryMuscles: string[];
  equipment: string;
  category: string;
  notes: string;
  imageDataUrls: string[];
  createdAt: number;
}

export interface WorkoutSet {
  id: string;
  type: SetType;
  weight: number | null;
  reps: number | null;
  completed: boolean;
  completedAt: number | null;
  rir: number | null;
  rpe: number | null;
  tempo: string;
  note: string;
  isPrWeight?: boolean;
  isPr1RM?: boolean;
  isPrVolume?: boolean;
}

export interface WorkoutExercise {
  id: string;
  exerciseId: string;
  supersetGroupId: string | null;
  restSeconds: number;
  notes: string;
  sets: WorkoutSet[];
}

export interface WorkoutSession {
  id: string;
  routineId: string | null;
  name: string;
  startedAt: number;
  finishedAt: number | null;
  durationSeconds: number;
  notes: string;
  exercises: WorkoutExercise[];
}

export interface RoutineExercise {
  exerciseId: string;
  defaultSets: number;
  defaultRestSeconds: number;
  supersetGroupId?: string | null;
  notes?: string;
}

export interface Routine {
  id: string;
  name: string;
  color: string;
  notes: string;
  exercises: RoutineExercise[];
  updatedAt: number;
}

export interface AppSettings {
  unit: 'kg' | 'lb';
  weightStep: 1.25 | 2.5 | 5;
  defaultRestSeconds: number;
  barWeight: number;
  availablePlates: number[];
  soundEnabled: boolean;
  vibrationEnabled: boolean;
  wakeLockEnabled: boolean;
  autoStartRest: boolean;
}

export interface RestTimerState {
  running: boolean;
  endsAt: number | null;
  durationSeconds: number;
  exerciseName: string;
}

export interface BackupPayload {
  app: 'FORJA';
  version: number;
  exportedAt: number;
  settings: AppSettings;
  routines: Routine[];
  sessions: WorkoutSession[];
  customExercises: CustomExercise[];
}

export type ActiveTab = 'train' | 'exercises' | 'history' | 'settings';
