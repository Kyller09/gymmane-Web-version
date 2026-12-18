export function round1(n: number): number {
  return Math.round(n * 10) / 10;
}

// RPE percentage table from GymMane workout.dart (reps 1..12, RPE 10 down to 6 in 0.5 steps)
const RPE_TABLE = [
  1.0, 0.978, 0.955, 0.939, 0.922, 0.907, 0.892, 0.878, 0.863, 0.85, 0.837, 0.824, 0.811, 0.799,
  0.786, 0.774, 0.762, 0.751, 0.739, 0.723, 0.707, 0.694, 0.68, 0.667, 0.653, 0.64, 0.626, 0.613,
  0.599, 0.586, 0.574,
];

export function rpePercent(reps: number, rpe?: number): number | null {
  if (rpe == null || rpe < 6 || rpe > 10 || reps < 1 || reps > 12) return null;
  const idx = (reps - 1) * 2 + Math.round((10 - rpe) * 2);
  return idx >= 0 && idx < RPE_TABLE.length ? RPE_TABLE[idx] : null;
}

export function calcEstimated1RM(weight: number, reps: number, rpe?: number): number {
  if (weight <= 0 || reps <= 0) return 0;
  if (reps === 1 && (rpe == null || rpe >= 9.75)) return round1(weight);
  const pct = rpePercent(reps, rpe);
  if (pct != null && pct > 0) return round1(weight / pct);
  return round1(weight * (1 + reps / 30));
}

export function calcPercentageOf1RM(oneRm: number, pct: number): number {
  return round1((oneRm * pct) / 100);
}

export interface PlateBreakdown {
  perSide: { weight: number; count: number }[];
  loadedTotal: number;
  remainder: number;
}

export const DEFAULT_PLATES_KG = [25, 20, 15, 10, 5, 2.5, 1.25];
export const DEFAULT_PLATES_LB = [45, 35, 25, 10, 5, 2.5];

export function calcPlatesPerSide(
  targetTotal: number,
  barWeight = 20,
  availablePlates = DEFAULT_PLATES_KG
): PlateBreakdown {
  if (targetTotal <= barWeight) {
    return { perSide: [], loadedTotal: barWeight, remainder: 0 };
  }
  let remainingPerSide = (targetTotal - barWeight) / 2;
  const sorted = [...availablePlates].sort((a, b) => b - a);
  const perSide: { weight: number; count: number }[] = [];

  for (const plate of sorted) {
    if (plate <= 0) continue;
    const count = Math.floor((remainingPerSide + 1e-6) / plate);
    if (count > 0) {
      perSide.push({ weight: plate, count });
      remainingPerSide -= count * plate;
    }
  }
  const sideSum = perSide.reduce((acc, p) => acc + p.weight * p.count, 0);
  const loadedTotal = round1(barWeight + sideSum * 2);
  return {
    perSide,
    loadedTotal,
    remainder: round1(Math.max(0, targetTotal - loadedTotal)),
  };
}

export interface WarmupSet {
  pct: number;
  reps: number;
  weight: number;
}

export function calcWarmupRamp(workingWeight: number, barWeight = 20): WarmupSet[] {
  if (workingWeight <= barWeight) {
    return [{ pct: 100, reps: 5, weight: workingWeight }];
  }
  const ramp: [number, number][] = [
    [0, 10],
    [40, 8],
    [60, 5],
    [80, 3],
    [90, 1],
  ];
  return ramp.map(([pct, reps]) => {
    const raw = pct === 0 ? barWeight : Math.max(barWeight, (workingWeight * pct) / 100);
    const weight = Math.round(raw / 2.5) * 2.5;
    return { pct, reps, weight: round1(weight) };
  });
}

export function calcRpeTargetWeight(
  weightPerformed: number,
  repsPerformed: number,
  rpePerformed: number,
  targetReps: number,
  targetRpe: number
): number {
  const e1rm = calcEstimated1RM(weightPerformed, repsPerformed, rpePerformed);
  if (e1rm <= 0) return 0;
  const pct = rpePercent(targetReps, targetRpe) ?? 1 / (1 + targetReps / 30);
  return round1(e1rm * pct);
}

export function calcDots(bodyweightKg: number, totalKg: number, sex: 'male' | 'female'): number {
  if (totalKg <= 0 || bodyweightKg <= 0) return 0;
  const male = sex === 'male';
  const bw = Math.min(Math.max(bodyweightKg, 40), male ? 210 : 150);
  const c = male
    ? [-307.75076, 24.0900756, -0.1918759221, 0.0007391293, -0.000001093]
    : [-57.96288, 13.6175032, -0.1126655495, 0.0005158568, -0.0000010706];
  const den = c[0] + c[1] * bw + c[2] * bw ** 2 + c[3] * bw ** 3 + c[4] * bw ** 4;
  return round1((totalKg * 500) / den);
}

export function calcWilks(bodyweightKg: number, totalKg: number, sex: 'male' | 'female'): number {
  if (totalKg <= 0 || bodyweightKg <= 0) return 0;
  const male = sex === 'male';
  const bw = Math.min(Math.max(bodyweightKg, male ? 40 : 26.51), male ? 201.9 : 154.53);
  const c = male
    ? [-216.0475144, 16.2606339, -0.002388645, -0.00113732, 7.01863e-6, -1.291e-8]
    : [594.31747775582, -27.23842536447, 0.82112226871, -0.00930733913, 4.731582e-5, -9.054e-8];
  let den = 0;
  for (let i = 0; i < c.length; i++) den += c[i] * bw ** i;
  return round1((totalKg * 500) / den);
}

export function calcBmi(weightKg: number, heightCm: number): { bmi: number; category: 'under' | 'normal' | 'over' | 'obese' } {
  const m = heightCm / 100;
  if (m <= 0) return { bmi: 0, category: 'normal' };
  const bmi = round1(weightKg / (m * m));
  const category = bmi < 18.5 ? 'under' : bmi < 25 ? 'normal' : bmi < 30 ? 'over' : 'obese';
  return { bmi, category };
}

export function calcBodyFatNavy(
  sex: 'male' | 'female',
  heightCm: number,
  waistCm: number,
  neckCm: number,
  hipCm = 95
): number {
  if (heightCm <= 0 || waistCm <= neckCm) return 0;
  if (sex === 'male') {
    const val =
      495 / (1.0324 - 0.19077 * Math.log10(waistCm - neckCm) + 0.15456 * Math.log10(heightCm)) -
      450;
    return round1(Math.max(3, Math.min(60, val)));
  }
  const sum = waistCm + hipCm - neckCm;
  if (sum <= 0) return 0;
  const val = 495 / (1.29579 - 0.35004 * Math.log10(sum) + 0.221 * Math.log10(heightCm)) - 450;
  return round1(Math.max(6, Math.min(65, val)));
}

export function calcFfmi(weightKg: number, heightCm: number, bodyFatPct: number): number {
  const m = heightCm / 100;
  if (m <= 0) return 0;
  const lean = weightKg * (1 - bodyFatPct / 100);
  return round1(lean / (m * m) + 6.1 * (1.8 - m));
}

export function calcTdee(
  sex: 'male' | 'female',
  weightKg: number,
  heightCm: number,
  age: number,
  activityFactor: number
): { bmr: number; tdee: number } {
  const bmr = Math.round(10 * weightKg + 6.25 * heightCm - 5 * age + (sex === 'male' ? 5 : -161));
  return { bmr, tdee: Math.round(bmr * activityFactor) };
}

export function calcProteinRange(weightKg: number, goal: 'lose' | 'maintain' | 'gain'): [number, number] {
  const [low, high] = goal === 'lose' ? [1.8, 2.2] : goal === 'gain' ? [1.6, 2.2] : [1.4, 1.8];
  return [Math.round((weightKg * low) / 5) * 5, Math.round((weightKg * high) / 5) * 5];
}

export function calcWaterLiters(weightKg: number, workoutMinutes: number): number {
  return round1((weightKg * 35 + workoutMinutes * 12) / 1000);
}
