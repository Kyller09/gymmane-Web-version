import type { LoggedExercise } from '../types/gym';

export interface SupersetBlock {
  groupId?: number;
  label?: string;
  indices: number[];
}

export interface GroupRoundProgress {
  completedRounds: number;
  totalRounds: number;
  nextPendingIndex?: number;
}

export function getSupersetLabel(groupNum: number): string {
  if (!Number.isFinite(groupNum) || groupNum < 1) return '';
  let n = Math.floor(groupNum);
  let out = '';
  while (n > 0) {
    n -= 1;
    out = String.fromCharCode(65 + (n % 26)) + out;
    n = Math.floor(n / 26);
  }
  return out;
}

export function routineItemsToGroups<T extends { superset?: boolean }>(
  items: T[]
): (number | undefined)[] {
  const result: (number | undefined)[] = Array(items.length).fill(undefined);
  let nextGroupId = 1;
  let activeGroup: number | undefined;

  for (let i = 0; i < items.length; i++) {
    if (items[i].superset && i < items.length - 1) {
      if (activeGroup === undefined) {
        activeGroup = nextGroupId++;
      }
      result[i] = activeGroup;
      result[i + 1] = activeGroup;
    } else {
      activeGroup = undefined;
    }
  }

  return result;
}

export function groupsToRoutineItems<T extends { superset?: boolean }>(
  items: T[],
  groups: (number | undefined)[]
): T[] {
  return items.map((item, i) => {
    const linkedNext =
      i < items.length - 1 && groups[i] !== undefined && groups[i] === groups[i + 1];
    if (Boolean(item.superset) === linkedNext) return item;
    return { ...item, superset: linkedNext };
  });
}

export function normalizeSupersetGroups<T extends { supersetGroup?: number }>(exercises: T[]): T[] {
  const nextGroups: (number | undefined)[] = Array(exercises.length).fill(undefined);
  let nextGroupId = 1;

  let i = 0;
  while (i < exercises.length) {
    const g = exercises[i].supersetGroup;
    if (typeof g === 'number' && g > 0) {
      let j = i + 1;
      while (j < exercises.length && exercises[j].supersetGroup === g) {
        j++;
      }
      if (j - i >= 2) {
        const assigned = nextGroupId++;
        for (let k = i; k < j; k++) {
          nextGroups[k] = assigned;
        }
      }
      i = j;
    } else {
      i++;
    }
  }

  return exercises.map((ex, idx) => {
    const target = nextGroups[idx];
    if (ex.supersetGroup === target) return ex;
    return { ...ex, supersetGroup: target };
  });
}

export function toggleExerciseLinkWithNext<T extends { supersetGroup?: number }>(
  exercises: T[],
  index: number
): T[] {
  if (index < 0 || index >= exercises.length - 1) return exercises;

  const norm = normalizeSupersetGroups(exercises);
  const gA = norm[index].supersetGroup;
  const gB = norm[index + 1].supersetGroup;
  const temp = norm.map((ex) => ({ ...ex }));

  if (gA !== undefined && gA === gB) {
    // Split contiguous run at boundary (index | index + 1)
    let leftStart = index;
    while (leftStart > 0 && temp[leftStart - 1].supersetGroup === gA) {
      leftStart--;
    }
    let rightEnd = index + 1;
    while (rightEnd < temp.length - 1 && temp[rightEnd + 1].supersetGroup === gA) {
      rightEnd++;
    }

    const baseTemp = 100_000;
    for (let k = leftStart; k <= index; k++) {
      temp[k].supersetGroup = baseTemp + 1;
    }
    for (let k = index + 1; k <= rightEnd; k++) {
      temp[k].supersetGroup = baseTemp + 2;
    }
  } else {
    // Merge left chain (or single index) and right chain (or single index + 1)
    let leftStart = index;
    if (gA !== undefined) {
      while (leftStart > 0 && temp[leftStart - 1].supersetGroup === gA) {
        leftStart--;
      }
    }
    let rightEnd = index + 1;
    if (gB !== undefined) {
      while (rightEnd < temp.length - 1 && temp[rightEnd + 1].supersetGroup === gB) {
        rightEnd++;
      }
    }

    const mergedGroup =
      Math.max(0, ...temp.map((e) => (typeof e.supersetGroup === 'number' ? e.supersetGroup : 0))) +
      1;
    for (let k = leftStart; k <= rightEnd; k++) {
      temp[k].supersetGroup = mergedGroup;
    }
  }

  return normalizeSupersetGroups(temp);
}

export function toggleRoutineLinkWithNext<T extends { superset?: boolean }>(
  items: T[],
  index: number
): T[] {
  if (index < 0 || index >= items.length - 1) return items;
  return items.map((it, i) => {
    if (i === index) return { ...it, superset: !Boolean(it.superset) };
    if (i === items.length - 1 && it.superset) return { ...it, superset: false };
    return it;
  });
}

export function removeRoutineItemSafely<T extends { superset?: boolean }>(
  items: T[],
  removeIndex: number
): T[] {
  if (removeIndex < 0 || removeIndex >= items.length) return items;
  const groups = routineItemsToGroups(items).filter((_, i) => i !== removeIndex);
  const nextItems = items.filter((_, i) => i !== removeIndex);
  const normalizedGroups = normalizeSupersetGroups(
    groups.map((supersetGroup) => ({ supersetGroup }))
  ).map((g) => g.supersetGroup);
  return groupsToRoutineItems(nextItems, normalizedGroups);
}

export function getExerciseRenderBlocks<T extends { supersetGroup?: number }>(
  exercises: T[]
): SupersetBlock[] {
  const norm = normalizeSupersetGroups(exercises);
  const blocks: SupersetBlock[] = [];
  let i = 0;

  while (i < norm.length) {
    const g = norm[i].supersetGroup;
    if (g !== undefined) {
      const indices: number[] = [i];
      let j = i + 1;
      while (j < norm.length && norm[j].supersetGroup === g) {
        indices.push(j);
        j++;
      }
      blocks.push({
        groupId: g,
        label: getSupersetLabel(g),
        indices,
      });
      i = j;
    } else {
      blocks.push({ indices: [i] });
      i++;
    }
  }

  return blocks;
}

export function getGroupRoundProgress(
  exercises: LoggedExercise[],
  indices: number[]
): GroupRoundProgress {
  if (indices.length === 0) {
    return { completedRounds: 0, totalRounds: 0 };
  }

  const doneCounts = indices.map((idx) => exercises[idx]?.sets.filter((s) => s.done).length ?? 0);
  const totalCounts = indices.map((idx) => exercises[idx]?.sets.length ?? 0);
  const completedRounds = Math.min(...doneCounts);
  const totalRounds = Math.max(...totalCounts);

  let nextPendingIndex: number | undefined;
  let lowestPendingDone = Infinity;

  for (let i = 0; i < indices.length; i++) {
    const idx = indices[i];
    const done = doneCounts[i];
    const total = totalCounts[i];
    if (done < total && done < lowestPendingDone) {
      lowestPendingDone = done;
      nextPendingIndex = idx;
    }
  }

  return {
    completedRounds,
    totalRounds,
    nextPendingIndex,
  };
}

export function shouldStartRestForSetToggle(
  exercisesBeforeToggle: LoggedExercise[],
  exIdx: number,
  setIdx: number,
  defaultRestSec: number
): { startRest: boolean; restSec?: number } {
  const ex = exercisesBeforeToggle[exIdx];
  const targetSet = ex?.sets[setIdx];
  if (!ex || !targetSet || targetSet.done) {
    return { startRest: false };
  }

  const blocks = getExerciseRenderBlocks(exercisesBeforeToggle);
  const block = blocks.find((b) => b.indices.includes(exIdx));

  if (!block || block.indices.length < 2) {
    return {
      startRest: true,
      restSec: ex.restSec ?? defaultRestSec,
    };
  }

  const effectiveDone = (memberIdx: number, extraDone = 0): number => {
    const member = exercisesBeforeToggle[memberIdx];
    const total = member.sets.length;
    const done = member.sets.filter((s) => s.done).length + extraDone;
    return done >= total ? Number.POSITIVE_INFINITY : done;
  };

  const minBefore = Math.min(...block.indices.map((i) => effectiveDone(i, 0)));
  const minAfter = Math.min(
    ...block.indices.map((i) => effectiveDone(i, i === exIdx ? 1 : 0))
  );

  if (minAfter > minBefore) {
    const maxRest = Math.max(
      ...block.indices.map((i) => exercisesBeforeToggle[i].restSec ?? defaultRestSec)
    );
    return {
      startRest: true,
      restSec: maxRest,
    };
  }

  return { startRest: false };
}
