/* features/model-plan/__tests__/useModelPlan — FSAA features layer tests for model-plan flow controller logic. */

import { describe, expect, it, vi } from 'vitest';
import { PROFILE_SCHEMA_VERSION, type Profile } from '@entities/profile';
import { requestPlan, type ModelResult } from '@entities/model-gateway';
import type { PlanContent } from '@entities/plan';
import { readSettings, saveAccessCode } from '@entities/settings';
import { listWorkouts, saveWorkout, type StoredWorkout } from '@entities/workout';
import { STORES } from '@shared/config/storage';
import type { PlanAnswer } from '@shared/config/plan-route';
import { createStorage } from '@shared/libs/storage';
import { createMemoryDriver } from '@shared/libs/storage/testing/memory-driver';
import { createModelPlanController, type ModelPlanPhase } from '../model/useModelPlan';

const ALL = [STORES.profile, STORES.settings, STORES.bodyWeight, STORES.plan, STORES.workout] as const;

const profile = (overrides: Partial<Profile> = {}): Profile => ({
  schemaVersion: PROFILE_SCHEMA_VERSION,
  goal: 'mass',
  heightCm: 180,
  weightKg: 80,
  age: 30,
  experience: 'beginner',
  breakMonths: 0,
  days: ['mon'],
  minutes: 60,
  equipment: ['barbell'],
  soreAreas: [],
  medical: {
    heart: false,
    bloodPressure: false,
    surgery: false,
    freshInjury: false,
    diabetes: false,
    kidney: false,
    stomach: false,
  },
  doctorConfirmed: true,
  healthDetails: '',
  ...overrides,
});

const validAnswer = (exerciseId = 'barbell-bench-press'): PlanAnswer => ({
  explanation: 'ok',
  weeks: [1, 2, 3, 4].map((week) => ({
    week,
    days: [{ weekDay: 'mon', exercises: [{ exerciseId, sets: 4, repMin: 8, repMax: 10, restSeconds: 90 }] }],
  })),
});

const json = (status: number, body: unknown): Response =>
  new Response(JSON.stringify(body), { status, headers: { 'content-type': 'application/json' } });

const workout = (overrides: Partial<StoredWorkout>): StoredWorkout => ({
  schemaVersion: 2,
  id: 'w-1',
  date: '2027-01-01',
  planDay: { planVersion: 1, week: 1, weekDay: 'mon', title: 'День 1', exerciseIds: ['barbell-bench-press'] },
  sets: [{ exerciseId: 'barbell-bench-press', weightKg: 42.5, reps: 8, rating: 3, pain: false }],
  comment: '',
  state: 'reviewed',
  exercises: [],
  startedAt: null,
  rest: null,
  currentExerciseId: null,
  ...overrides,
});

const flush = async (): Promise<void> => {
  await Promise.resolve();
  await Promise.resolve();
};

const waitForPhase = async (
  controller: ReturnType<typeof createModelPlanController>,
  phase: ModelPlanPhase,
): Promise<void> => {
  for (let i = 0; i < 30; i += 1) {
    if (controller.getSnapshot().phase === phase) return;
    await flush();
  }
  throw new Error(`phase "${phase}" was not reached`);
};

async function createHarness(
  fetchImpl: typeof fetch,
  options: { profile?: Profile; hasCurrentPlan?: boolean; fallback?: () => Promise<boolean> } = {},
): Promise<{
  controller: ReturnType<typeof createModelPlanController>;
  storage: ReturnType<typeof createStorage>;
  fetchMock: ReturnType<typeof vi.fn<typeof fetch>>;
  fallback: ReturnType<typeof vi.fn>;
}> {
  const driver = createMemoryDriver(ALL);
  const storage = createStorage(driver, ALL);
  const profileValue = options.profile ?? profile();
  const fetchMock = vi.fn(fetchImpl);
  const fallback = vi.fn(options.fallback ?? (async () => true));
  const hasCurrentPlan = options.hasCurrentPlan ?? false;
  const source = {
    profile: profileValue,
    basis: { soreAreas: [], doctorFlags: [], doctorConfirmed: profileValue.doctorConfirmed, healthDetails: '' },
    hasCurrentPlan,
    save: async (content: Extract<PlanContent, { status: 'ready' }>) => {
      await storage.put(STORES.plan, 'model', content);
    },
    fallback,
  };

  const controller = createModelPlanController(source, {
    readSettings: () => readSettings(storage),
    saveAccessCode: (code) => saveAccessCode(code, storage),
    listWorkouts: () => listWorkouts(storage),
    requestPlan: (request, code, _fetch, signal): Promise<ModelResult<PlanAnswer>> =>
      requestPlan(request, code, fetchMock as typeof fetch, signal),
    now: () => new Date(2027, 0, 5),
  });

  await saveWorkout(workout({}), storage);

  return { controller, storage, fetchMock, fallback };
}

describe('createModelPlanController', () => {
  it('goes to review on a valid answer and accept writes', async () => {
    const { controller, storage } = await createHarness(async () => json(200, validAnswer()));
    await saveAccessCode('secret', storage);

    await controller.start();
    expect(controller.getSnapshot().phase).toBe('review');
    await controller.accept();
    expect(controller.getSnapshot().phase).toBe('done');
    expect(await storage.get(STORES.plan, 'model')).toMatchObject({ status: 'ready' });
  });

  it('unknown exercise id fails and accept does not write', async () => {
    const { controller, storage } = await createHarness(async () => json(200, validAnswer('unknown-id')));
    await saveAccessCode('secret', storage);
    const before = JSON.stringify(await storage.list(STORES.plan));

    await controller.start();
    expect(controller.getSnapshot()).toMatchObject({ phase: 'failed', errorKind: 'invalid_answer' });
    await controller.accept();
    expect(JSON.stringify(await storage.list(STORES.plan))).toBe(before);
  });

  it('exercise for sore area fails and accept does not write', async () => {
    const { controller, storage } = await createHarness(
      async () => json(200, validAnswer('barbell-bench-press')),
      { profile: profile({ soreAreas: ['shoulders'] }) },
    );
    await saveAccessCode('secret', storage);
    const before = JSON.stringify(await storage.list(STORES.plan));

    await controller.start();
    expect(controller.getSnapshot()).toMatchObject({ phase: 'failed', errorKind: 'invalid_answer' });
    await controller.accept();
    expect(JSON.stringify(await storage.list(STORES.plan))).toBe(before);
  });

  it('answer with weight field fails and accept does not write', async () => {
    const weighted = {
      ...validAnswer(),
      weeks: [
        {
          week: 1,
          days: [
            {
              weekDay: 'mon',
              exercises: [
                {
                  exerciseId: 'barbell-bench-press',
                  sets: 4,
                  repMin: 8,
                  repMax: 10,
                  restSeconds: 90,
                  weightKg: 55,
                },
              ],
            },
          ],
        },
        ...validAnswer().weeks.slice(1),
      ],
    };
    const { controller, storage } = await createHarness(async () => json(200, weighted));
    await saveAccessCode('secret', storage);
    const before = JSON.stringify(await storage.list(STORES.plan));

    await controller.start();
    expect(controller.getSnapshot()).toMatchObject({ phase: 'failed', errorKind: 'invalid_answer' });
    await controller.accept();
    expect(JSON.stringify(await storage.list(STORES.plan))).toBe(before);
  });

  it('too many days in the answer fails and accept does not write', async () => {
    const bad = {
      ...validAnswer(),
      weeks: validAnswer().weeks.map((week) => ({
        ...week,
        days: [
          ...week.days,
          { weekDay: 'tue', exercises: [{ exerciseId: 'barbell-bench-press', sets: 4, repMin: 8, repMax: 10, restSeconds: 90 }] },
        ],
      })),
    };
    const { controller, storage } = await createHarness(async () => json(200, bad));
    await saveAccessCode('secret', storage);
    const before = JSON.stringify(await storage.list(STORES.plan));

    await controller.start();
    expect(controller.getSnapshot()).toMatchObject({ phase: 'failed', errorKind: 'invalid_answer' });
    await controller.accept();
    expect(JSON.stringify(await storage.list(STORES.plan))).toBe(before);
  });

  it('timeout from gateway goes to failed with timeout kind', async () => {
    const { controller, storage } = await createHarness(async () => json(504, { error: 'timeout' }));
    await saveAccessCode('secret', storage);

    await controller.start();
    expect(controller.getSnapshot()).toMatchObject({ phase: 'failed', errorKind: 'timeout' });
  });

  it('does not call fetch until submitCode when no stored code', async () => {
    const { controller, fetchMock, storage } = await createHarness(async () => json(200, validAnswer()));

    await controller.start();
    expect(controller.getSnapshot()).toMatchObject({ phase: 'need-code', codeRejected: false });
    expect(fetchMock).not.toHaveBeenCalled();

    await controller.submitCode('secret');
    expect(fetchMock).toHaveBeenCalledTimes(1);
    expect(controller.getSnapshot().phase).toBe('review');
    expect((await readSettings(storage)).accessCode).toBe('secret');
  });

  it('wrong code returns to need-code and clears stored code', async () => {
    const { controller, storage } = await createHarness(async () => json(401, { error: 'wrong_code' }));
    await saveAccessCode('bad', storage);

    await controller.start();
    expect(controller.getSnapshot()).toMatchObject({ phase: 'need-code', codeRejected: true });
    expect((await readSettings(storage)).accessCode).toBeNull();
  });

  it('cancel during waiting ignores a later response and writes nothing', async () => {
    let resolveFetch: ((value: Response) => void) | null = null;
    const fetchImpl = vi.fn(async () => new Promise<Response>((resolve) => { resolveFetch = resolve; }));
    const { controller, storage } = await createHarness(fetchImpl as unknown as typeof fetch);
    await saveAccessCode('secret', storage);
    const before = JSON.stringify(await storage.list(STORES.plan));

    const started = controller.start();
    await waitForPhase(controller, 'waiting');

    controller.cancel();
    const release = resolveFetch as ((value: Response) => void) | null;
    if (release === null) throw new Error('fetch was not called');
    release(json(200, validAnswer()));
    await started;
    await flush();

    expect(controller.getSnapshot().phase).toBe('cancelled');
    expect(JSON.stringify(await storage.list(STORES.plan))).toBe(before);
  });

  it('decline keeps plan store byte-identical when current plan exists', async () => {
    const { controller, storage, fallback } = await createHarness(async () => json(200, validAnswer()), { hasCurrentPlan: true });
    await saveAccessCode('secret', storage);
    await storage.put(STORES.plan, 'existing', { keep: true });
    const before = JSON.stringify(await storage.list(STORES.plan));

    await controller.start();
    expect(controller.getSnapshot().phase).toBe('review');
    await controller.decline();

    expect(controller.getSnapshot().phase).toBe('done');
    expect(JSON.stringify(await storage.list(STORES.plan))).toBe(before);
    expect(fallback).not.toHaveBeenCalled();
  });

  it('decline without current plan goes to failed when fallback save returns false and retry can recover', async () => {
    const fallback = vi.fn<() => Promise<boolean>>()
      .mockResolvedValueOnce(false)
      .mockResolvedValueOnce(true);
    const { controller, storage } = await createHarness(async () => json(200, validAnswer()), { fallback });
    await saveAccessCode('secret', storage);
    const before = JSON.stringify(await storage.list(STORES.plan));

    await controller.start();
    expect(controller.getSnapshot().phase).toBe('review');

    await controller.decline();
    expect(controller.getSnapshot()).toMatchObject({ phase: 'failed', errorKind: 'server' });
    expect(JSON.stringify(await storage.list(STORES.plan))).toBe(before);

    await controller.retry();
    expect(controller.getSnapshot().phase).toBe('done');
    expect(fallback).toHaveBeenCalledTimes(2);
    expect(JSON.stringify(await storage.list(STORES.plan))).toBe(before);
  });

  it('doctor-unconfirmed flag blocks immediately and fetch is never called', async () => {
    const { controller, fetchMock } = await createHarness(
      async () => json(200, validAnswer()),
      { profile: profile({ medical: { ...profile().medical, heart: true }, doctorConfirmed: false }) },
    );

    await controller.start();
    expect(controller.getSnapshot().phase).toBe('blocked');
    expect(fetchMock).not.toHaveBeenCalled();
  });
});
