import React, { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import catalogJson from '../data/exercises.json';
import type {
  ActiveSessionState,
  AppSettings,
  AppState,
  BodyMeasureEntry,
  BodyweightEntry,
  Exercise,
  GymNote,
  GymPlace,
  LoggedExercise,
  LoggedFoodEntry,
  LoggedSession,
  LoggedSet,
  NavTab,
  NutritionGoals,
  ProgramTemplate,
  Routine,
} from '../types/gym';
import { createEmptyState, createSeedState } from '../utils/seedData';
import {
  normalizeSupersetGroups,
  routineItemsToGroups,
  shouldStartRestForSetToggle,
} from '../utils/superset';
import { detectNewPrsInSession, isoDay } from '../utils/workoutMath';

const STORAGE_KEY = 'gymmane_pwa_v1';
const BASE_EXERCISES = catalogJson as Exercise[];

function loadInitialState(): AppState {
  const autostart =
    typeof window !== 'undefined' &&
    new URLSearchParams(window.location.search).get('autostart') === '1';

  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as Partial<AppState>;
      const seed = createSeedState(true);
      const merged: AppState = {
        ...seed,
        ...parsed,
        settings: { ...seed.settings, ...(parsed.settings ?? {}) },
        nutritionGoals: { ...seed.nutritionGoals, ...(parsed.nutritionGoals ?? {}) },
      };
      if (autostart) {
        merged.settings.onboarded = true;
      }
      return merged;
    }
  } catch {
    // Fallback to seed state
  }
  return createSeedState(autostart);
}

function playRestChime(soundOn: boolean) {
  if (!soundOn || typeof window === 'undefined') return;
  try {
    const audio = new Audio(`${import.meta.env.BASE_URL}audio/rest_over.wav`);
    audio.volume = 0.7;
    audio.play().catch(() => {
      // Fallback Web Audio chime
      try {
        const Ctx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
        const ctx = new Ctx();
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(660, ctx.currentTime);
        osc.frequency.exponentialRampToValueAtTime(880, ctx.currentTime + 0.16);
        gain.gain.setValueAtTime(0.18, ctx.currentTime);
        gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.4);
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start();
        osc.stop(ctx.currentTime + 0.42);
      } catch {
        // Ignore audio restrictions
      }
    });
  } catch {
    // Ignore
  }
}

export interface LastRecap {
  session: LoggedSession;
  newPrs: { exerciseName: string; kind: '1rm' | 'weight'; valueKg: number }[];
}

interface RestTimerState {
  remainingSec: number;
  totalSec: number;
  running: boolean;
}

interface GymContextValue {
  state: AppState;
  tab: NavTab;
  setTab: (t: NavTab) => void;
  allExercises: Exercise[];
  getExerciseName: (ex: Pick<Exercise, 'id' | 'name'> & { namePt?: string }) => string;
  getExerciseSteps: (ex: Exercise) => string[];
  restTimer: RestTimerState;
  startRest: (sec?: number) => void;
  adjustRest: (deltaSec: number) => void;
  skipRest: () => void;
  lastRecap: LastRecap | null;
  dismissRecap: () => void;
  completeOnboarding: (opts: {
    name: string;
    units: 'kg' | 'lb';
    lang: 'pt' | 'en' | 'es';
    bodySex: 'male' | 'female';
    weeklyGoal: number;
    loadDemo: boolean;
  }) => void;
  updateSettings: (patch: Partial<AppSettings>) => void;
  startWorkoutFromExercises: (name: string, exercises: Exercise[], routineId?: string) => void;
  startWorkoutFromRoutine: (routine: Routine) => void;
  updateActiveSession: (updater: (cur: ActiveSessionState) => ActiveSessionState) => void;
  toggleSetDone: (exerciseIdx: number, setIdx: number) => void;
  finishActiveSession: (energy?: number, note?: string) => void;
  discardActiveSession: () => void;
  deleteSession: (sessionId: string) => void;
  toggleDayOff: (dateStr: string, reason?: string) => void;
  toggleFavorite: (exerciseId: string) => void;
  addCustomExercise: (ex: Omit<Exercise, 'id' | 'custom'>) => Exercise;
  saveRoutine: (routine: Routine) => void;
  deleteRoutine: (id: string) => void;
  setWeekdayRoutine: (weekday: number, routineId: string) => void;
  importProgramTemplate: (tpl: ProgramTemplate) => void;
  addFoodEntry: (entry: Omit<LoggedFoodEntry, 'id'>) => void;
  removeFoodEntry: (id: string) => void;
  addWater: (dateStr: string, ml: number) => void;
  updateNutritionGoals: (goals: Partial<NutritionGoals>) => void;
  addBodyweight: (weightKg: number, dateStr?: string) => void;
  addBodyMeasure: (key: string, value: number, dateStr?: string) => void;
  saveNote: (note: Omit<GymNote, 'id'> & { id?: string }) => void;
  deleteNote: (id: string) => void;
  savePlace: (place: GymPlace) => void;
  deletePlace: (id: string) => void;
  exportBackupJson: () => string;
  exportWorkoutsCsv: () => string;
  importBackupJson: (raw: string) => boolean;
  resetAllData: () => void;
  loadDemoData: () => void;
}

const GymContext = createContext<GymContextValue | null>(null);

export const GymProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [state, setState] = useState<AppState>(() => loadInitialState());
  const [tab, setTab] = useState<NavTab>('home');
  const [lastRecap, setLastRecap] = useState<LastRecap | null>(null);
  const [restTimer, setRestTimer] = useState<RestTimerState>({
    remainingSec: 0,
    totalSec: 90,
    running: false,
  });

  // Persist to localStorage
  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch {
      // Storage quota safeguard
    }
  }, [state]);

  // Apply theme classes & theme-color meta tag
  useEffect(() => {
    const root = document.documentElement;
    root.lang = state.settings.lang === 'pt' ? 'pt-BR' : state.settings.lang;
    if (state.settings.theme === 'light') {
      root.classList.remove('dark', 'amoled');
    } else if (state.settings.theme === 'amoled') {
      root.classList.add('dark', 'amoled');
    } else {
      root.classList.add('dark');
      root.classList.remove('amoled');
    }
    const metaTheme = document.querySelector('meta[name="theme-color"]');
    if (metaTheme) {
      metaTheme.setAttribute(
        'content',
        state.settings.theme === 'light' ? '#F7F4F0' : state.settings.theme === 'amoled' ? '#000000' : '#0A0A0A'
      );
    }
  }, [state.settings.theme, state.settings.lang]);

  // Rest timer countdown
  const soundRef = useRef(state.settings.soundOn);
  soundRef.current = state.settings.soundOn;

  useEffect(() => {
    if (!restTimer.running) return;
    const id = window.setInterval(() => {
      setRestTimer((prev) => {
        if (!prev.running) return prev;
        if (prev.remainingSec <= 1) {
          playRestChime(soundRef.current);
          return { ...prev, remainingSec: 0, running: false };
        }
        return { ...prev, remainingSec: prev.remainingSec - 1 };
      });
    }, 1000);
    return () => window.clearInterval(id);
  }, [restTimer.running]);

  const allExercises = useMemo(
    () => [...state.customExercises, ...BASE_EXERCISES],
    [state.customExercises]
  );

  const getExerciseName = useCallback(
    (ex: Pick<Exercise, 'id' | 'name'> & { namePt?: string }) => {
      if (state.settings.lang === 'pt' && ex.namePt) return ex.namePt;
      const found = allExercises.find((e) => e.id === ex.id);
      if (found) {
        return state.settings.lang === 'pt' ? found.namePt || found.name : found.name;
      }
      return ex.name;
    },
    [allExercises, state.settings.lang]
  );

  const getExerciseSteps = useCallback(
    (ex: Exercise) => {
      if (state.settings.lang === 'pt' && ex.stepsPt && ex.stepsPt.length > 0) {
        return ex.stepsPt;
      }
      return ex.steps;
    },
    [state.settings.lang]
  );

  const startRest = useCallback(
    (sec?: number) => {
      const target = Math.max(10, sec ?? state.settings.defaultRestSec);
      setRestTimer({ remainingSec: target, totalSec: target, running: true });
    },
    [state.settings.defaultRestSec]
  );

  const adjustRest = useCallback((deltaSec: number) => {
    setRestTimer((prev) => {
      const next = Math.max(0, prev.remainingSec + deltaSec);
      return {
        remainingSec: next,
        totalSec: Math.max(prev.totalSec, next),
        running: next > 0,
      };
    });
  }, []);

  const skipRest = useCallback(() => {
    setRestTimer((prev) => ({ ...prev, remainingSec: 0, running: false }));
  }, []);

  const completeOnboarding: GymContextValue['completeOnboarding'] = useCallback((opts) => {
    setState((prev) => {
      const base = opts.loadDemo ? createSeedState(true) : createEmptyState(opts.name);
      return {
        ...base,
        settings: {
          ...prev.settings,
          ...base.settings,
          name: opts.name.trim() || 'Atleta',
          units: opts.units,
          lang: opts.lang,
          bodySex: opts.bodySex,
          weeklyGoal: opts.weeklyGoal,
          onboarded: true,
        },
      };
    });
    setTab('home');
  }, []);

  const updateSettings = useCallback((patch: Partial<AppSettings>) => {
    setState((prev) => ({
      ...prev,
      settings: { ...prev.settings, ...patch },
    }));
  }, []);

  const buildInitialSets = useCallback(
    (exerciseId: string, count = 3, defaultReps = 10): LoggedSet[] => {
      // Find last performed weight & reps for this exercise
      let lastWeight = 20;
      let lastReps = defaultReps;
      for (const s of state.sessions) {
        const match = s.exercises.find((e) => e.id === exerciseId);
        if (match && match.sets.length > 0) {
          const working = match.sets.filter((st) => st.kind !== 'warmup');
          const ref = working[working.length - 1] ?? match.sets[match.sets.length - 1];
          lastWeight = ref.weight;
          lastReps = ref.reps;
          break;
        }
      }
      return Array.from({ length: count }, (_, idx) => ({
        id: `${exerciseId}-${Date.now()}-${idx}`,
        reps: lastReps,
        weight: lastWeight,
        kind: 'normal',
        done: false,
      }));
    },
    [state.sessions]
  );

  const startWorkoutFromExercises = useCallback(
    (name: string, exercises: Exercise[], routineId?: string) => {
      const mapped: LoggedExercise[] = exercises.map((ex) => ({
        id: ex.id,
        name: state.settings.lang === 'pt' ? ex.namePt || ex.name : ex.name,
        primary: ex.primary,
        sets: buildInitialSets(ex.id, 3, 10),
        restSec: state.settings.defaultRestSec,
      }));
      setState((prev) => ({
        ...prev,
        activeSession: {
          startedAt: Date.now(),
          pausedTotalMs: 0,
          name,
          routineId,
          exercises: mapped,
          locked: false,
          deload: false,
        },
      }));
      setTab('session');
    },
    [buildInitialSets, state.settings.defaultRestSec, state.settings.lang]
  );

  const startWorkoutFromRoutine = useCallback(
    (routine: Routine) => {
      const exMap = new Map(allExercises.map((e) => [e.id, e]));
      const resolved = routine.items
        .map((item) => {
          const meta = exMap.get(item.exerciseId);
          return meta ? { item, meta } : null;
        })
        .filter((x): x is NonNullable<typeof x> => x !== null);

      const groups = routineItemsToGroups(resolved.map((r) => r.item));
      const mapped: LoggedExercise[] = normalizeSupersetGroups(
        resolved.map(({ item, meta }, idx) => ({
          id: meta.id,
          name: state.settings.lang === 'pt' ? meta.namePt || meta.name : meta.name,
          primary: meta.primary,
          sets: buildInitialSets(meta.id, item.sets, item.reps ?? 10),
          restSec: item.restSec ?? state.settings.defaultRestSec,
          supersetGroup: groups[idx],
        }))
      );

      setState((prev) => ({
        ...prev,
        activeSession: {
          startedAt: Date.now(),
          pausedTotalMs: 0,
          name: routine.name,
          routineId: routine.id,
          exercises: mapped,
          locked: false,
          deload: false,
        },
      }));
      setTab('session');
    },
    [allExercises, buildInitialSets, state.settings.defaultRestSec, state.settings.lang]
  );

  const updateActiveSession = useCallback(
    (updater: (cur: ActiveSessionState) => ActiveSessionState) => {
      setState((prev) => {
        if (!prev.activeSession) return prev;
        return { ...prev, activeSession: updater(prev.activeSession) };
      });
    },
    []
  );

  const toggleSetDone = useCallback(
    (exerciseIdx: number, setIdx: number) => {
      let restToStart: number | undefined;
      setState((prev) => {
        if (!prev.activeSession) return prev;
        const decision = shouldStartRestForSetToggle(
          prev.activeSession.exercises,
          exerciseIdx,
          setIdx,
          prev.settings.defaultRestSec
        );
        restToStart = decision.startRest ? decision.restSec : undefined;

        const nextExs = prev.activeSession.exercises.map((ex, ei) => {
          if (ei !== exerciseIdx) return ex;
          const nextSets = ex.sets.map((s, si) =>
            si !== setIdx ? s : { ...s, done: !s.done }
          );
          return { ...ex, sets: nextSets };
        });
        return {
          ...prev,
          activeSession: { ...prev.activeSession, exercises: nextExs },
        };
      });
      if (restToStart !== undefined) {
        startRest(restToStart);
      }
    },
    [startRest]
  );

  const finishActiveSession = useCallback(
    (energy = 4, note = '') => {
      setState((prev) => {
        const active = prev.activeSession;
        if (!active) return prev;
        const now = Date.now();
        const elapsedMs = Math.max(
          60_000,
          (active.pausedAt ?? now) - active.startedAt - active.pausedTotalMs
        );
        const anyChecked = active.exercises.some((ex) => ex.sets.some((s) => s.done));
        const filteredExercises = normalizeSupersetGroups(
          active.exercises
            .map((ex) => ({
              ...ex,
              sets: ex.sets
                .filter((s) => (anyChecked ? s.done : s.weight > 0 || s.reps > 0))
                .map((s) => ({ ...s, done: true })),
            }))
            .filter((ex) => ex.sets.length > 0)
        );

        const completed: LoggedSession = {
          id: `ses_${now}`,
          date: new Date(now).toISOString(),
          durationSec: Math.round(elapsedMs / 1000),
          exercises: filteredExercises,
          routineId: active.routineId,
          name: active.name,
          energy,
          deload: active.deload,
          note: note.trim() || undefined,
        };

        const newPrs = detectNewPrsInSession(completed, prev.sessions);
        setLastRecap({ session: completed, newPrs });

        const nextRoutines = active.routineId
          ? prev.routines.map((r) =>
              r.id === active.routineId ? { ...r, lastDone: completed.date } : r
            )
          : prev.routines;

        return {
          ...prev,
          sessions: [completed, ...prev.sessions],
          routines: nextRoutines,
          activeSession: null,
        };
      });
      skipRest();
      setTab('home');
    },
    [skipRest]
  );

  const discardActiveSession = useCallback(() => {
    setState((prev) => ({ ...prev, activeSession: null }));
    skipRest();
    setTab('home');
  }, [skipRest]);

  const deleteSession = useCallback((sessionId: string) => {
    setState((prev) => ({
      ...prev,
      sessions: prev.sessions.filter((s) => s.id !== sessionId),
    }));
  }, []);

  const toggleDayOff = useCallback((dateStr: string, reason = 'Dia de descanso') => {
    setState((prev) => {
      const next = { ...prev.daysOff };
      if (next[dateStr]) {
        delete next[dateStr];
      } else {
        next[dateStr] = reason;
      }
      return { ...prev, daysOff: next };
    });
  }, []);

  const toggleFavorite = useCallback((exerciseId: string) => {
    setState((prev) => {
      const exists = prev.favorites.includes(exerciseId);
      return {
        ...prev,
        favorites: exists
          ? prev.favorites.filter((id) => id !== exerciseId)
          : [...prev.favorites, exerciseId],
      };
    });
  }, []);

  const addCustomExercise = useCallback((ex: Omit<Exercise, 'id' | 'custom'>) => {
    const created: Exercise = {
      ...ex,
      id: `custom_${Date.now()}`,
      custom: true,
    };
    setState((prev) => ({
      ...prev,
      customExercises: [created, ...prev.customExercises],
    }));
    return created;
  }, []);

  const saveRoutine = useCallback((routine: Routine) => {
    setState((prev) => {
      const exists = prev.routines.some((r) => r.id === routine.id);
      return {
        ...prev,
        routines: exists
          ? prev.routines.map((r) => (r.id === routine.id ? routine : r))
          : [routine, ...prev.routines],
      };
    });
  }, []);

  const deleteRoutine = useCallback((id: string) => {
    setState((prev) => {
      const nextPlan = { ...prev.weeklyPlan };
      for (const [k, v] of Object.entries(nextPlan)) {
        if (v === id) delete nextPlan[Number(k)];
      }
      return {
        ...prev,
        routines: prev.routines.filter((r) => r.id !== id),
        weeklyPlan: nextPlan,
      };
    });
  }, []);

  const setWeekdayRoutine = useCallback((weekday: number, routineId: string) => {
    setState((prev) => {
      const next = { ...prev.weeklyPlan };
      if (!routineId) {
        delete next[weekday];
      } else {
        next[weekday] = routineId;
      }
      return { ...prev, weeklyPlan: next };
    });
  }, []);

  const importProgramTemplate = useCallback(
    (tpl: ProgramTemplate) => {
      const lowerMap = new Map(allExercises.map((e) => [e.name.toLowerCase(), e]));
      const created: Routine[] = tpl.days.map((day, idx) => {
        const items = day.exercises
          .map((item) => {
            const q = item.name.toLowerCase();
            let match = lowerMap.get(q);
            if (!match) {
              match = allExercises.find(
                (e) =>
                  e.name.toLowerCase().includes(q) ||
                  q.includes(e.name.toLowerCase()) ||
                  e.id === item.name
              );
            }
            if (!match) return null;
            return {
              exerciseId: match.id,
              sets: item.sets,
              reps: item.reps ?? 10,
              restSec: item.rest ?? state.settings.defaultRestSec,
              superset: item.superset,
              note: item.note,
            };
          })
          .filter((x): x is NonNullable<typeof x> => x !== null);

        return {
          id: `tpl_${tpl.id}_${idx}_${Date.now()}`,
          name: `${tpl.name} · ${day.name}`,
          folder: tpl.name,
          items,
        };
      });

      setState((prev) => ({
        ...prev,
        routines: [...created.filter((r) => r.items.length > 0), ...prev.routines],
      }));
    },
    [allExercises, state.settings.defaultRestSec]
  );

  const addFoodEntry = useCallback((entry: Omit<LoggedFoodEntry, 'id'>) => {
    const item: LoggedFoodEntry = { ...entry, id: `food_${Date.now()}_${Math.random().toString(36).slice(2, 6)}` };
    setState((prev) => ({
      ...prev,
      foodLog: [item, ...prev.foodLog],
    }));
  }, []);

  const removeFoodEntry = useCallback((id: string) => {
    setState((prev) => ({
      ...prev,
      foodLog: prev.foodLog.filter((f) => f.id !== id),
    }));
  }, []);

  const addWater = useCallback((dateStr: string, ml: number) => {
    setState((prev) => ({
      ...prev,
      waterLog: {
        ...prev.waterLog,
        [dateStr]: Math.max(0, (prev.waterLog[dateStr] ?? 0) + ml),
      },
    }));
  }, []);

  const updateNutritionGoals = useCallback((goals: Partial<NutritionGoals>) => {
    setState((prev) => ({
      ...prev,
      nutritionGoals: { ...prev.nutritionGoals, ...goals },
    }));
  }, []);

  const addBodyweight = useCallback((weightKg: number, dateStr = isoDay(new Date())) => {
    const entry: BodyweightEntry = {
      id: `bw_${Date.now()}`,
      date: dateStr,
      weightKg: Math.round(weightKg * 10) / 10,
    };
    setState((prev) => ({
      ...prev,
      bodyweight: [...prev.bodyweight.filter((b) => b.date !== dateStr), entry].sort((a, b) =>
        a.date.localeCompare(b.date)
      ),
    }));
  }, []);

  const addBodyMeasure = useCallback((key: string, value: number, dateStr = isoDay(new Date())) => {
    const entry: BodyMeasureEntry = {
      id: `ms_${Date.now()}_${key}`,
      date: dateStr,
      key,
      value: Math.round(value * 10) / 10,
    };
    setState((prev) => ({
      ...prev,
      measures: [...prev.measures, entry].sort((a, b) => a.date.localeCompare(b.date)),
    }));
  }, []);

  const saveNote = useCallback((note: Omit<GymNote, 'id'> & { id?: string }) => {
    setState((prev) => {
      if (note.id) {
        return {
          ...prev,
          notes: prev.notes.map((n) => (n.id === note.id ? { ...(note as GymNote) } : n)),
        };
      }
      const created: GymNote = { ...note, id: `note_${Date.now()}` };
      return { ...prev, notes: [created, ...prev.notes] };
    });
  }, []);

  const deleteNote = useCallback((id: string) => {
    setState((prev) => ({
      ...prev,
      notes: prev.notes.filter((n) => n.id !== id),
    }));
  }, []);

  const savePlace = useCallback((place: GymPlace) => {
    setState((prev) => {
      const exists = prev.places.some((p) => p.id === place.id);
      return {
        ...prev,
        places: exists
          ? prev.places.map((p) => (p.id === place.id ? place : p))
          : [...prev.places, place],
      };
    });
  }, []);

  const deletePlace = useCallback((id: string) => {
    setState((prev) => ({
      ...prev,
      places: prev.places.filter((p) => p.id !== id),
      settings: {
        ...prev.settings,
        activePlaceId: prev.settings.activePlaceId === id ? prev.places[0]?.id ?? 'commercial' : prev.settings.activePlaceId,
      },
    }));
  }, []);

  const exportBackupJson = useCallback(() => JSON.stringify(state, null, 2), [state]);

  const exportWorkoutsCsv = useCallback(() => {
    const rows = [['Date', 'Session', 'DurationSec', 'Exercise', 'SetIndex', 'Kind', 'Reps', 'WeightKg', 'RPE']];
    for (const s of state.sessions) {
      for (const ex of s.exercises) {
        ex.sets.forEach((st, idx) => {
          rows.push([
            s.date,
            `"${s.name.replace(/"/g, '""')}"`,
            String(s.durationSec),
            `"${ex.name.replace(/"/g, '""')}"`,
            String(idx + 1),
            st.kind,
            String(st.reps),
            String(st.weight),
            st.rpe != null ? String(st.rpe) : '',
          ]);
        });
      }
    }
    return rows.map((r) => r.join(',')).join('\n');
  }, [state.sessions]);

  const importBackupJson = useCallback((raw: string) => {
    try {
      const parsed = JSON.parse(raw) as Partial<AppState>;
      if (!parsed || typeof parsed !== 'object' || !parsed.settings) return false;
      const seed = createSeedState(true);
      setState({
        ...seed,
        ...parsed,
        settings: { ...seed.settings, ...parsed.settings, onboarded: true },
      });
      return true;
    } catch {
      return false;
    }
  }, []);

  const resetAllData = useCallback(() => {
    setState(createEmptyState(state.settings.name));
    setTab('home');
  }, [state.settings.name]);

  const loadDemoData = useCallback(() => {
    setState(createSeedState(true));
    setTab('home');
  }, []);

  return (
    <GymContext.Provider
      value={{
        state,
        tab,
        setTab,
        allExercises,
        getExerciseName,
        getExerciseSteps,
        restTimer,
        startRest,
        adjustRest,
        skipRest,
        lastRecap,
        dismissRecap: () => setLastRecap(null),
        completeOnboarding,
        updateSettings,
        startWorkoutFromExercises,
        startWorkoutFromRoutine,
        updateActiveSession,
        toggleSetDone,
        finishActiveSession,
        discardActiveSession,
        deleteSession,
        toggleDayOff,
        toggleFavorite,
        addCustomExercise,
        saveRoutine,
        deleteRoutine,
        setWeekdayRoutine,
        importProgramTemplate,
        addFoodEntry,
        removeFoodEntry,
        addWater,
        updateNutritionGoals,
        addBodyweight,
        addBodyMeasure,
        saveNote,
        deleteNote,
        savePlace,
        deletePlace,
        exportBackupJson,
        exportWorkoutsCsv,
        importBackupJson,
        resetAllData,
        loadDemoData,
      }}
    >
      {children}
    </GymContext.Provider>
  );
};

export function useGym() {
  const ctx = useContext(GymContext);
  if (!ctx) throw new Error('useGym must be used inside GymProvider');
  return ctx;
}
