/* entities/workout/migrations — the version ladder of the stored workout
   (FSAA entities layer). Pure steps, no storage access. */

import type { MigrationStep } from '@shared/libs/storage';

/** v1 -> v2: adds the unfinished-workout fields.
    WHY: plan step 1 - exercises stay empty, the workout entity cannot read the
    catalogue, and no code wrote a v1 active record before task 09. */
export const WORKOUT_MIGRATIONS: readonly MigrationStep[] = [
  {
    from: 1,
    to: 2,
    upgrade: (v) => ({ ...v, exercises: [], startedAt: null, rest: null, currentExerciseId: null }),
  },
];
