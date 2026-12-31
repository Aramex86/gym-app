/* features/workout/__tests__/why — the why line (FSAA features layer, plan step 5). */
import { describe, expect, it } from 'vitest';
import type { StoredWorkout, WorkoutExercise, WorkoutSet } from '@entities/workout';
import { whyLine } from '../model/why';

function ex(weightKg: number | null, reps = 10, pain = false): WorkoutExercise {
  return { exerciseId: 'a', name: 'A', weightKg, sets: 3, reps, repRange: { min: 8, max: 12 }, weightStepKg: 2.5, pain };
}
function set(weightKg: number | null, reps = 10, rating = 3, pain = false): WorkoutSet {
  return { exerciseId: 'a', weightKg, reps, rating, pain };
}
function wo(id: string, sets: WorkoutSet[], over: Partial<StoredWorkout> = {}): StoredWorkout {
  return {
    schemaVersion: 2,
    id,
    date: '2026-01-01',
    planDay: { planVersion: 1, week: 1, weekDay: 'mon', title: 't', exerciseIds: ['a'] },
    sets,
    comment: '',
    state: 'finished',
    exercises: [],
    startedAt: null,
    rest: null,
    currentExerciseId: null,
    ...over,
  };
}
const cur = wo('cur', [], { state: 'active', date: '2026-02-01' });

describe('whyLine', () => {
  it('first time, weighted', () => {
    expect(whyLine(ex(20), cur, [])).toBe('Первый раз: 20 кг, это стартовый вес');
  });
  it('first time, own weight', () => {
    expect(whyLine(ex(null, 12), cur, [])).toBe('Первый раз: 12 повторов со своим весом');
  });
  it('pain, weighted and own weight', () => {
    const h = [wo('h', [set(40, 10, 3, true)])];
    expect(whyLine(ex(40), cur, h)).toBe('В прошлый раз болело, сегодня 40 без прибавки');
    const h2 = [wo('h', [], { exercises: [ex(null, 10, true)] })];
    expect(whyLine(ex(null, 12), cur, h2)).toBe('В прошлый раз болело, сегодня 12 без прибавки');
  });
  it('weight changed', () => {
    const h = [wo('h', [set(42.5, 10, 2), set(42.5, 10, 2)])];
    expect(whyLine(ex(45), cur, h)).toBe('В прошлый раз 42,5 кг шли легко, сегодня 45');
  });
  it('same weight, more reps', () => {
    const h = [wo('h', [set(45, 8, 4), set(45, 8, 4)])];
    expect(whyLine(ex(45, 10), cur, h)).toBe('В прошлый раз 45 кг шли тяжело, сегодня 45 на 10 раз');
  });
  it('same weight, same reps', () => {
    const h = [wo('h', [set(45, 10, 5)])];
    expect(whyLine(ex(45, 10), cur, h)).toBe('В прошлый раз 45 кг шли на пределе, сегодня снова 45');
  });
  it('own weight both', () => {
    const h = [wo('h', [set(null, 12, 1), set(null, 12, 1)])];
    expect(whyLine(ex(null, 15), cur, h)).toBe('В прошлый раз 12 повторов шли очень легко, сегодня 15');
  });
  it('mixed gives the first-time text', () => {
    const h = [wo('h', [set(null, 12)])];
    expect(whyLine(ex(20), cur, h)).toBe('Первый раз: 20 кг, это стартовый вес');
  });
  it('ignores active workouts and the current one', () => {
    const h = [wo('old', [set(30)], { state: 'active' }), wo('cur', [set(30)])];
    expect(whyLine(ex(45), cur, h)).toBe('Первый раз: 45 кг, это стартовый вес');
  });
  it('takes the newest by date then id', () => {
    const h = [wo('a', [set(30)]), wo('b', [set(35)]), wo('c', [set(20)], { date: '2025-12-01' })];
    expect(whyLine(ex(40), cur, h)).toBe('В прошлый раз 35 кг шли нормально, сегодня 40');
  });
});
