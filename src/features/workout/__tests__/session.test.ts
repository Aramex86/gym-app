/* features/workout/__tests__/session — pure session rules (FSAA features layer, plan step 4). */
import { describe, expect, it } from 'vitest';
import type { StoredPlan } from '@entities/plan';
import type { StoredWorkout, WorkoutExercise } from '@entities/workout';
import {
  elapsedMinutes,
  exerciseState,
  extendRest,
  finishSet,
  correctSet,
  clearRest,
  draftKey,
  isStarted,
  nextTarget,
  pickWorkout,
  togglePain,
} from '../model/session';

const NOW = new Date(2026, 0, 5, 10, 0, 0); // Monday, plan day of week 1

function exercise(id: string, sets: number, weightKg: number | null = 45): WorkoutExercise {
  return {
    exerciseId: id,
    name: id,
    weightKg,
    sets,
    reps: 10,
    repRange: { min: 8, max: 12 },
    weightStepKg: 2.5,
    pain: false,
  };
}

function workout(overrides: Partial<StoredWorkout> = {}): StoredWorkout {
  const exercises = [exercise('a', 4), exercise('b', 3), exercise('c', 2)];
  return {
    schemaVersion: 2,
    id: 'w-1',
    date: '2026-01-05',
    planDay: {
      planVersion: 1,
      week: 1,
      weekDay: 'mon',
      title: 'День',
      exerciseIds: ['a', 'b', 'c'],
    },
    sets: [],
    comment: '',
    state: 'active',
    exercises,
    startedAt: NOW.getTime(),
    rest: null,
    currentExerciseId: 'a',
    ...overrides,
  };
}

function plan(version = 1): StoredPlan {
  const day = {
    weekDay: 'mon' as const,
    title: 'Ноги',
    exercises: [
      { exerciseId: 'zz-missing', name: 'Жим', weightKg: 45, sets: 3, reps: 10, repRange: { min: 8, max: 12 } },
      { exerciseId: 'zz-body', name: 'Отжимания', weightKg: null, sets: 3, reps: 8, repRange: { min: 6, max: 10 } },
    ],
  };
  return {
    schemaVersion: 1,
    version,
    createdOn: '2026-01-01',
    basis: { soreAreas: [], doctorFlags: [], doctorConfirmed: false, healthDetails: '' },
    status: 'ready',
    startDate: '2026-01-05',
    weeks: [1, 2, 3, 4].map((week) => ({
      week: week as 1 | 2 | 3 | 4,
      intro: week < 3,
      days: [day],
    })),
  };
}

describe('pickWorkout', () => {
  it('continues an active record from yesterday even with a newer plan version', () => {
    const old = workout({ date: '2026-01-04' });
    const pick = pickWorkout(plan(2), [old], NOW);
    expect(pick).toEqual({ kind: 'continue', workout: old });
  });

  it('builds a new unsaved workout on a plan day with no workouts', () => {
    const pick = pickWorkout(plan(), [], NOW);
    expect(pick.kind).toBe('new');
    if (pick.kind !== 'new') return;
    expect(pick.workout.sets).toHaveLength(0);
    expect(pick.workout.startedAt).toBe(NOW.getTime());
    expect(pick.workout.currentExerciseId).toBe('zz-missing');
  });

  it('uses the fallback step for a weighted exercise missing in the catalogue and null for body weight', () => {
    const pick = pickWorkout(plan(), [], NOW);
    if (pick.kind !== 'new') throw new Error('expected new');
    expect(pick.workout.exercises.map((e) => e.weightStepKg)).toEqual([2.5, null]);
  });

  it('gives none on a rest day', () => {
    expect(pickWorkout(plan(), [], new Date(2026, 0, 6, 10))).toEqual({ kind: 'none' });
  });

  it('gives none when a workout is already finished today', () => {
    const done = workout({ state: 'finished' });
    expect(pickWorkout(plan(), [done], NOW)).toEqual({ kind: 'none' });
  });

  it('gives broken for an active record without exercises', () => {
    expect(pickWorkout(plan(), [workout({ exercises: [] })], NOW)).toEqual({ kind: 'broken' });
  });

  it('gives none for a not-enough plan', () => {
    const notEnough: StoredPlan = { ...plan(), status: 'not-enough' } as StoredPlan;
    expect(pickWorkout(notEnough, [], NOW)).toEqual({ kind: 'none' });
  });
});

describe('finishSet', () => {
  const draft = { weightKg: 45, reps: 10, rating: 3 } as const;

  it('stores a 90 s rest when sets are left (set 1 of 4)', () => {
    const next = finishSet(workout(), 0, draft, NOW.getTime());
    expect(next.rest).toEqual({ endsAt: NOW.getTime() + 90000, totalSeconds: 90 });
  });

  it('stores no rest on the last set (set 4 of 4)', () => {
    let w = workout();
    for (let i = 0; i < 4; i += 1) w = finishSet(w, 0, draft, NOW.getTime());
    expect(w.rest).toBeNull();
  });

  it('throws on a closed exercise', () => {
    let w = workout();
    for (let i = 0; i < 4; i += 1) w = finishSet(w, 0, draft, NOW.getTime());
    expect(() => finishSet(w, 0, draft, NOW.getTime())).toThrow(RangeError);
  });

  it('carries the done weight over and keeps plan reps', () => {
    const w = finishSet(workout(), 0, { weightKg: 47.5, reps: 12, rating: 4 }, NOW.getTime());
    const { prefill } = exerciseState(w, 0);
    expect(prefill.weightKg).toBe(47.5);
    expect(prefill.reps).toBe(10);
  });
});

describe('correctSet', () => {
  it('changes set 1 only', () => {
    let w = workout({ exercises: [exercise('a', 3)] });
    for (let i = 0; i < 3; i += 1) w = finishSet(w, 0, { weightKg: 45, reps: 10, rating: 3 }, 0);
    const next = correctSet(w, 0, { weightKg: 50, reps: 9, rating: 5 });
    expect(next.sets[0]).toMatchObject({ weightKg: 50, reps: 9, rating: 5 });
    expect(next.sets[1]).toEqual(w.sets[1]);
    expect(next.sets[2]).toEqual(w.sets[2]);
  });
});

describe('draftKey', () => {
  it('changes when a correction changes the weight the open set is prefilled with', () => {
    let w = workout({ exercises: [exercise('a', 3)] });
    w = finishSet(w, 0, { weightKg: 45, reps: 10, rating: 3 }, 0);
    const before = exerciseState(w, 0);
    const after = exerciseState(correctSet(w, 0, { weightKg: 50, reps: 10, rating: 3 }), 0);
    expect(after.prefill.weightKg).toBe(50);
    expect(draftKey(after)).not.toBe(draftKey(before));
  });

  it('stays the same when a rating-only correction leaves the prefill alone (the draft is kept)', () => {
    const w = finishSet(workout({ exercises: [exercise('a', 3)] }), 0, { weightKg: 45, reps: 10, rating: 3 }, 0);
    const corrected = correctSet(w, 0, { weightKg: 45, reps: 10, rating: 5 });
    expect(corrected.sets[0].rating).toBe(5);
    expect(draftKey(exerciseState(corrected, 0))).toBe(draftKey(exerciseState(w, 0)));
  });
});

describe('togglePain', () => {
  it('before the first set closes the exercise, starts the workout and clears rest', () => {
    const w = togglePain(workout({ rest: { endsAt: 1, totalSeconds: 90 } }), 1);
    expect(exerciseState(w, 1).left).toBe(0);
    expect(isStarted(w)).toBe(true);
    expect(w.rest).toBeNull();
  });

  it('a second toggle gives back the remaining sets', () => {
    let w = finishSet(workout(), 0, { weightKg: 45, reps: 10, rating: 3 }, 0);
    w = togglePain(togglePain(w, 0), 0);
    expect(exerciseState(w, 0).left).toBe(3);
  });
});

describe('extendRest', () => {
  it('adds 30 000 ms and 30 s', () => {
    const w = workout({ rest: { endsAt: 100000, totalSeconds: 90 } });
    expect(extendRest(w, 30).rest).toEqual({ endsAt: 130000, totalSeconds: 120 });
  });
});

describe('clearRest', () => {
  it('drops the rest it was started for and keeps a newer one', () => {
    const w = workout({ rest: { endsAt: 100000, totalSeconds: 90 } });
    expect(clearRest(w, 100000).rest).toBeNull();
    expect(clearRest(w, 50000)).toBe(w);
  });
});

describe('nextTarget', () => {
  it('on the last exercise returns the first open earlier one', () => {
    let w = workout({ exercises: [exercise('a', 1), exercise('b', 1), exercise('c', 1)] });
    w = finishSet(w, 0, { weightKg: 45, reps: 10, rating: 3 }, 0);
    expect(nextTarget(w, 2)).toBe(1);
  });

  it('returns null when all are closed', () => {
    let w = workout({ exercises: [exercise('a', 1), exercise('b', 1)] });
    w = finishSet(w, 0, { weightKg: 45, reps: 10, rating: 3 }, 0);
    w = finishSet(w, 1, { weightKg: 45, reps: 10, rating: 3 }, 0);
    expect(nextTarget(w, 1)).toBeNull();
  });
});

describe('elapsedMinutes', () => {
  it('returns 18 eighteen minutes after the start', () => {
    expect(elapsedMinutes(workout(), new Date(NOW.getTime() + 18 * 60000))).toBe(18);
  });

  it('returns null on the next day', () => {
    expect(elapsedMinutes(workout(), new Date(2026, 0, 6, 10))).toBeNull();
  });
});
