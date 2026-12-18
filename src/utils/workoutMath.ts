import type {
  Exercise,
  LoggedExercise,
  LoggedSession,
  LoggedSet,
  MuscleId,
  UnitPref,
} from '../types/gym';
import { calcEstimated1RM } from './calculators';

export const KG_TO_LB = 2.2046226218;

export function toDisplayWeight(kg: number, units: UnitPref): number {
  if (units === 'kg') return Math.round(kg * 10) / 10;
  return Math.round(kg * KG_TO_LB * 10) / 10;
}

export function fromDisplayWeight(val: number, units: UnitPref): number {
  if (units === 'kg') return val;
  return Math.round((val / KG_TO_LB) * 100) / 100;
}

export function formatWeight(kg: number, units: UnitPref): string {
  const v = toDisplayWeight(kg, units);
  return `${Number.isInteger(v) ? v : v.toFixed(1)} ${units}`;
}

export function formatDuration(sec: number): string {
  const s = Math.max(0, Math.floor(sec));
  const h = Math.floor(s / 3600);
  const m = Math.floor((s % 3600) / 60);
  const r = s % 60;
  if (h > 0) return `${h}:${String(m).padStart(2, '0')}:${String(r).padStart(2, '0')}`;
  return `${m}:${String(r).padStart(2, '0')}`;
}

export function isoDay(d: Date): string {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

export function setVolumeKg(set: LoggedSet): number {
  if (set.kind === 'warmup' || !set.done) return 0;
  if (set.reps <= 0 || set.weight <= 0) return 0;
  return set.reps * set.weight;
}

export function exerciseVolumeKg(ex: LoggedExercise): number {
  return ex.sets.reduce((acc, s) => acc + setVolumeKg(s), 0);
}

export function sessionVolumeKg(session: LoggedSession): number {
  return session.exercises.reduce((acc, ex) => acc + exerciseVolumeKg(ex), 0);
}

export function sessionWorkingSets(session: LoggedSession): number {
  return session.exercises.reduce(
    (acc, ex) => acc + ex.sets.filter((s) => s.done && s.kind !== 'warmup').length,
    0
  );
}

export const ALL_MUSCLES: MuscleId[] = [
  'chest',
  'shoulders',
  'biceps',
  'abdomen',
  'obliques',
  'quads',
  'forearm',
  'trapezius',
  'back',
  'lowerback',
  'triceps',
  'glutes',
  'hamstrings',
  'calves',
];

export function muscleHeatFromSessions(
  sessions: LoggedSession[],
  exerciseCatalog: Exercise[],
  withinDays = 30,
  now = new Date()
): Record<string, number> {
  const cutoff = now.getTime() - withinDays * 86400_000;
  const exMap = new Map(exerciseCatalog.map((e) => [e.id, e]));
  const counts: Record<string, number> = {};

  for (const s of sessions) {
    const t = new Date(s.date).getTime();
    if (t < cutoff) continue;
    for (const ex of s.exercises) {
      const working = ex.sets.filter((st) => st.done && st.kind !== 'warmup').length;
      if (working === 0) continue;
      const meta = exMap.get(ex.id);
      const primary = meta?.primary || ex.primary;
      if (primary) counts[primary] = (counts[primary] || 0) + working;
      for (const sec of meta?.secondary || []) {
        counts[sec] = (counts[sec] || 0) + working * 0.45;
      }
    }
  }
  return counts;
}

export interface PersonalRecordItem {
  exerciseId: string;
  name: string;
  primary: string;
  bestWeightKg: number;
  bestReps: number;
  best1RmKg: number;
  date: string;
}

export function computePersonalRecords(sessions: LoggedSession[]): PersonalRecordItem[] {
  const byEx = new Map<string, PersonalRecordItem>();
  for (const session of sessions) {
    for (const ex of session.exercises) {
      for (const s of ex.sets) {
        if (!s.done || s.kind === 'warmup') continue;
        const e1rm = calcEstimated1RM(s.weight, s.reps, s.rpe);
        const cur = byEx.get(ex.id);
        if (!cur || e1rm > cur.best1RmKg || (e1rm === cur.best1RmKg && s.weight > cur.bestWeightKg)) {
          byEx.set(ex.id, {
            exerciseId: ex.id,
            name: ex.name,
            primary: ex.primary,
            bestWeightKg: Math.max(cur?.bestWeightKg ?? 0, s.weight),
            bestReps: s.weight >= (cur?.bestWeightKg ?? 0) ? s.reps : (cur?.bestReps ?? s.reps),
            best1RmKg: Math.max(cur?.best1RmKg ?? 0, e1rm),
            date: session.date,
          });
        }
      }
    }
  }
  return [...byEx.values()].sort((a, b) => b.best1RmKg - a.best1RmKg);
}

export function detectNewPrsInSession(
  candidate: LoggedSession,
  priorSessions: LoggedSession[]
): { exerciseName: string; kind: '1rm' | 'weight'; valueKg: number }[] {
  const prior = new Map<string, { weight: number; e1rm: number }>();
  for (const s of priorSessions) {
    for (const ex of s.exercises) {
      const prev = prior.get(ex.id) ?? { weight: 0, e1rm: 0 };
      for (const st of ex.sets) {
        if (!st.done || st.kind === 'warmup') continue;
        prev.weight = Math.max(prev.weight, st.weight);
        prev.e1rm = Math.max(prev.e1rm, calcEstimated1RM(st.weight, st.reps, st.rpe));
      }
      prior.set(ex.id, prev);
    }
  }

  const hits: { exerciseName: string; kind: '1rm' | 'weight'; valueKg: number }[] = [];
  for (const ex of candidate.exercises) {
    const prev = prior.get(ex.id) ?? { weight: 0, e1rm: 0 };
    let maxW = 0;
    let maxE1 = 0;
    for (const st of ex.sets) {
      if (!st.done || st.kind === 'warmup') continue;
      maxW = Math.max(maxW, st.weight);
      maxE1 = Math.max(maxE1, calcEstimated1RM(st.weight, st.reps, st.rpe));
    }
    if (maxW > prev.weight && maxW > 0) {
      hits.push({ exerciseName: ex.name, kind: 'weight', valueKg: maxW });
    } else if (maxE1 > prev.e1rm && maxE1 > 0) {
      hits.push({ exerciseName: ex.name, kind: '1rm', valueKg: maxE1 });
    }
  }
  return hits;
}

export function calculateWeekStreak(
  sessions: LoggedSession[],
  daysOff: Record<string, string>,
  now = new Date()
): number {
  const trainedDays = new Set(sessions.map((s) => isoDay(new Date(s.date))));
  let streak = 0;
  const cursor = new Date(now.getFullYear(), now.getMonth(), now.getDate());

  // If today has no session yet, check starting from yesterday so active streak doesn't break mid-day
  if (!trainedDays.has(isoDay(cursor)) && !daysOff[isoDay(cursor)]) {
    cursor.setDate(cursor.getDate() - 1);
  }

  for (let i = 0; i < 365; i++) {
    const key = isoDay(cursor);
    if (trainedDays.has(key) || daysOff[key]) {
      if (trainedDays.has(key)) streak++;
      cursor.setDate(cursor.getDate() - 1);
    } else {
      break;
    }
  }
  return streak;
}

export function workoutsThisWeek(sessions: LoggedSession[], now = new Date()): number {
  const day = now.getDay(); // 0=Sun..6=Sat
  const diffToMon = (day + 6) % 7;
  const monday = new Date(now.getFullYear(), now.getMonth(), now.getDate() - diffToMon);
  const mondayMs = monday.getTime();
  return sessions.filter((s) => new Date(s.date).getTime() >= mondayMs).length;
}

export function pickSessionForMuscles(
  selectedMuscles: string[],
  catalog: Exercise[],
  allowedEquipment?: string[],
  maxCount = 6
): Exercise[] {
  if (selectedMuscles.length === 0) return [];
  const equipSet = allowedEquipment && allowedEquipment.length > 0 ? new Set(allowedEquipment) : null;
  const pool = catalog.filter(
    (e) =>
      selectedMuscles.includes(e.primary) &&
      (!equipSet || equipSet.has(e.equipment) || e.equipment === 'Bodyweight')
  );

  const picked: Exercise[] = [];
  const usedIds = new Set<string>();
  const perMuscle = Math.max(1, Math.ceil(maxCount / selectedMuscles.length));

  for (const m of selectedMuscles) {
    const candidates = pool.filter((e) => e.primary === m && !usedIds.has(e.id));
    // Prefer exercises with art animations first
    candidates.sort((a, b) => (b.art ? 1 : 0) - (a.art ? 1 : 0));
    for (const c of candidates.slice(0, perMuscle)) {
      if (picked.length < maxCount) {
        picked.push(c);
        usedIds.add(c.id);
      }
    }
  }
  return picked;
}

export interface AwardStatus {
  id: string;
  tier: 'bronze' | 'silver' | 'gold';
  unlocked: boolean;
  progress: number; // 0..1
  current: number;
  target: number;
}

export function evaluateAwards(sessions: LoggedSession[], routinesCount: number, foodLogsCount: number): {
  level: number;
  xp: number;
  nextLevelXp: number;
  awards: AwardStatus[];
} {
  const workouts = sessions.length;
  const totalVolKg = sessions.reduce((acc, s) => acc + sessionVolumeKg(s), 0);
  const totalSets = sessions.reduce((acc, s) => acc + sessionWorkingSets(s), 0);
  const totalHours = sessions.reduce((acc, s) => acc + s.durationSec, 0) / 3600;
  const prs = computePersonalRecords(sessions).length;

  const mk = (id: string, tier: 'bronze' | 'silver' | 'gold', current: number, target: number): AwardStatus => ({
    id,
    tier,
    unlocked: current >= target,
    progress: Math.min(1, current / Math.max(1, target)),
    current: Math.round(current),
    target,
  });

  const awards: AwardStatus[] = [
    mk('first_workout', 'bronze', workouts, 1),
    mk('first_routine', 'bronze', routinesCount, 1),
    mk('first_pr', 'bronze', prs, 1),
    mk('workouts_10', 'bronze', workouts, 10),
    mk('workouts_50', 'silver', workouts, 50),
    mk('workouts_100', 'gold', workouts, 100),
    mk('tonne_1', 'bronze', totalVolKg / 1000, 1),
    mk('tonnes_10', 'silver', totalVolKg / 1000, 10),
    mk('tonnes_100', 'gold', totalVolKg / 1000, 100),
    mk('sets_100', 'bronze', totalSets, 100),
    mk('sets_1000', 'gold', totalSets, 1000),
    mk('hours_10', 'bronze', totalHours, 10),
    mk('hours_50', 'silver', totalHours, 50),
    mk('food_1', 'bronze', foodLogsCount, 1),
    mk('food_30', 'silver', foodLogsCount, 30),
  ];

  const xp = workouts * 120 + totalSets * 8 + prs * 45 + awards.filter((a) => a.unlocked).length * 100;
  const level = Math.max(1, Math.floor(Math.sqrt(xp / 180)) + 1);
  const nextLevelXp = level * level * 180;

  return { level, xp, nextLevelXp, awards };
}
