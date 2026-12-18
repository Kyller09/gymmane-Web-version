import type { AppState } from '../types/gym';
import { isoDay } from './workoutMath';

function daysAgoIso(days: number, hour = 18): string {
  const d = new Date();
  d.setDate(d.getDate() - days);
  d.setHours(hour, 15, 0, 0);
  return d.toISOString();
}

function daysAgoDate(days: number): string {
  const d = new Date();
  d.setDate(d.getDate() - days);
  return isoDay(d);
}

export function createSeedState(autostart = false): AppState {
  return {
    settings: {
      name: 'Atleta',
      onboarded: autostart,
      theme: 'dark',
      units: 'kg',
      lang: 'pt',
      bodySex: 'male',
      weeklyGoal: 4,
      defaultRestSec: 90,
      soundOn: true,
      barWeightKg: 20,
      activePlaceId: 'commercial',
      showHeatYear: false,
    },
    places: [
      {
        id: 'commercial',
        name: 'Academia Completa',
        equipment: ['Barbell', 'Dumbbell', 'Cable', 'Machine', 'Bodyweight', 'Kettlebell', 'Band', 'Other'],
        barWeightKg: 20,
        platesKg: [25, 20, 15, 10, 5, 2.5, 1.25],
      },
      {
        id: 'home',
        name: 'Casa (Halteres + Peso Corporal)',
        equipment: ['Dumbbell', 'Bodyweight', 'Band', 'Kettlebell'],
        barWeightKg: 10,
        platesKg: [10, 5, 2.5, 1.25],
      },
    ],
    routines: [
      {
        id: 'r_push',
        name: 'Push · Peito, Ombros & Tríceps',
        lastDone: daysAgoIso(2),
        items: [
          { exerciseId: 'EIeI8Vf', sets: 4, reps: 8, restSec: 120 },
          { exerciseId: 'ns0SIbU', sets: 3, reps: 10, restSec: 90 },
          { exerciseId: 'DsgkuIt', sets: 3, reps: 12, restSec: 60 },
          { exerciseId: 'I4hDWkc', sets: 3, reps: 15, restSec: 60 },
        ],
      },
      {
        id: 'r_pull',
        name: 'Pull · Costas & Bíceps',
        lastDone: daysAgoIso(4),
        items: [
          { exerciseId: 'lBDjFxJ', sets: 4, reps: 8, restSec: 120 },
          { exerciseId: 'eZyBC3j', sets: 4, reps: 8, restSec: 90 },
          { exerciseId: 'fUBheHs', sets: 3, reps: 12, restSec: 90 },
        ],
      },
      {
        id: 'r_legs',
        name: 'Legs · Pernas Completo',
        lastDone: daysAgoIso(1),
        items: [
          { exerciseId: 'qXTaZnJ', sets: 4, reps: 6, restSec: 150 },
          { exerciseId: 'wQ2c4XD', sets: 3, reps: 8, restSec: 120 },
        ],
      },
    ],
    weeklyPlan: {
      1: 'r_push',
      3: 'r_pull',
      5: 'r_legs',
    },
    daysOff: {
      [daysAgoDate(3)]: 'Recuperação ativa',
    },
    favorites: ['EIeI8Vf', 'qXTaZnJ', 'ila4NZS', 'lBDjFxJ'],
    customExercises: [],
    sessions: [
      {
        id: 'seed_1',
        date: daysAgoIso(1),
        durationSec: 3120,
        routineId: 'r_legs',
        name: 'Legs · Pernas Completo',
        energy: 4,
        exercises: [
          {
            id: 'qXTaZnJ',
            name: 'Agachamento livre com barra',
            primary: 'quads',
            sets: [
              { id: 's1', reps: 8, weight: 60, kind: 'warmup', done: true },
              { id: 's2', reps: 6, weight: 100, kind: 'normal', rpe: 8, done: true },
              { id: 's3', reps: 6, weight: 105, kind: 'normal', rpe: 8.5, done: true },
              { id: 's4', reps: 6, weight: 105, kind: 'normal', rpe: 9, done: true },
            ],
          },
          {
            id: 'wQ2c4XD',
            name: 'Levantamento terra romeno com barra',
            primary: 'hamstrings',
            sets: [
              { id: 's5', reps: 8, weight: 80, kind: 'normal', rpe: 8, done: true },
              { id: 's6', reps: 8, weight: 85, kind: 'normal', rpe: 8.5, done: true },
              { id: 's7', reps: 8, weight: 85, kind: 'normal', rpe: 9, done: true },
            ],
          },
        ],
      },
      {
        id: 'seed_2',
        date: daysAgoIso(2),
        durationSec: 2880,
        routineId: 'r_push',
        name: 'Push · Peito, Ombros & Tríceps',
        energy: 5,
        exercises: [
          {
            id: 'EIeI8Vf',
            name: 'Supino reto com barra',
            primary: 'chest',
            sets: [
              { id: 'p1', reps: 10, weight: 40, kind: 'warmup', done: true },
              { id: 'p2', reps: 8, weight: 75, kind: 'normal', rpe: 8, done: true },
              { id: 'p3', reps: 8, weight: 80, kind: 'normal', rpe: 8.5, done: true },
              { id: 'p4', reps: 7, weight: 80, kind: 'normal', rpe: 9.5, done: true },
            ],
          },
          {
            id: 'ns0SIbU',
            name: 'Supino inclinado com halteres',
            primary: 'chest',
            sets: [
              { id: 'p5', reps: 10, weight: 26, kind: 'normal', rpe: 8, done: true },
              { id: 'p6', reps: 10, weight: 28, kind: 'normal', rpe: 8.5, done: true },
            ],
          },
          {
            id: 'DsgkuIt',
            name: 'Elevação lateral com halteres',
            primary: 'shoulders',
            sets: [
              { id: 'p7', reps: 12, weight: 12, kind: 'normal', done: true },
              { id: 'p8', reps: 12, weight: 12, kind: 'drop', done: true },
            ],
          },
        ],
      },
      {
        id: 'seed_3',
        date: daysAgoIso(4),
        durationSec: 2640,
        routineId: 'r_pull',
        name: 'Pull · Costas & Bíceps',
        energy: 4,
        exercises: [
          {
            id: 'lBDjFxJ',
            name: 'Barra fixa',
            primary: 'back',
            sets: [
              { id: 'l1', reps: 8, weight: 75, kind: 'normal', rpe: 8, done: true },
              { id: 'l2', reps: 8, weight: 75, kind: 'normal', rpe: 8.5, done: true },
            ],
          },
          {
            id: 'eZyBC3j',
            name: 'Remada curvada com barra',
            primary: 'back',
            sets: [
              { id: 'l3', reps: 8, weight: 70, kind: 'normal', rpe: 8, done: true },
              { id: 'l4', reps: 8, weight: 72.5, kind: 'normal', rpe: 8.5, done: true },
            ],
          },
        ],
      },
      {
        id: 'seed_4',
        date: daysAgoIso(7),
        durationSec: 2950,
        routineId: 'r_push',
        name: 'Push · Peito, Ombros & Tríceps',
        energy: 4,
        exercises: [
          {
            id: 'EIeI8Vf',
            name: 'Supino reto com barra',
            primary: 'chest',
            sets: [
              { id: 'o1', reps: 8, weight: 72.5, kind: 'normal', rpe: 8, done: true },
              { id: 'o2', reps: 8, weight: 75, kind: 'normal', rpe: 9, done: true },
            ],
          },
        ],
      },
      {
        id: 'seed_5',
        date: daysAgoIso(11),
        durationSec: 2700,
        routineId: 'r_legs',
        name: 'Legs · Pernas Completo',
        energy: 4,
        exercises: [
          {
            id: 'qXTaZnJ',
            name: 'Agachamento livre com barra',
            primary: 'quads',
            sets: [
              { id: 'o3', reps: 6, weight: 95, kind: 'normal', rpe: 8, done: true },
              { id: 'o4', reps: 6, weight: 100, kind: 'normal', rpe: 9, done: true },
            ],
          },
        ],
      },
    ],
    bodyweight: [
      { id: 'bw1', date: daysAgoDate(14), weightKg: 78.2 },
      { id: 'bw2', date: daysAgoDate(7), weightKg: 77.8 },
      { id: 'bw3', date: daysAgoDate(1), weightKg: 77.4 },
    ],
    measures: [
      { id: 'm1', date: daysAgoDate(14), key: 'chest', value: 103.5 },
      { id: 'm2', date: daysAgoDate(1), key: 'chest', value: 104.2 },
      { id: 'm3', date: daysAgoDate(14), key: 'arm', value: 38.0 },
      { id: 'm4', date: daysAgoDate(1), key: 'arm', value: 38.4 },
      { id: 'm5', date: daysAgoDate(1), key: 'waist', value: 80.5 },
    ],
    notes: [
      {
        id: 'n1',
        exerciseId: 'EIeI8Vf',
        date: daysAgoDate(2),
        kind: 'done',
        title: 'Supino 80kg sólido',
        body: 'Escápulas bem encaixadas no banco, última série com RPE 9.5. Próxima semana tentar 82.5kg.',
        pinned: true,
      },
      {
        id: 'n2',
        date: daysAgoDate(1),
        kind: 'plan',
        title: 'Bloco de força · Dezembro',
        body: 'Manter 4 treinos na semana e bater 160g de proteína por dia.',
      },
    ],
    foodLog: [
      {
        id: 'f1',
        date: isoDay(new Date()),
        foodId: 'a:banana',
        name: 'Banana',
        slot: 'breakfast',
        grams: 120,
        kcal: 107,
        protein: 1.3,
        carbs: 27.4,
        fat: 0.4,
      },
    ],
    waterLog: {
      [isoDay(new Date())]: 1000,
    },
    nutritionGoals: {
      kcal: 2450,
      protein: 165,
      carbs: 270,
      fat: 75,
      waterMl: 3000,
    },
    activeSession: null,
  };
}

export function createEmptyState(name = 'Atleta'): AppState {
  const base = createSeedState(true);
  return {
    ...base,
    settings: { ...base.settings, name, onboarded: true },
    sessions: [],
    routines: [],
    weeklyPlan: {},
    daysOff: {},
    favorites: [],
    bodyweight: [],
    measures: [],
    notes: [],
    foodLog: [],
    waterLog: {},
  };
}
