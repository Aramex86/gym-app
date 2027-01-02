/* features/model-plan/model/lastWeights — FSAA features layer helper for model-plan input from workout history. */

import { getWorkingWeightKg, type StoredWorkout } from '@entities/workout';

const isFinishedState = (state: StoredWorkout['state']): boolean => state === 'finished' || state === 'reviewed';

/** Last working weight by exercise id from newest finished/reviewed workouts. */
export function lastWeights(workouts: StoredWorkout[]): Map<string, number> {
  const result = new Map<string, number>();
  const newestFirst = [...workouts].reverse();
  for (const workout of newestFirst) {
    if (!isFinishedState(workout.state)) continue;
    const byExercise = new Map<string, number[]>();
    for (const set of workout.sets) {
      if (set.weightKg === null) continue;
      const list = byExercise.get(set.exerciseId) ?? [];
      list.push(set.weightKg);
      byExercise.set(set.exerciseId, list);
    }
    for (const [exerciseId, weights] of byExercise) {
      if (result.has(exerciseId)) continue;
      if (weights.length === 0) continue;
      result.set(exerciseId, getWorkingWeightKg(weights));
    }
  }
  return result;
}
