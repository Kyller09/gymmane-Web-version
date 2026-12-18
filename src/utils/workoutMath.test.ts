import test from 'node:test';
import assert from 'node:assert/strict';
import type { Exercise, LoggedSession } from '../types/gym';
import {
  calculateWeekStreak,
  computePersonalRecords,
  detectNewPrsInSession,
  evaluateAwards,
  muscleHeatFromSessions,
  pickSessionForMuscles,
  sessionVolumeKg,
  sessionWorkingSets,
} from './workoutMath';

const sampleCatalog: Exercise[] = [
  {
    id: 'bench',
    name: 'Barbell Bench Press',
    namePt: 'Supino reto com barra',
    primary: 'chest',
    secondary: ['triceps'],
    equipment: 'Barbell',
    difficulty: 'Intermediate',
    art: 'bench-press',
    steps: [],
    stepsPt: [],
  },
  {
    id: 'squat',
    name: 'Barbell Squat',
    namePt: 'Agachamento livre',
    primary: 'quads',
    secondary: ['glutes'],
    equipment: 'Barbell',
    difficulty: 'Intermediate',
    art: 'squat',
    steps: [],
    stepsPt: [],
  },
];

const sessions: LoggedSession[] = [
  {
    id: 's1',
    date: '2026-12-16T10:00:00.000Z',
    durationSec: 2700,
    name: 'Push Day',
    exercises: [
      {
        id: 'bench',
        name: 'Supino reto com barra',
        primary: 'chest',
        sets: [
          { id: '1', reps: 10, weight: 40, kind: 'warmup', done: true },
          { id: '2', reps: 8, weight: 80, kind: 'normal', rpe: 8, done: true },
          { id: '3', reps: 8, weight: 80, kind: 'normal', rpe: 9, done: true },
        ],
      },
    ],
  },
  {
    id: 's2',
    date: '2026-12-17T10:00:00.000Z',
    durationSec: 3000,
    name: 'Leg Day',
    exercises: [
      {
        id: 'squat',
        name: 'Agachamento livre',
        primary: 'quads',
        sets: [{ id: '4', reps: 5, weight: 120, kind: 'normal', done: true }],
      },
    ],
  },
];

test('sessionVolumeKg ignores warmup sets and counts completed working sets', () => {
  assert.equal(sessionVolumeKg(sessions[0]), 8 * 80 * 2);
  assert.equal(sessionWorkingSets(sessions[0]), 2);
});

test('PR computation and new PR detection work accurately', () => {
  const prs = computePersonalRecords(sessions);
  assert.equal(prs.length, 2);
  assert.equal(prs[0].exerciseId, 'squat');

  const candidate: LoggedSession = {
    id: 's3',
    date: '2026-12-18T10:00:00.000Z',
    durationSec: 1800,
    name: 'Push',
    exercises: [
      {
        id: 'bench',
        name: 'Supino reto com barra',
        primary: 'chest',
        sets: [{ id: '5', reps: 5, weight: 90, kind: 'normal', done: true }],
      },
    ],
  };
  const newPrs = detectNewPrsInSession(candidate, sessions);
  assert.equal(newPrs.length, 1);
  assert.equal(newPrs[0].kind, 'weight');
  assert.equal(newPrs[0].valueKg, 90);
});

test('streak respects days off and counts consecutive trained days', () => {
  const now = new Date('2026-12-18T12:00:00.000Z');
  const streak = calculateWeekStreak(sessions, { '2026-12-18': 'Rest' }, now);
  assert.equal(streak, 2);
});

test('muscleHeatFromSessions aggregates primary and secondary muscles', () => {
  const heat = muscleHeatFromSessions(sessions, sampleCatalog, 30, new Date('2026-12-18T12:00:00.000Z'));
  assert.equal(heat.chest, 2);
  assert.ok(heat.triceps > 0.8);
  assert.equal(heat.quads, 1);
});

test('pickSessionForMuscles filters by selected muscles and equipment', () => {
  const picked = pickSessionForMuscles(['chest'], sampleCatalog, ['Barbell'], 4);
  assert.equal(picked.length, 1);
  assert.equal(picked[0].id, 'bench');
});

test('evaluateAwards unlocks milestones and calculates XP/level', () => {
  const res = evaluateAwards(sessions, 2, 1);
  assert.ok(res.level >= 1);
  assert.ok(res.awards.find((a) => a.id === 'first_workout')?.unlocked);
  assert.ok(res.awards.find((a) => a.id === 'tonne_1')?.unlocked);
  assert.ok(res.awards.find((a) => a.id === 'food_1')?.unlocked);
});
