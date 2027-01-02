/* entities/plan tests — FSAA entities layer checks for model-plan pure logic
   (request build, answer validation, and mapping to ready plan content). */

import { describe, expect, it } from 'vitest';
import type { Exercise } from '@entities/exercise';
import type { Profile } from '@entities/profile';
import type { PlanAnswer } from '@shared/config/plan-route';
import { PROFILE_SCHEMA_VERSION } from '@entities/profile';
import { buildPlanRequest, checkModelPlan, planFromModel } from '../model-plan';

const EXERCISES: readonly Exercise[] = [
  {
    id: 'db-press',
    name: 'Жим гантелей',
    muscleGroups: ['chest'],
    equipment: 'dumbbells',
    soreAreas: [],
    weightStepKg: 2.5,
    startingWeightKg: 20,
    repRange: { min: 6, max: 12 },
    replacementIds: [],
  },
  {
    id: 'db-row',
    name: 'Тяга гантели',
    muscleGroups: ['back'],
    equipment: 'dumbbells',
    soreAreas: [],
    weightStepKg: 2.5,
    startingWeightKg: 18,
    repRange: { min: 6, max: 12 },
    replacementIds: [],
  },
  {
    id: 'body-weight-squat',
    name: 'Приседания с собственным весом',
    muscleGroups: ['quadriceps'],
    equipment: 'body-weight',
    soreAreas: [],
    weightStepKg: null,
    startingWeightKg: null,
    repRange: { min: 10, max: 20 },
    replacementIds: [],
  },
  {
    id: 'barbell-back-squat',
    name: 'Приседания со штангой',
    muscleGroups: ['quadriceps'],
    equipment: 'barbell',
    soreAreas: ['knees'],
    weightStepKg: 2.5,
    startingWeightKg: 30,
    repRange: { min: 6, max: 10 },
    replacementIds: [],
  },
];

const profile = (overrides: Partial<Profile> = {}): Profile => ({
  schemaVersion: PROFILE_SCHEMA_VERSION,
  goal: 'mass',
  heightCm: 180,
  weightKg: 80,
  age: 30,
  experience: 'beginner',
  breakMonths: 4,
  days: ['mon', 'wed'],
  minutes: 60,
  equipment: ['dumbbells'],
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

const answer = (day1Id = 'db-press', day2Id = 'db-row'): PlanAnswer => ({
  explanation: 'ok',
  weeks: [1, 2, 3, 4].map((week) => ({
    week,
    days: [
      {
        weekDay: 'mon',
        exercises: [
          { exerciseId: day1Id, sets: 4, repMin: 8, repMax: 10, restSeconds: 90 },
          { exerciseId: 'body-weight-squat', sets: 3, repMin: 12, repMax: 15, restSeconds: 60 },
        ],
      },
      { weekDay: 'wed', exercises: [{ exerciseId: day2Id, sets: 4, repMin: 10, repMax: 12, restSeconds: 75 }] },
    ],
  })),
});

const request = (overrides: Partial<ReturnType<typeof buildPlanRequest>> = {}) => {
  const built = buildPlanRequest(profile(), EXERCISES);
  if (built === null) throw new Error('request must exist');
  return { ...built, ...overrides };
};

describe('model plan logic', () => {
  it('accepts a valid answer and maps weights from history/starting/body-weight', () => {
    const ok = checkModelPlan(answer(), request(), EXERCISES);
    expect(ok).toEqual({ ok: true });

    const ready = planFromModel(answer(), profile(), new Map([['db-press', 32]]), new Date(2027, 0, 5), EXERCISES);
    const firstDay = ready.weeks[0].days[0].exercises;
    expect(firstDay.find((item) => item.exerciseId === 'db-press')?.weightKg).toBe(32);
    expect(ready.weeks[0].days[1].exercises[0].weightKg).toBe(18);
    expect(firstDay.find((item) => item.exerciseId === 'body-weight-squat')?.weightKg).toBeNull();
  });

  it('fails with unknown-id when an exercise id is not allowed', () => {
    expect(checkModelPlan(answer('zzz'), request(), EXERCISES)).toEqual({ ok: false, reason: 'unknown-id' });
  });

  it('fails with sore-area for a knees-tagged exercise when knees are sore', () => {
    const built = buildPlanRequest(profile({ soreAreas: ['knees'] }), EXERCISES);
    if (built === null) throw new Error('request must exist');
    const withKneeExercise = { ...built, allowedExerciseIds: [...built.allowedExerciseIds, 'barbell-back-squat'] };
    expect(checkModelPlan(answer('barbell-back-squat'), withKneeExercise, EXERCISES)).toEqual({
      ok: false,
      reason: 'sore-area',
    });
  });

  it('fails with days when a week has three days but the request has two', () => {
    const bad = answer();
    bad.weeks[0].days.push({
      weekDay: 'fri',
      exercises: [{ exerciseId: 'db-row', sets: 4, repMin: 8, repMax: 10, restSeconds: 60 }],
    });
    expect(checkModelPlan(bad, request(), EXERCISES)).toEqual({ ok: false, reason: 'days' });
  });

  it('fails with duplicate when a day repeats the same exercise id', () => {
    const bad = answer();
    bad.weeks[0].days[0].exercises[1].exerciseId = 'db-press';
    expect(checkModelPlan(bad, request(), EXERCISES)).toEqual({ ok: false, reason: 'duplicate' });
  });

  it('fails with sets when sets is out of range', () => {
    const bad = answer();
    bad.weeks[0].days[0].exercises[0].sets = 7;
    expect(checkModelPlan(bad, request(), EXERCISES)).toEqual({ ok: false, reason: 'sets' });
  });

  it('fails with reps when reps are out of range', () => {
    const bad = answer();
    bad.weeks[0].days[0].exercises[0].repMax = 21;
    expect(checkModelPlan(bad, request(), EXERCISES)).toEqual({ ok: false, reason: 'reps' });
  });

  it('returns null request for doctor flags without confirmation', () => {
    const blocked = profile({
      medical: { heart: true, bloodPressure: false, surgery: false, freshInjury: false, diabetes: false, kidney: false, stomach: false },
      doctorConfirmed: false,
    });
    expect(buildPlanRequest(blocked, EXERCISES)).toBeNull();
  });

  it('builds request without copying extra profile keys like name', () => {
    const withName = { ...profile(), name: 'Alice' } as Profile & { name: string };
    const built = buildPlanRequest(withName, EXERCISES);
    if (built === null) throw new Error('request must exist');
    expect(Object.prototype.hasOwnProperty.call(built, 'name')).toBe(false);
  });
});
