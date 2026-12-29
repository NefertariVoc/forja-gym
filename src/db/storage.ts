import type {
  AppSettings,
  BackupPayload,
  CustomExercise,
  RestTimerState,
  Routine,
  WorkoutSession,
} from '../types/workout';

const DB_NAME = 'forja-gym-db';
const DB_VERSION = 1;
const LS_FALLBACK_PREFIX = 'forja_kv_';

export const DEFAULT_SETTINGS: AppSettings = {
  unit: 'kg',
  weightStep: 2.5,
  defaultRestSeconds: 90,
  barWeight: 20,
  availablePlates: [25, 20, 15, 10, 5, 2.5, 1.25],
  soundEnabled: true,
  vibrationEnabled: true,
  wakeLockEnabled: true,
  autoStartRest: true,
};

export const EMPTY_REST_TIMER: RestTimerState = {
  running: false,
  endsAt: null,
  durationSeconds: 90,
  exerciseName: '',
};

let dbPromise: Promise<IDBDatabase | null> | null = null;

function openDB(): Promise<IDBDatabase | null> {
  if (dbPromise) return dbPromise;
  if (typeof indexedDB === 'undefined') {
    dbPromise = Promise.resolve(null);
    return dbPromise;
  }

  dbPromise = new Promise((resolve) => {
    try {
      const req = indexedDB.open(DB_NAME, DB_VERSION);
      req.onupgradeneeded = () => {
        const db = req.result;
        if (!db.objectStoreNames.contains('sessions')) {
          db.createObjectStore('sessions', { keyPath: 'id' });
        }
        if (!db.objectStoreNames.contains('routines')) {
          db.createObjectStore('routines', { keyPath: 'id' });
        }
        if (!db.objectStoreNames.contains('customExercises')) {
          db.createObjectStore('customExercises', { keyPath: 'id' });
        }
        if (!db.objectStoreNames.contains('kv')) {
          db.createObjectStore('kv');
        }
      };
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => resolve(null);
    } catch {
      resolve(null);
    }
  });

  return dbPromise;
}

function lsGet<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(LS_FALLBACK_PREFIX + key);
    return raw ? (JSON.parse(raw) as T) : fallback;
  } catch {
    return fallback;
  }
}

function lsSet<T>(key: string, value: T): void {
  try {
    localStorage.setItem(LS_FALLBACK_PREFIX + key, JSON.stringify(value));
  } catch {
    // ignore quota errors
  }
}

async function getAllFromStore<T>(storeName: string, lsKey: string): Promise<T[]> {
  const db = await openDB();
  if (!db) return lsGet<T[]>(lsKey, []);
  return new Promise((resolve) => {
    try {
      const tx = db.transaction(storeName, 'readonly');
      const req = tx.objectStore(storeName).getAll();
      req.onsuccess = () => resolve((req.result as T[]) ?? []);
      req.onerror = () => resolve(lsGet<T[]>(lsKey, []));
    } catch {
      resolve(lsGet<T[]>(lsKey, []));
    }
  });
}

async function putInStore<T extends { id: string }>(
  storeName: string,
  lsKey: string,
  item: T
): Promise<void> {
  const db = await openDB();
  if (!db) {
    const list = lsGet<T[]>(lsKey, []);
    const idx = list.findIndex((x) => x.id === item.id);
    if (idx >= 0) list[idx] = item;
    else list.push(item);
    lsSet(lsKey, list);
    return;
  }
  return new Promise((resolve, reject) => {
    const tx = db.transaction(storeName, 'readwrite');
    tx.objectStore(storeName).put(item);
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error);
  });
}

async function deleteFromStore(storeName: string, lsKey: string, id: string): Promise<void> {
  const db = await openDB();
  if (!db) {
    const list = lsGet<{ id: string }[]>(lsKey, []).filter((x) => x.id !== id);
    lsSet(lsKey, list);
    return;
  }
  return new Promise((resolve, reject) => {
    const tx = db.transaction(storeName, 'readwrite');
    tx.objectStore(storeName).delete(id);
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error);
  });
}

async function replaceStore<T extends { id: string }>(
  storeName: string,
  lsKey: string,
  items: T[]
): Promise<void> {
  const db = await openDB();
  if (!db) {
    lsSet(lsKey, items);
    return;
  }
  return new Promise((resolve, reject) => {
    const tx = db.transaction(storeName, 'readwrite');
    const store = tx.objectStore(storeName);
    store.clear();
    for (const item of items) {
      store.put(item);
    }
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error);
  });
}

async function getKV<T>(key: string, fallback: T): Promise<T> {
  const db = await openDB();
  if (!db) return lsGet<T>(key, fallback);
  return new Promise((resolve) => {
    try {
      const tx = db.transaction('kv', 'readonly');
      const req = tx.objectStore('kv').get(key);
      req.onsuccess = () => resolve(req.result !== undefined ? (req.result as T) : fallback);
      req.onerror = () => resolve(lsGet<T>(key, fallback));
    } catch {
      resolve(lsGet<T>(key, fallback));
    }
  });
}

async function setKV<T>(key: string, value: T): Promise<void> {
  const db = await openDB();
  if (!db) {
    lsSet(key, value);
    return;
  }
  return new Promise((resolve, reject) => {
    const tx = db.transaction('kv', 'readwrite');
    tx.objectStore('kv').put(value, key);
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error);
  });
}

// Public API
export const getSessions = () => getAllFromStore<WorkoutSession>('sessions', 'sessions');
export const saveSession = (s: WorkoutSession) => putInStore('sessions', 'sessions', s);
export const deleteSession = (id: string) => deleteFromStore('sessions', 'sessions', id);

export const getRoutines = () => getAllFromStore<Routine>('routines', 'routines');
export const saveRoutine = (r: Routine) => putInStore('routines', 'routines', r);
export const deleteRoutine = (id: string) => deleteFromStore('routines', 'routines', id);
export const saveAllRoutines = (items: Routine[]) => replaceStore('routines', 'routines', items);

export const getCustomExercises = () =>
  getAllFromStore<CustomExercise>('customExercises', 'customExercises');
export const saveCustomExercise = (c: CustomExercise) =>
  putInStore('customExercises', 'customExercises', c);
export const deleteCustomExercise = (id: string) =>
  deleteFromStore('customExercises', 'customExercises', id);

export const getSettings = async (): Promise<AppSettings> => {
  const saved = await getKV<Partial<AppSettings>>('settings', {});
  return { ...DEFAULT_SETTINGS, ...saved };
};
export const saveSettings = (settings: AppSettings) => setKV('settings', settings);

export const getActiveWorkout = () => getKV<WorkoutSession | null>('activeWorkout', null);
export const saveActiveWorkout = (session: WorkoutSession | null) =>
  setKV('activeWorkout', session);

export const getRestTimer = () => getKV<RestTimerState>('restTimer', EMPTY_REST_TIMER);
export const saveRestTimer = (timer: RestTimerState) => setKV('restTimer', timer);

export const getIsSeeded = () => getKV<boolean>('seeded_v1', false);
export const setIsSeeded = (val: boolean) => setKV('seeded_v1', val);

export async function exportBackup(): Promise<BackupPayload> {
  const [settings, routines, sessions, customExercises] = await Promise.all([
    getSettings(),
    getRoutines(),
    getSessions(),
    getCustomExercises(),
  ]);
  return {
    app: 'FORJA',
    version: 1,
    exportedAt: Date.now(),
    settings,
    routines,
    sessions,
    customExercises,
  };
}

function isValidBackup(data: unknown): data is BackupPayload {
  if (!data || typeof data !== 'object') return false;
  const obj = data as Partial<BackupPayload>;
  return (
    Array.isArray(obj.routines) &&
    Array.isArray(obj.sessions) &&
    (obj.customExercises === undefined || Array.isArray(obj.customExercises))
  );
}

export async function importBackup(
  jsonText: string,
  mode: 'replace' | 'merge'
): Promise<{ routines: number; sessions: number; customExercises: number }> {
  const parsed = JSON.parse(jsonText) as unknown;
  if (!isValidBackup(parsed)) {
    throw new Error('Archivo de backup inválido o corrupto.');
  }

  const incomingRoutines = parsed.routines ?? [];
  const incomingSessions = parsed.sessions ?? [];
  const incomingCustom = parsed.customExercises ?? [];

  if (mode === 'replace') {
    await replaceStore('routines', 'routines', incomingRoutines);
    await replaceStore('sessions', 'sessions', incomingSessions);
    await replaceStore('customExercises', 'customExercises', incomingCustom);
    if (parsed.settings) {
      await saveSettings({ ...DEFAULT_SETTINGS, ...parsed.settings });
    }
    await setIsSeeded(true);
    return {
      routines: incomingRoutines.length,
      sessions: incomingSessions.length,
      customExercises: incomingCustom.length,
    };
  }

  // Merge mode (upsert by id)
  const [existingRoutines, existingSessions, existingCustom] = await Promise.all([
    getRoutines(),
    getSessions(),
    getCustomExercises(),
  ]);

  const mergeById = <T extends { id: string }>(base: T[], incoming: T[]): T[] => {
    const map = new Map<string, T>();
    for (const item of base) map.set(item.id, item);
    for (const item of incoming) map.set(item.id, item);
    return Array.from(map.values());
  };

  const mergedRoutines = mergeById(existingRoutines, incomingRoutines);
  const mergedSessions = mergeById(existingSessions, incomingSessions);
  const mergedCustom = mergeById(existingCustom, incomingCustom);

  await replaceStore('routines', 'routines', mergedRoutines);
  await replaceStore('sessions', 'sessions', mergedSessions);
  await replaceStore('customExercises', 'customExercises', mergedCustom);
  await setIsSeeded(true);

  return {
    routines: incomingRoutines.length,
    sessions: incomingSessions.length,
    customExercises: incomingCustom.length,
  };
}

export function exportSessionsCSV(
  sessions: WorkoutSession[],
  getExerciseName: (id: string) => string,
  unit: 'kg' | 'lb'
): string {
  const header = [
    'fecha',
    'entrenamiento',
    'duracion_min',
    'ejercicio',
    'serie_num',
    'tipo',
    `peso_${unit}`,
    'reps',
    'volumen',
    'rir',
    'rpe',
    'tempo',
    'nota',
  ].join(',');

  const escape = (v: string | number | null | undefined) => {
    if (v === null || v === undefined) return '';
    const s = String(v);
    if (s.includes(',') || s.includes('"') || s.includes('\n')) {
      return `"${s.replace(/"/g, '""')}"`;
    }
    return s;
  };

  const rows: string[] = [header];
  const sorted = [...sessions]
    .filter((s) => s.finishedAt)
    .sort((a, b) => (b.finishedAt ?? 0) - (a.finishedAt ?? 0));

  for (const session of sorted) {
    const dateStr = new Date(session.finishedAt ?? session.startedAt).toISOString().slice(0, 10);
    const durMin = Math.round(session.durationSeconds / 60);
    for (const ex of session.exercises) {
      const exName = getExerciseName(ex.exerciseId);
      ex.sets.forEach((st, idx) => {
        if (!st.completed) return;
        const vol = st.type === 'warmup' ? 0 : (st.weight ?? 0) * (st.reps ?? 0);
        rows.push(
          [
            escape(dateStr),
            escape(session.name),
            escape(durMin),
            escape(exName),
            escape(idx + 1),
            escape(st.type),
            escape(st.weight ?? ''),
            escape(st.reps ?? ''),
            escape(vol),
            escape(st.rir ?? ''),
            escape(st.rpe ?? ''),
            escape(st.tempo || ''),
            escape(st.note || ''),
          ].join(',')
        );
      });
    }
  }

  return rows.join('\n');
}

export async function clearAllData(): Promise<void> {
  await replaceStore('sessions', 'sessions', []);
  await replaceStore('routines', 'routines', []);
  await replaceStore('customExercises', 'customExercises', []);
  await saveActiveWorkout(null);
  await saveRestTimer(EMPTY_REST_TIMER);
  await setIsSeeded(false);
}
