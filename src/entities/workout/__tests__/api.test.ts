/* tests for entities/workout/api — list, order, too-new record, backup round trip, over an in-memory storage. */
import { describe, expect, it } from 'vitest';
import { createMemoryDriver } from '@shared/libs/storage/testing/memory-driver';
import { createStorage, MigrationError } from '@shared/libs/storage';
import { STORES } from '@shared/config/storage';
import { createBackup, backupToJson, restoreBackup } from '@entities/backup/api';
import { listWorkouts } from '../api';
import { WORKOUT_SCHEMA_VERSION, type StoredWorkout } from '../types';

const ALL = [STORES.profile, STORES.settings, STORES.bodyWeight, STORES.plan, STORES.workout];
const harness = () => createStorage(createMemoryDriver(ALL), ALL);
const workout = (id: string, date: string): StoredWorkout => ({
  schemaVersion: WORKOUT_SCHEMA_VERSION,
  id,
  date,
  planDay: { planVersion: 1, week: 1, weekDay: 'mon', title: 'Грудь и спина', exerciseIds: ['bench'] },
  sets: [{ exerciseId: 'bench', weightKg: 40, reps: 8, rating: 3, pain: false }],
  comment: '',
  state: 'finished',
  exercises: [
    {
      exerciseId: 'bench',
      name: 'Жим штанги лёжа',
      weightKg: 40,
      sets: 3,
      reps: 8,
      repRange: { min: 8, max: 10 },
      weightStepKg: 2.5,
      pain: false,
    },
  ],
  startedAt: null,
  rest: null,
  currentExerciseId: null,
});

describe('workout api', () => {
  it('an empty store gives an empty list', async () => {
    expect(await listWorkouts(harness())).toEqual([]);
  });

  it('returns workouts sorted by date', async () => {
    const storage = harness();
    // WHY: review P2 - the memory driver sorts by key, so the earlier date gets the later key
    await storage.put(STORES.workout, 'a', workout('a', '2027-01-11') as never);
    await storage.put(STORES.workout, 'b', workout('b', '2027-01-04') as never);
    expect((await listWorkouts(storage)).map((w) => w.id)).toEqual(['b', 'a']);
  });

  it('rejects a record from a newer schema', async () => {
    const storage = harness();
    await storage.put(STORES.workout, 'a', { ...workout('a', '2027-01-04'), schemaVersion: WORKOUT_SCHEMA_VERSION + 1 } as never);
    await expect(listWorkouts(storage)).rejects.toBeInstanceOf(MigrationError);
  });

  it('survives a backup round trip', async () => {
    const storage = harness();
    const saved = workout('a', '2027-01-04');
    await storage.put(STORES.workout, 'a', saved as never);
    const file = await createBackup(storage);
    await storage.deleteAll();
    expect(await listWorkouts(storage)).toEqual([]);
    await restoreBackup(backupToJson(file), storage);
    expect(await listWorkouts(storage)).toEqual([saved]);
  });
});
