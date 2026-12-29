import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  BarChart3,
  BookOpen,
  Dumbbell,
  Settings,
} from 'lucide-react';
import type {
  ActiveTab,
  AppSettings,
  CatalogExercise,
  CustomExercise,
  RestTimerState,
  Routine,
  WorkoutExercise,
  WorkoutSession,
  WorkoutSet,
} from './types/workout';
import {
  DEFAULT_SETTINGS,
  EMPTY_REST_TIMER,
  deleteCustomExercise,
  deleteRoutine,
  deleteSession,
  getActiveWorkout,
  getCustomExercises,
  getIsSeeded,
  getRestTimer,
  getRoutines,
  getSessions,
  getSettings,
  saveActiveWorkout,
  saveAllRoutines,
  saveCustomExercise,
  saveRestTimer,
  saveRoutine,
  saveSession,
  saveSettings,
  setIsSeeded,
} from './db/storage';
import { STARTER_ROUTINES } from './data/starterRoutines';
import { buildCatalogMap, buildFullCatalog } from './utils/catalog';
import {
  createId,
  detectExercisePRs,
  getLastExercisePerformance,
  getRestRemainingSeconds,
} from './utils/metrics';
import {
  playRestFinishedChime,
  playSetCompleteTick,
  releaseWakeLock,
  requestWakeLock,
  triggerHaptic,
  unlockAudio,
} from './utils/feedback';
import { TrainView } from './components/TrainView';
import { ActiveWorkoutView } from './components/ActiveWorkoutView';
import { ExercisesView } from './components/ExercisesView';
import { HistoryView } from './components/HistoryView';
import { SettingsView } from './components/SettingsView';
import { RestTimerDock } from './components/RestTimerDock';
import { ExerciseDetailModal } from './components/ExerciseDetailModal';
import { FinishWorkoutModal } from './components/FinishWorkoutModal';

export default function App() {
  const [loaded, setLoaded] = useState(false);
  const [activeTab, setActiveTab] = useState<ActiveTab>('train');

  const [settings, setSettings] = useState<AppSettings>(DEFAULT_SETTINGS);
  const [routines, setRoutines] = useState<Routine[]>([]);
  const [sessions, setSessions] = useState<WorkoutSession[]>([]);
  const [customExercises, setCustomExercises] = useState<CustomExercise[]>([]);
  const [activeWorkout, setActiveWorkout] = useState<WorkoutSession | null>(null);
  const [restTimer, setRestTimer] = useState<RestTimerState>(EMPTY_REST_TIMER);
  const [restJustFinished, setRestJustFinished] = useState(false);

  const [elapsedSeconds, setElapsedSeconds] = useState(0);
  const [detailExercise, setDetailExercise] = useState<CatalogExercise | null>(null);
  const [showFinishModal, setShowFinishModal] = useState(false);

  const restFinishedRef = useRef<number | null>(null);

  const catalog = useMemo(() => buildFullCatalog(customExercises), [customExercises]);
  const catalogMap = useMemo(() => buildCatalogMap(catalog), [catalog]);

  const loadAllData = useCallback(async () => {
    const [
      loadedSettings,
      loadedRoutines,
      loadedSessions,
      loadedCustom,
      loadedActive,
      loadedTimer,
      seeded,
    ] = await Promise.all([
      getSettings(),
      getRoutines(),
      getSessions(),
      getCustomExercises(),
      getActiveWorkout(),
      getRestTimer(),
      getIsSeeded(),
    ]);

    let finalRoutines = loadedRoutines;
    if (!seeded && loadedRoutines.length === 0 && loadedSessions.length === 0) {
      await saveAllRoutines(STARTER_ROUTINES);
      await setIsSeeded(true);
      finalRoutines = STARTER_ROUTINES;
    }

    setSettings(loadedSettings);
    setRoutines(finalRoutines.sort((a, b) => b.updatedAt - a.updatedAt));
    setSessions(loadedSessions);
    setCustomExercises(loadedCustom);
    setActiveWorkout(loadedActive);
    if (loadedTimer.running && loadedTimer.endsAt && loadedTimer.endsAt > Date.now()) {
      setRestTimer(loadedTimer);
    } else {
      setRestTimer(EMPTY_REST_TIMER);
      void saveRestTimer(EMPTY_REST_TIMER);
    }
    setLoaded(true);
  }, []);

  useEffect(() => {
    void loadAllData();
  }, [loadAllData]);

  // Active workout elapsed timer
  useEffect(() => {
    if (!activeWorkout) {
      setElapsedSeconds(0);
      return;
    }
    const tick = () => {
      setElapsedSeconds(Math.max(0, Math.floor((Date.now() - activeWorkout.startedAt) / 1000)));
    };
    tick();
    const id = window.setInterval(tick, 1000);
    return () => window.clearInterval(id);
  }, [activeWorkout?.startedAt, activeWorkout !== null]);

  // Wake lock during active workout
  useEffect(() => {
    if (activeWorkout && settings.wakeLockEnabled) {
      void requestWakeLock(true);
    } else {
      void releaseWakeLock();
    }
    const onVis = () => {
      if (document.visibilityState === 'visible' && activeWorkout && settings.wakeLockEnabled) {
        void requestWakeLock(true);
      }
    };
    document.addEventListener('visibilitychange', onVis);
    return () => {
      document.removeEventListener('visibilitychange', onVis);
    };
  }, [activeWorkout !== null, settings.wakeLockEnabled]);

  // Rest timer completion watcher (timestamp-based so iOS lock screen catches up cleanly)
  useEffect(() => {
    if (!restTimer.running || !restTimer.endsAt) return;

    const checkFinished = () => {
      const rem = getRestRemainingSeconds(restTimer, Date.now());
      if (rem <= 0 && restFinishedRef.current !== restTimer.endsAt) {
        restFinishedRef.current = restTimer.endsAt;
        const finishedName = restTimer.exerciseName;
        const stopped: RestTimerState = {
          running: false,
          endsAt: null,
          durationSeconds: restTimer.durationSeconds,
          exerciseName: finishedName,
        };
        setRestTimer(stopped);
        void saveRestTimer(stopped);
        setRestJustFinished(true);
        playRestFinishedChime(settings.soundEnabled);
        triggerHaptic([180, 100, 180], settings.vibrationEnabled);
      }
    };

    checkFinished();
    const id = window.setInterval(checkFinished, 300);
    document.addEventListener('visibilitychange', checkFinished);
    return () => {
      window.clearInterval(id);
      document.removeEventListener('visibilitychange', checkFinished);
    };
  }, [restTimer, settings.soundEnabled, settings.vibrationEnabled]);

  const startRest = useCallback(
    (seconds: number, exerciseName: string) => {
      const safe = Math.max(10, Math.round(seconds));
      const next: RestTimerState = {
        running: true,
        endsAt: Date.now() + safe * 1000,
        durationSeconds: safe,
        exerciseName,
      };
      setRestJustFinished(false);
      restFinishedRef.current = null;
      setRestTimer(next);
      void saveRestTimer(next);
    },
    []
  );

  const handleAdjustRest = (deltaSeconds: number) => {
    if (!restTimer.running || !restTimer.endsAt) return;
    const rem = getRestRemainingSeconds(restTimer, Date.now());
    const nextRem = Math.max(5, rem + deltaSeconds);
    const next: RestTimerState = {
      ...restTimer,
      endsAt: Date.now() + nextRem * 1000,
      durationSeconds: Math.max(restTimer.durationSeconds, nextRem),
    };
    setRestTimer(next);
    void saveRestTimer(next);
  };

  const handleSetRestDuration = (seconds: number) => {
    startRest(seconds, restTimer.exerciseName);
  };

  const handleSkipRest = () => {
    setRestJustFinished(false);
    setRestTimer(EMPTY_REST_TIMER);
    void saveRestTimer(EMPTY_REST_TIMER);
  };

  const handleUpdateSettings = (next: AppSettings) => {
    setSettings(next);
    void saveSettings(next);
  };

  const handleUpdateActiveWorkout = (next: WorkoutSession) => {
    setActiveWorkout(next);
    void saveActiveWorkout(next);
  };

  const handleStartFreeWorkout = () => {
    unlockAudio();
    const session: WorkoutSession = {
      id: createId('sess'),
      routineId: null,
      name: 'Entrenamiento libre',
      startedAt: Date.now(),
      finishedAt: null,
      durationSeconds: 0,
      notes: '',
      exercises: [],
    };
    handleUpdateActiveWorkout(session);
    setActiveTab('train');
  };

  const handleStartRoutine = (routine: Routine) => {
    unlockAudio();
    const exercises: WorkoutExercise[] = routine.exercises.map((re) => {
      const last = getLastExercisePerformance(re.exerciseId, sessions);
      const count = Math.max(re.defaultSets, 1);
      const sets: WorkoutSet[] = Array.from({ length: count }, (_, idx) => ({
        id: createId('set'),
        type: 'normal',
        weight: last?.sets[idx]?.weight ?? null,
        reps: last?.sets[idx]?.reps ?? null,
        completed: false,
        completedAt: null,
        rir: null,
        rpe: null,
        tempo: '',
        note: '',
      }));

      return {
        id: createId('wex'),
        exerciseId: re.exerciseId,
        supersetGroupId: re.supersetGroupId ?? null,
        restSeconds: re.defaultRestSeconds || settings.defaultRestSeconds,
        notes: re.notes ?? '',
        sets,
      };
    });

    const session: WorkoutSession = {
      id: createId('sess'),
      routineId: routine.id,
      name: routine.name,
      startedAt: Date.now(),
      finishedAt: null,
      durationSeconds: 0,
      notes: '',
      exercises,
    };

    handleUpdateActiveWorkout(session);
    setActiveTab('train');
  };

  const handleCompleteSetFeedback = (
    exerciseName: string,
    restSeconds: number,
    isWarmup: boolean
  ) => {
    unlockAudio();
    playSetCompleteTick(settings.soundEnabled);
    triggerHaptic(35, settings.vibrationEnabled);
    if (settings.autoStartRest && !isWarmup) {
      startRest(restSeconds, exerciseName);
    }
  };

  const handleConfirmFinish = async (notes: string, updateRoutineTemplate: boolean) => {
    if (!activeWorkout) return;
    const finishedAt = Date.now();
    const finalExercises = activeWorkout.exercises.map((ex) => ({
      ...ex,
      sets: detectExercisePRs(ex.exerciseId, ex.sets, sessions),
    }));

    const finalSession: WorkoutSession = {
      ...activeWorkout,
      notes,
      finishedAt,
      durationSeconds: Math.max(0, Math.floor((finishedAt - activeWorkout.startedAt) / 1000)),
      exercises: finalExercises,
    };

    await saveSession(finalSession);
    setSessions((prev) => [finalSession, ...prev]);

    if (updateRoutineTemplate && activeWorkout.routineId) {
      const target = routines.find((r) => r.id === activeWorkout.routineId);
      if (target) {
        const updatedRoutine: Routine = {
          ...target,
          updatedAt: Date.now(),
          exercises: finalExercises.map((ex) => ({
            exerciseId: ex.exerciseId,
            defaultSets: Math.max(1, ex.sets.length),
            defaultRestSeconds: ex.restSeconds,
            supersetGroupId: ex.supersetGroupId,
            notes: ex.notes,
          })),
        };
        await saveRoutine(updatedRoutine);
        setRoutines((prev) =>
          prev
            .map((r) => (r.id === updatedRoutine.id ? updatedRoutine : r))
            .sort((a, b) => b.updatedAt - a.updatedAt)
        );
      }
    }

    await saveActiveWorkout(null);
    setActiveWorkout(null);
    handleSkipRest();
    setShowFinishModal(false);
    setActiveTab('history');
  };

  const handleCancelWorkout = async () => {
    if (!window.confirm('¿Descartar este entrenamiento sin guardar?')) return;
    await saveActiveWorkout(null);
    setActiveWorkout(null);
    handleSkipRest();
  };

  const handleSaveRoutine = async (routine: Routine) => {
    await saveRoutine(routine);
    setRoutines((prev) => {
      const exists = prev.some((r) => r.id === routine.id);
      const next = exists
        ? prev.map((r) => (r.id === routine.id ? routine : r))
        : [routine, ...prev];
      return next.sort((a, b) => b.updatedAt - a.updatedAt);
    });
  };

  const handleDuplicateRoutine = async (routine: Routine) => {
    const copy: Routine = {
      ...routine,
      id: createId('routine'),
      name: `${routine.name} (Copia)`,
      updatedAt: Date.now(),
    };
    await handleSaveRoutine(copy);
  };

  const handleDeleteRoutine = async (id: string) => {
    await deleteRoutine(id);
    setRoutines((prev) => prev.filter((r) => r.id !== id));
  };

  const handleDeleteSession = async (id: string) => {
    await deleteSession(id);
    setSessions((prev) => prev.filter((s) => s.id !== id));
  };

  const handleCreateCustom = async (custom: CustomExercise) => {
    await saveCustomExercise(custom);
    setCustomExercises((prev) => [custom, ...prev]);
  };

  const handleDeleteCustom = async (id: string) => {
    await deleteCustomExercise(id);
    setCustomExercises((prev) => prev.filter((c) => c.id !== id));
  };

  if (!loaded) {
    return (
      <div className="flex min-h-[100dvh] flex-col items-center justify-center bg-[#0B0C0F] text-[#F3F4F6]">
        <div className="h-3 w-3 rounded-full bg-[#F5A623] animate-ping mb-3" />
        <p className="text-sm font-bold tracking-widest uppercase text-[#9CA3AF]">FORJA</p>
      </div>
    );
  }

  return (
    <div className="min-h-[100dvh] bg-[#0B0C0F] text-[#F3F4F6]">
      <main>
        {activeTab === 'train' &&
          (activeWorkout ? (
            <ActiveWorkoutView
              session={activeWorkout}
              history={sessions}
              catalog={catalog}
              catalogMap={catalogMap}
              settings={settings}
              elapsedSeconds={elapsedSeconds}
              onUpdateSession={handleUpdateActiveWorkout}
              onCompleteSetFeedback={handleCompleteSetFeedback}
              onOpenExerciseDetail={setDetailExercise}
              onRequestFinish={() => setShowFinishModal(true)}
              onCancelWorkout={() => void handleCancelWorkout()}
              onStartManualRest={startRest}
            />
          ) : (
            <TrainView
              routines={routines}
              history={sessions}
              catalog={catalog}
              catalogMap={catalogMap}
              unit={settings.unit}
              defaultRestSeconds={settings.defaultRestSeconds}
              onStartFreeWorkout={handleStartFreeWorkout}
              onStartRoutine={handleStartRoutine}
              onSaveRoutine={(r) => void handleSaveRoutine(r)}
              onDuplicateRoutine={(r) => void handleDuplicateRoutine(r)}
              onDeleteRoutine={(id) => void handleDeleteRoutine(id)}
            />
          ))}

        {activeTab === 'exercises' && (
          <ExercisesView
            catalog={catalog}
            onOpenDetail={setDetailExercise}
            onCreateCustom={(c) => void handleCreateCustom(c)}
            onDeleteCustom={(id) => void handleDeleteCustom(id)}
          />
        )}

        {activeTab === 'history' && (
          <HistoryView
            history={sessions}
            catalogMap={catalogMap}
            unit={settings.unit}
            onDeleteSession={(id) => void handleDeleteSession(id)}
          />
        )}

        {activeTab === 'settings' && (
          <SettingsView
            settings={settings}
            routines={routines}
            sessions={sessions}
            catalogMap={catalogMap}
            onUpdateSettings={handleUpdateSettings}
            onReloadAllData={loadAllData}
          />
        )}
      </main>

      {/* Floating Rest Timer Dock */}
      <RestTimerDock
        timer={restTimer}
        justFinished={restJustFinished}
        onAdjust={handleAdjustRest}
        onSetDuration={handleSetRestDuration}
        onSkip={handleSkipRest}
        onDismissFinished={() => setRestJustFinished(false)}
      />

      {/* Bottom Tab Bar */}
      <nav
        className="fixed bottom-0 left-0 right-0 z-30 border-t border-[#272B36] bg-[#0B0C0F]/95 backdrop-blur-xl"
        style={{ paddingBottom: 'env(safe-area-inset-bottom, 0px)' }}
      >
        <div className="mx-auto grid max-w-lg grid-cols-4 px-2 py-1.5">
          {[
            { id: 'train' as const, label: 'Entrenar', icon: Dumbbell, dot: Boolean(activeWorkout) },
            { id: 'exercises' as const, label: 'Ejercicios', icon: BookOpen, dot: false },
            { id: 'history' as const, label: 'Historial', icon: BarChart3, dot: false },
            { id: 'settings' as const, label: 'Ajustes', icon: Settings, dot: false },
          ].map((tab) => {
            const Icon = tab.icon;
            const isActive = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveTab(tab.id)}
                className={`relative flex min-h-[50px] flex-col items-center justify-center gap-0.5 rounded-xl transition-colors ${
                  isActive ? 'text-[#F5A623]' : 'text-[#6B7280]'
                }`}
              >
                <div className="relative">
                  <Icon className="h-5 w-5" />
                  {tab.dot && (
                    <span className="absolute -right-1 -top-1 h-2 w-2 rounded-full bg-[#22C55E]" />
                  )}
                </div>
                <span className="text-[10px] font-semibold">{tab.label}</span>
              </button>
            );
          })}
        </div>
      </nav>

      {/* Modals */}
      <ExerciseDetailModal
        exercise={detailExercise}
        history={sessions}
        unit={settings.unit}
        onClose={() => setDetailExercise(null)}
      />

      {showFinishModal && activeWorkout && (
        <FinishWorkoutModal
          session={activeWorkout}
          unit={settings.unit}
          hasRoutineTemplate={Boolean(activeWorkout.routineId)}
          onClose={() => setShowFinishModal(false)}
          onConfirmFinish={(notes, update) => void handleConfirmFinish(notes, update)}
        />
      )}
    </div>
  );
}
