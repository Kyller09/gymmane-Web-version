import test from 'node:test';
import assert from 'node:assert/strict';
import {
  calcBmi,
  calcBodyFatNavy,
  calcDots,
  calcEstimated1RM,
  calcFfmi,
  calcPlatesPerSide,
  calcProteinRange,
  calcRpeTargetWeight,
  calcTdee,
  calcWarmupRamp,
  calcWaterLiters,
  calcWilks,
} from './calculators';

test('estimated 1RM uses RPE table and Epley fallback', () => {
  assert.equal(calcEstimated1RM(100, 1, 10), 100);
  // 100kg x 5 @ RPE 10 => 100 / 0.863 = 115.9
  assert.equal(calcEstimated1RM(100, 5, 10), 115.9);
  // Without RPE => 100 * (1 + 10/30) = 133.3
  assert.equal(calcEstimated1RM(100, 10), 133.3);
});

test('plate loader computes greedy plates per side and remainder', () => {
  const res = calcPlatesPerSide(100, 20, [25, 20, 15, 10, 5, 2.5, 1.25]);
  assert.deepEqual(res.perSide, [{ weight: 25, count: 1 }, { weight: 15, count: 1 }]);
  assert.equal(res.loadedTotal, 100);
  assert.equal(res.remainder, 0);

  const sub = calcPlatesPerSide(15, 20);
  assert.deepEqual(sub.perSide, []);
  assert.equal(sub.loadedTotal, 20);
});

test('warmup ramp rounds sets and starts at bar weight', () => {
  const sets = calcWarmupRamp(100, 20);
  assert.equal(sets.length, 5);
  assert.equal(sets[0].weight, 20);
  assert.equal(sets[3].weight, 80);
});

test('RPE target weight scales across rep/RPE targets', () => {
  const target = calcRpeTargetWeight(100, 5, 9, 8, 8);
  assert.ok(target > 75 && target < 95);
});

test('DOTS and Wilks return realistic powerlifting coefficients', () => {
  const dots = calcDots(80, 600, 'male');
  const wilks = calcWilks(80, 600, 'male');
  assert.ok(dots > 380 && dots < 440);
  assert.ok(wilks > 380 && wilks < 440);
});

test('BMI, Navy BF, FFMI, TDEE, Protein, and Water calculations', () => {
  assert.deepEqual(calcBmi(75, 175), { bmi: 24.5, category: 'normal' });
  const bf = calcBodyFatNavy('male', 178, 82, 38);
  assert.ok(bf > 10 && bf < 22);
  const ffmi = calcFfmi(80, 180, 15);
  assert.ok(ffmi > 20 && ffmi < 23);
  const { bmr, tdee } = calcTdee('male', 75, 178, 28, 1.55);
  assert.ok(bmr > 1600 && tdee > 2500);
  assert.deepEqual(calcProteinRange(80, 'gain'), [130, 175]);
  assert.equal(calcWaterLiters(80, 60), 3.5);
});
