/* features/model-plan/__tests__/lastWeights — FSAA features layer tests for model-plan workout-weight extraction. */

import { describe, expect, it } from 'vitest';
import type { StoredWorkout } from '@entities/workout';
import { lastWeights } from '../model/lastWeights';

const workout = (overrides: Partial<StoredWorkout>): StoredWorkout => ({
  schemaVersion: 2,
  id: 'w-1',
  date: '2027-01-01',
  planDay: { planVersion: 1, week: 1, weekDay: 'mon', title: 'День 1', exerciseIds: [] },
  sets: [],
  comment: '',
  state: 'finished',
  exercises: [],
  startedAt: null,
  rest: null,
  currentExerciseId: null,
  ...overrides,
});

describe('lastWeights', () => {
  it('takes the newest finished/reviewed workout per exercise', () => {
    const weights = lastWeights([
      workout({
        id: 'old',
        date: '2027-01-01',
        state: 'finished',
        sets: [
          { exerciseId: 'bench', weightKg: 25, reps: 8, rating: 3, pain: false },
          { exerciseId: 'bench', weightKg: 25, reps: 8, rating: 3, pain: false },
        ],
      }),
      workout({
        id: 'new',
        date: '2027-01-02',
        state: 'reviewed',
        sets: [
          { exerciseId: 'bench', weightKg: 30, reps: 8, rating: 3, pain: false },
          { exerciseId: 'bench', weightKg: 30, reps: 7, rating: 4, pain: false },
        ],
      }),
    ]);

    expect(weights.get('bench')).toBe(30);
  });

  it('skips active workouts and null weights, and keeps first usable workout', () => {
    const weights = lastWeights([
      workout({
        id: 'old',
        date: '2027-01-01',
        state: 'finished',
        sets: [
          { exerciseId: 'row', weightKg: 20, reps: 10, rating: 3, pain: false },
          { exerciseId: 'row', weightKg: 22.5, reps: 8, rating: 4, pain: false },
        ],
      }),
      workout({
        id: 'active',
        date: '2027-01-02',
        state: 'active',
        sets: [{ exerciseId: 'row', weightKg: 40, reps: 5, rating: 5, pain: false }],
      }),
      workout({
        id: 'new',
        date: '2027-01-03',
        state: 'finished',
        sets: [
          { exerciseId: 'row', weightKg: null, reps: 12, rating: 2, pain: false },
          { exerciseId: 'curl', weightKg: 12.5, reps: 10, rating: 3, pain: false },
        ],
      }),
    ]);

    expect(weights.has('row')).toBe(true);
    expect(weights.get('row')).toBe(20);
    expect(weights.get('curl')).toBe(12.5);
  });
});
