export type MuscleId =
  | 'chest'
  | 'shoulders'
  | 'biceps'
  | 'abdomen'
  | 'obliques'
  | 'quads'
  | 'forearm'
  | 'trapezius'
  | 'back'
  | 'lowerback'
  | 'triceps'
  | 'glutes'
  | 'hamstrings'
  | 'calves';

export type SetKind = 'normal' | 'warmup' | 'drop' | 'failure' | 'restPause' | 'cluster';

export type ThemePref = 'dark' | 'amoled' | 'light';
export type UnitPref = 'kg' | 'lb';
export type LangPref = 'pt' | 'en' | 'es';
export type BodySex = 'male' | 'female';

export type NavTab =
  | 'home'
  | 'progress'
  | 'train'
  | 'session'
  | 'exercises'
  | 'routines'
  | 'nutrition'
  | 'tools'
  | 'notes'
  | 'places'
  | 'measures'
  | 'awards'
  | 'settings';

export interface Exercise {
  id: string;
  name: string;
  namePt: string;
  primary: MuscleId | string;
  secondary: string[];
  equipment: string;
  difficulty: string;
  art: string;
  mode?: string; // '' | 'cardio' | 'time'
  kind?: string; // '' | 'strength' | 'calisthenics' | 'cardio' | 'stretch' | 'sport'
  steps: string[];
  stepsPt: string[];
  custom?: boolean;
}

export interface LoggedSet {
  id: string;
  reps: number;
  weight: number; // stored always in kg internally
  kind: SetKind;
  rpe?: number;
  sec?: number;
  km?: number;
  done: boolean;
  note?: string;
}

export interface LoggedExercise {
  id: string; // exerciseId
  name: string;
  primary: string;
  sets: LoggedSet[];
  supersetGroup?: number;
  restSec?: number;
}

export interface LoggedSession {
  id: string;
  date: string; // ISO string
  durationSec: number;
  exercises: LoggedExercise[];
  routineId?: string;
  name: string;
  energy?: number; // 1..5
  deload?: boolean;
  note?: string;
}

export interface RoutineItem {
  exerciseId: string;
  sets: number;
  reps?: number;
  restSec?: number;
  superset?: boolean;
  note?: string;
}

export interface Routine {
  id: string;
  name: string;
  items: RoutineItem[];
  folder?: string;
  lastDone?: string;
}

export interface GymPlace {
  id: string;
  name: string;
  equipment: string[];
  barWeightKg: number;
  platesKg: number[];
}

export interface BodyweightEntry {
  id: string;
  date: string; // YYYY-MM-DD
  weightKg: number;
}

export interface BodyMeasureEntry {
  id: string;
  date: string; // YYYY-MM-DD
  key: string; // neck, chest, waist, arm, thigh, calf, bodyfat, hips, shoulders, forearm
  value: number; // cm or %
}

export type NoteKind = 'note' | 'plan' | 'done' | 'pain';

export interface GymNote {
  id: string;
  exerciseId?: string;
  date: string; // YYYY-MM-DD
  kind: NoteKind;
  title: string;
  body: string;
  pinned?: boolean;
}

export interface FoodItem {
  id: string;
  en: string;
  pt: string;
  es: string;
  kcal: number; // per 100g
  protein: number;
  carbs: number;
  fat: number;
  fiber: number;
  sugar: number;
  sodium: number;
  unit: string;
  grams: number; // default serving grams
  cat: string;
}

export type MealSlot = 'breakfast' | 'lunch' | 'dinner' | 'snack';

export interface LoggedFoodEntry {
  id: string;
  date: string; // YYYY-MM-DD
  foodId: string;
  name: string;
  slot: MealSlot;
  grams: number;
  kcal: number;
  protein: number;
  carbs: number;
  fat: number;
}

export interface NutritionGoals {
  kcal: number;
  protein: number;
  carbs: number;
  fat: number;
  waterMl: number;
}

export interface ProgramTemplateDay {
  name: string;
  weekday?: number;
  exercises: {
    name: string;
    sets: number;
    reps?: number;
    repsMax?: number;
    sec?: number;
    rest?: number;
    superset?: boolean;
    note?: string;
  }[];
}

export interface ProgramTemplate {
  id: string;
  name: string;
  days: ProgramTemplateDay[];
}

export interface ActiveSessionState {
  startedAt: number;
  pausedAt?: number;
  pausedTotalMs: number;
  name: string;
  routineId?: string;
  exercises: LoggedExercise[];
  locked: boolean;
  deload: boolean;
}

export interface AppSettings {
  name: string;
  onboarded: boolean;
  theme: ThemePref;
  units: UnitPref;
  lang: LangPref;
  bodySex: BodySex;
  weeklyGoal: number; // 1..7
  defaultRestSec: number;
  soundOn: boolean;
  barWeightKg: number;
  activePlaceId: string;
  showHeatYear: boolean;
}

export interface AppState {
  settings: AppSettings;
  sessions: LoggedSession[];
  routines: Routine[];
  weeklyPlan: Record<number, string>; // 1..7 (Mon..Sun) -> routineId
  daysOff: Record<string, string>; // YYYY-MM-DD -> reason
  favorites: string[];
  customExercises: Exercise[];
  places: GymPlace[];
  bodyweight: BodyweightEntry[];
  measures: BodyMeasureEntry[];
  notes: GymNote[];
  foodLog: LoggedFoodEntry[];
  waterLog: Record<string, number>; // YYYY-MM-DD -> ml
  nutritionGoals: NutritionGoals;
  activeSession: ActiveSessionState | null;
}
