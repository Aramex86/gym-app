/* entities/exercise/selectors — pure synchronous catalogue selectors
   (FSAA entities layer). They read only the bundled catalogue and exercise
   types: no fetch, no storage, no UI, no argument mutation. Every result is
   a freshly built array in source-catalogue order. */

import { EXERCISES } from './catalogue';
import type { Equipment, Exercise, SoreArea } from './types';

/**
 * Keep exercises whose single equipment value is among the available ones.
 * Duplicate filter values do not duplicate results. An empty filter returns [].
 * Passing the injected set keeps negative tests small; normal callers omit it.
 */
export function selectByEquipment(
  availableEquipment: readonly Equipment[],
  exercises: readonly Exercise[] = EXERCISES,
): readonly Exercise[] {
  if (availableEquipment.length === 0) return [];
  const wanted = new Set(availableEquipment);
  const result: Exercise[] = [];
  for (const exercise of exercises) {
    if (wanted.has(exercise.equipment)) result.push(exercise);
  }
  return result;
}

/**
 * Keep exercises with no sore area excluded by the caller.
 * An empty exclusion list returns every entry in a new array.
 */
export function selectWithoutSoreAreas(
  excludedSoreAreas: readonly SoreArea[],
  exercises: readonly Exercise[] = EXERCISES,
): readonly Exercise[] {
  const excluded = new Set(excludedSoreAreas);
  const result: Exercise[] = [];
  for (const exercise of exercises) {
    if (!exercise.soreAreas.some((area) => excluded.has(area))) result.push(exercise);
  }
  return result;
}

/**
 * Suggested replacements for one exercise: declared replacement ids only,
 * then filtered by the caller's current equipment availability and sore-area
 * exclusions. Unknown id throws — a typo must never become a silent empty
 * list. Known original with no declared or compatible replacement is a
 * legitimate []. Results stay in source-catalogue order, not id order.
 */
export function selectReplacements(
  exerciseId: string,
  availableEquipment: readonly Equipment[],
  excludedSoreAreas: readonly SoreArea[],
  exercises: readonly Exercise[] = EXERCISES,
): readonly Exercise[] {
  const original = exercises.find((exercise) => exercise.id === exerciseId);
  if (!original) throw new RangeError(`Unknown exercise id: ${exerciseId}`);
  const declared = new Set(original.replacementIds);
  const available = new Set(availableEquipment);
  const excluded = new Set(excludedSoreAreas);
  const result: Exercise[] = [];
  for (const exercise of exercises) {
    if (!declared.has(exercise.id)) continue;
    if (!available.has(exercise.equipment)) continue;
    if (exercise.soreAreas.some((area) => excluded.has(area))) continue;
    result.push(exercise);
  }
  return result;
}
