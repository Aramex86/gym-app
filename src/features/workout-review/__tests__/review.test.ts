/* tests for features/workout-review/model/review — load and accept over an in-memory storage. */
import { describe, expect, it } from 'vitest';
import { createStorage } from '@shared/libs/storage';
import { createMemoryDriver } from '@shared/libs/storage/testing/memory-driver';
import { STORES } from '@shared/config/storage';
import { readCurrentPlan, savePlanVersion, type PlanContent } from '@entities/plan';
import { listWorkouts, workoutEntry, type StoredWorkout } from '@entities/workout';
import { acceptReview, loadReview } from '../model/review';

const WORKOUT_DATE = '2027-01-05';
const ALL = [STORES.profile, STORES.settings, STORES.bodyWeight, STORES.plan, STORES.workout];
const basis = { soreAreas: [], doctorFlags: [], doctorConfirmed: false, healthDetails: '' };
const line = { exerciseId: 'bench', name: 'Жим', weightKg: 45, sets: 3, reps: 8, repRange: { min: 8, max: 10 } };
const day = (weekDay: 'mon' | 'tue') => ({ weekDay, title: 'День', exercises: [line] });
const content: PlanContent = {
  status: 'ready',
  startDate: '2027-01-04',
  weeks: ([1, 2, 3, 4] as const).map((week) => ({ week, intro: false, days: [day('mon'), day('tue')] })),
};
const active: StoredWorkout = {
  schemaVersion: 2, id: 'w1', date: WORKOUT_DATE,
  planDay: { planVersion: 1, week: 3, weekDay: 'tue', title: 'День', exerciseIds: ['bench'] },
  sets: Array.from({ length: 3 }, () => ({ exerciseId: 'bench', weightKg: 45, reps: 8, rating: 3, pain: false })),
  comment: '', state: 'active',
  exercises: [{ ...line, weightStepKg: 2.5, pain: false }],
  startedAt: 1, rest: { endsAt: 5, totalSeconds: 60 }, currentExerciseId: null,
};

const setup = async () => {
  const driver = createMemoryDriver(ALL);
  const storage = createStorage(driver, ALL);
  await savePlanVersion(content, basis, [workoutEntry(active)], storage, new Date(2027, 0, 1));
  return { driver, storage };
};

describe('loadReview', () => {
  it('none without an active workout or plan', async () => {
    const storage = createStorage(createMemoryDriver(ALL), ALL);
    expect(await loadReview(storage)).toEqual({ kind: 'none' });
  });

  it('error when a read fails', async () => {
    const { driver, storage } = await setup();
    driver.failNextRead();
    expect(await loadReview(storage)).toEqual({ kind: 'error' });
  });

  it('ready with rows and lastOfPlan false', async () => {
    const { storage } = await setup();
    const state = await loadReview(storage);
    expect(state.kind).toBe('ready');
    if (state.kind === 'ready') {
      expect(state.rows).toHaveLength(1);
      expect(state.lastOfPlan).toBe(false);
    }
  });
});

describe('acceptReview', () => {
  const ready = async (storage: Awaited<ReturnType<typeof setup>>['storage']) => {
    const state = await loadReview(storage);
    if (state.kind !== 'ready') throw new Error('expected ready');
    return state;
  };

  it('writes version + 1 and finishes the workout; version 1 stays', async () => {
    const { storage } = await setup();
    const { workout, plan, rows } = await ready(storage);
    await acceptReview({ workout, plan, rows, accepted: new Set(['bench']) }, storage, new Date(2027, 0, 5));
    const current = await readCurrentPlan(storage);
    expect(current?.version).toBe(2);
    if (current?.status === 'ready') {
      expect(current.weeks[0].days[0].exercises[0].reps).toBe(8);
      expect(current.weeks[1].days[0].exercises[0].reps).toBe(9);
    }
    const [stored] = await listWorkouts(storage);
    expect(stored.state).toBe('finished');
    expect(stored.rest).toBeNull();
    expect((await storage.list(STORES.plan)).map((e) => e.key)).toEqual(['000001', '000002']);
  });

  it('rejects and writes nothing when the write fails', async () => {
    const { driver, storage } = await setup();
    const { workout, plan, rows } = await ready(storage);
    driver.failNextWrite();
    await expect(
      acceptReview({ workout, plan, rows, accepted: new Set(['bench']) }, storage),
    ).rejects.toThrow();
    expect((await listWorkouts(storage))[0].state).toBe('active');
    expect((await readCurrentPlan(storage))?.version).toBe(1);
  });

  it('an unchecked row leaves its exercise unchanged', async () => {
    const { storage } = await setup();
    const { workout, plan, rows } = await ready(storage);
    await acceptReview({ workout, plan, rows, accepted: new Set() }, storage);
    const current = await readCurrentPlan(storage);
    expect(current?.version).toBe(2);
    if (current?.status === 'ready') expect(current.weeks).toEqual(content.status === 'ready' ? content.weeks : []);
  });
});

describe('a newer plan made while the workout was unfinished (owner decision A)', () => {
  const ready = content as Extract<PlanContent, { status: 'ready' }>;
  const newerSetup = async () => {
    const { driver, storage } = await setup();
    const lighter: PlanContent = {
      ...ready,
      weeks: ready.weeks.map((wk) => ({
        ...wk,
        days: wk.days.map((d) => ({ ...d, exercises: [{ ...line, weightKg: 20 }] })),
      })),
    };
    await savePlanVersion(lighter, basis, [], storage, new Date(2027, 0, 3));
    return { driver, storage };
  };
  const load = async (storage: Awaited<ReturnType<typeof setup>>['storage']) => {
    const state = await loadReview(storage);
    if (state.kind !== 'ready') throw new Error('expected ready');
    return state;
  };

  it('shows no rows and the newer-plan flag, over last-of-plan', async () => {
    const { storage } = await newerSetup();
    const state = await load(storage);
    expect(state.rows).toEqual([]);
    expect(state.planIsNewer).toBe(true);
    expect(state.lastOfPlan).toBe(false);
  });

  it('accept finishes the workout and leaves the new plan and its version alone', async () => {
    const { storage } = await newerSetup();
    const state = await load(storage);
    await acceptReview({ ...state, accepted: new Set(['bench']) }, storage);
    const current = await readCurrentPlan(storage);
    expect(current?.version).toBe(2);
    if (current?.status === 'ready') expect(current.weeks[1].days[0].exercises[0].weightKg).toBe(20);
    expect((await listWorkouts(storage))[0].state).toBe('finished');
  });

  it('a failed write keeps the workout active', async () => {
    const { driver, storage } = await newerSetup();
    const state = await load(storage);
    driver.failNextWrite();
    await expect(acceptReview({ ...state, accepted: new Set() }, storage)).rejects.toThrow();
    expect((await listWorkouts(storage))[0].state).toBe('active');
  });
});
