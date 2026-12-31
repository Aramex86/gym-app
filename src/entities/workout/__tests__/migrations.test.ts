/* tests for entities/workout/migrations and saveWorkout — v1 -> v2, round trip, missing store. */
import { describe, expect, it } from 'vitest';
import { createMemoryDriver } from '@shared/libs/storage/testing/memory-driver';
import { createStorage, StorageError } from '@shared/libs/storage';
import { STORES } from '@shared/config/storage';
import { listWorkouts, saveWorkout } from '../api';
import type { StoredWorkout } from '../types';

const ALL = [STORES.profile, STORES.settings, STORES.bodyWeight, STORES.plan, STORES.workout];
const harness = (stores = ALL) => createStorage(createMemoryDriver(stores), stores);

const v1 = () => ({
  schemaVersion: 1,
  id: 'a',
  date: '2027-01-04',
  planDay: { planVersion: 1, week: 1, weekDay: 'mon', title: 'Грудь и спина', exerciseIds: ['bench'] },
  sets: [{ exerciseId: 'bench', weightKg: 40, reps: 8, rating: 3, pain: false }],
  comment: '',
  state: 'finished',
});

const v2 = (): StoredWorkout => ({
  ...(v1() as unknown as StoredWorkout),
  schemaVersion: 2,
  exercises: [],
  startedAt: 1_700_000_000_000,
  rest: { endsAt: 1_700_000_090_000, totalSeconds: 90 },
  currentExerciseId: 'bench',
});

describe('workout migrations', () => {
  it('a v1 record comes back as v2 with empty new fields', async () => {
    const storage = harness();
    const input = v1();
    await storage.put(STORES.workout, 'a', input);
    const [read] = await listWorkouts(storage);
    expect(read).toEqual({
      ...v1(),
      schemaVersion: 2,
      exercises: [],
      startedAt: null,
      rest: null,
      currentExerciseId: null,
    });
    expect(input).toEqual(v1());
  });

  it('saveWorkout then listWorkouts returns the same record', async () => {
    const storage = harness();
    await saveWorkout(v2(), storage);
    expect(await listWorkouts(storage)).toEqual([v2()]);
  });

  it('saveWorkout rejects unknown-store when the workout store is missing', async () => {
    const storage = harness([STORES.profile]);
    await expect(saveWorkout(v2(), storage)).rejects.toMatchObject({
      name: 'StorageError',
      code: 'unknown-store',
    });
    await expect(saveWorkout(v2(), storage)).rejects.toBeInstanceOf(StorageError);
  });
});
