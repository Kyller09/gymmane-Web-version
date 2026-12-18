import assert from 'node:assert/strict';
import test from 'node:test';
import type { LoggedExercise, RoutineItem } from '../types/gym';
import {
  getExerciseRenderBlocks,
  getGroupRoundProgress,
  getSupersetLabel,
  normalizeSupersetGroups,
  removeRoutineItemSafely,
  routineItemsToGroups,
  shouldStartRestForSetToggle,
  toggleExerciseLinkWithNext,
  toggleRoutineLinkWithNext,
} from './superset';

function makeExercise(
  id: string,
  setDoneFlags: boolean[],
  supersetGroup?: number,
  restSec?: number
): LoggedExercise {
  return {
    id,
    name: id,
    primary: 'back',
    supersetGroup,
    restSec,
    sets: setDoneFlags.map((done, idx) => ({
      id: `${id}-${idx}`,
      reps: 10,
      weight: 20,
      kind: 'normal',
      done,
    })),
  };
}

test('routineItemsToGroups assigns distinct group IDs for bi-sets, tri-sets, and multiple chains', () => {
  const items: RoutineItem[] = [
    { exerciseId: 'ex1', sets: 3, superset: false },
    { exerciseId: 'ex2', sets: 3, superset: true },
    { exerciseId: 'ex3', sets: 3, superset: false },
    { exerciseId: 'ex4', sets: 3, superset: true },
    { exerciseId: 'ex5', sets: 3, superset: true },
    { exerciseId: 'ex6', sets: 3, superset: false },
    { exerciseId: 'ex7', sets: 3, superset: true }, // trailing dangling flag ignored
  ];

  assert.deepEqual(routineItemsToGroups(items), [undefined, 1, 1, 2, 2, 2, undefined]);
  assert.equal(getSupersetLabel(1), 'A');
  assert.equal(getSupersetLabel(2), 'B');
  assert.equal(getSupersetLabel(27), 'AA');
});

test('normalizeSupersetGroups clears orphan singletons and renumbers contiguous groups', () => {
  const exs = [
    makeExercise('a', [false], 4),
    makeExercise('b', [false], undefined),
    makeExercise('c', [false], 9),
    makeExercise('d', [false], 9),
    makeExercise('e', [false], 2),
    makeExercise('f', [false], 2),
  ];

  const normalized = normalizeSupersetGroups(exs);
  assert.deepEqual(
    normalized.map((e) => e.supersetGroup),
    [undefined, undefined, 1, 1, 2, 2]
  );
});

test('toggleExerciseLinkWithNext supports creating bi-set, extending to tri-set, and splitting', () => {
  const solo = [makeExercise('a', [false]), makeExercise('b', [false]), makeExercise('c', [false])];

  // Link 0 + 1 -> bi-set
  const biset = toggleExerciseLinkWithNext(solo, 0);
  assert.deepEqual(
    biset.map((e) => e.supersetGroup),
    [1, 1, undefined]
  );

  // Link 1 + 2 -> tri-set
  const triset = toggleExerciseLinkWithNext(biset, 1);
  assert.deepEqual(
    triset.map((e) => e.supersetGroup),
    [1, 1, 1]
  );

  // Split at 0 -> a becomes solo, b + c remain bi-set
  const splitFirst = toggleExerciseLinkWithNext(triset, 0);
  assert.deepEqual(
    splitFirst.map((e) => e.supersetGroup),
    [undefined, 1, 1]
  );

  // Split at 1 -> all solo
  const unlinked = toggleExerciseLinkWithNext(splitFirst, 1);
  assert.deepEqual(
    unlinked.map((e) => e.supersetGroup),
    [undefined, undefined, undefined]
  );
});

test('toggleRoutineLinkWithNext & removeRoutineItemSafely preserve clean routine chains', () => {
  const items: RoutineItem[] = [
    { exerciseId: 'a', sets: 3, superset: true },
    { exerciseId: 'b', sets: 3, superset: false },
    { exerciseId: 'c', sets: 3, superset: false },
  ];

  // Removing b must NOT link a with c
  const afterRemoveB = removeRoutineItemSafely(items, 1);
  assert.deepEqual(
    afterRemoveB.map((it) => it.superset),
    [false, false]
  );

  // Link remaining two items
  const linked = toggleRoutineLinkWithNext(afterRemoveB, 0);
  assert.deepEqual(
    linked.map((it) => Boolean(it.superset)),
    [true, false]
  );
});

test('shouldStartRestForSetToggle rests only when closing a superset round (in-order & out-of-order)', () => {
  // Solo exercise starts rest immediately
  const soloList = [makeExercise('solo', [false, false], undefined, 75)];
  assert.deepEqual(shouldStartRestForSetToggle(soloList, 0, 0, 90), {
    startRest: true,
    restSec: 75,
  });

  // Unchecking never starts rest
  const checkedSolo = [makeExercise('solo', [true, false], undefined, 75)];
  assert.deepEqual(shouldStartRestForSetToggle(checkedSolo, 0, 0, 90), {
    startRest: false,
  });

  // Bi-set: A[0] does not start rest, B[0] closes round 1 and uses max restSec (150)
  const biStart = [
    makeExercise('a', [false, false], 1, 90),
    makeExercise('b', [false, false], 1, 150),
  ];
  assert.deepEqual(shouldStartRestForSetToggle(biStart, 0, 0, 90), { startRest: false });

  const biAfterA = [
    makeExercise('a', [true, false], 1, 90),
    makeExercise('b', [false, false], 1, 150),
  ];
  assert.deepEqual(shouldStartRestForSetToggle(biAfterA, 1, 0, 90), {
    startRest: true,
    restSec: 150,
  });

  // Out-of-order: B[0] first -> no rest, then A[0] -> starts rest
  assert.deepEqual(shouldStartRestForSetToggle(biStart, 1, 0, 90), { startRest: false });
  const biAfterB = [
    makeExercise('a', [false, false], 1, 90),
    makeExercise('b', [true, false], 1, 150),
  ];
  assert.deepEqual(shouldStartRestForSetToggle(biAfterB, 0, 0, 90), {
    startRest: true,
    restSec: 150,
  });

  // Tri-set: A[0] -> no rest, B[0] -> no rest, C[0] -> rest
  const triAfterAB = [
    makeExercise('a', [true, false], 1, 60),
    makeExercise('b', [true, false], 1, 60),
    makeExercise('c', [false, false], 1, 120),
  ];
  assert.deepEqual(shouldStartRestForSetToggle(triAfterAB, 2, 0, 90), {
    startRest: true,
    restSec: 120,
  });
});

test('getExerciseRenderBlocks & getGroupRoundProgress compute blocks and next pending exercise', () => {
  const exs = [
    makeExercise('a', [true, false], 1),
    makeExercise('b', [false, false], 1),
    makeExercise('c', [false], undefined),
  ];

  const blocks = getExerciseRenderBlocks(exs);
  assert.deepEqual(blocks, [
    { groupId: 1, label: 'A', indices: [0, 1] },
    { indices: [2] },
  ]);

  const progress = getGroupRoundProgress(exs, [0, 1]);
  assert.deepEqual(progress, {
    completedRounds: 0,
    totalRounds: 2,
    nextPendingIndex: 1,
  });
});
