/* entities/workout/api — read and write access to stored workouts
   (FSAA entities layer). Storage port only: no UI, no fetch. */

import type { RecordBackup, Storage, StoreName, StoredEntry } from '@shared/libs/storage';
import { migrateRecord } from '@shared/libs/storage';
import { STORES, getStorage } from '@shared/config/storage';
import { WORKOUT_MIGRATIONS } from './migrations';
import { WORKOUT_SCHEMA_VERSION, type StoredWorkout } from './types';

/** How workouts take part in a backup file: unchanged, and if the file has
    none, the phone keeps none. */
export const workoutRecord: RecordBackup = {
  store: STORES.workout,
  version: WORKOUT_SCHEMA_VERSION,
  migrations: WORKOUT_MIGRATIONS,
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
    .map((entry) => migrateRecord(entry.value, WORKOUT_MIGRATIONS, WORKOUT_SCHEMA_VERSION) as unknown as StoredWorkout)
    .sort((a, b) => a.date.localeCompare(b.date) || a.id.localeCompare(b.id));
}

/** The backup/storage entry of one workout.
    @param workout the record to wrap */
export function workoutEntry(workout: StoredWorkout): StoredEntry & { store: StoreName } {
  return { store: STORES.workout, key: workout.id, value: workout };
}

/** Writes one workout under its id. Rejects with the StorageError; never swallows one.
    @param storage defaults to the app storage */
export async function saveWorkout(workout: StoredWorkout, storage: Storage = getStorage()): Promise<void> {
  await storage.put(STORES.workout, workout.id, workout);
}
