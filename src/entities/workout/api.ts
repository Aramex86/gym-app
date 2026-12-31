/* entities/workout/api — read access to stored workouts (FSAA entities
   layer). Storage port only: no UI, no fetch. Writing arrives in task 09. */

import type { RecordBackup, Storage } from '@shared/libs/storage';
import { migrateRecord } from '@shared/libs/storage';
import { STORES, getStorage } from '@shared/config/storage';
import { WORKOUT_SCHEMA_VERSION, type StoredWorkout } from './types';

/** How workouts take part in a backup file: unchanged, and if the file has
    none, the phone keeps none. */
export const workoutRecord: RecordBackup = {
  store: STORES.workout,
  version: WORKOUT_SCHEMA_VERSION,
  migrations: [],
  toFile: (value) => ({ ...value }),
  fromFile: (file) => ({ ...file }),
  keepWhenMissing: false,
};

/** All stored workouts, oldest first (by date, then id). A failed read
    rejects and is never an empty list; a record newer than
    WORKOUT_SCHEMA_VERSION throws MigrationError('too-new').
    @param storage defaults to the app storage */
export async function listWorkouts(storage: Storage = getStorage()): Promise<StoredWorkout[]> {
  const entries = await storage.list(STORES.workout);
  return entries
    .map((entry) => migrateRecord(entry.value, [], WORKOUT_SCHEMA_VERSION) as unknown as StoredWorkout)
    .sort((a, b) => a.date.localeCompare(b.date) || a.id.localeCompare(b.id));
}
