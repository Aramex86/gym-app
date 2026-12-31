/* tests for features/today/model/today — card states, week strip and growth with fixed dates. */
import { describe, expect, it } from 'vitest';
import type { PlanDay, StoredPlan } from '@entities/plan';
import { WORKOUT_SCHEMA_VERSION, type StoredWorkout } from '@entities/workout';
import { buildToday, exerciseCount, findGrowth, longDate, repsWord, sessionTime, weekStrip } from '../model/today';

const BENCH = 'barbell-bench-press';
const exercise = (exerciseId: string, name: string, weightKg: number | null, reps: number) => ({
  exerciseId,
  name,
  weightKg,
  sets: 3,
  reps,
  repRange: { min: reps, max: reps + 4 },
});
const chest: PlanDay = {
  weekDay: 'mon',
  title: 'Грудь и спина',
  exercises: [exercise(BENCH, 'Жим штанги лёжа', 45, 8), exercise('row', 'Тяга', 30, 10)],
};
const legs: PlanDay = { weekDay: 'wed', title: 'Ноги и пресс', exercises: [exercise('squat', 'Присед', 50, 8)] };
const weeks = ([1, 2, 3, 4] as const).map((week) => ({ week, intro: week <= 2, days: [chest, legs] }));
const PLAN: StoredPlan = {
  schemaVersion: 1,
  version: 1,
  createdOn: '2026-12-30',
  basis: { soreAreas: [], doctorFlags: [], doctorConfirmed: false, healthDetails: '' },
  status: 'ready',
  startDate: '2027-01-04',
  weeks,
};
const NOT_ENOUGH: StoredPlan = { ...PLAN, status: 'not-enough' } as StoredPlan;
const MINUTES = 60;
const d = (y: number, m: number, day: number) => new Date(y, m - 1, day);

const workout = (partial: Partial<StoredWorkout>): StoredWorkout => ({
  schemaVersion: WORKOUT_SCHEMA_VERSION,
  id: 'w1',
  date: '2027-01-04',
  planDay: { planVersion: 1, week: 1, weekDay: 'mon', title: 'Грудь и спина', exerciseIds: [BENCH, 'row'] },
  sets: [],
  comment: '',
  state: 'finished',
  exercises: [],
  startedAt: null,
  rest: null,
  currentExerciseId: null,
  ...partial,
});
const sets = (weights: (number | null)[], reps = 8, exerciseId = BENCH) =>
  weights.map((weightKg) => ({ exerciseId, weightKg, reps, rating: 3, pain: false }));
const card = (today: Date, workouts: StoredWorkout[] = [], plan: StoredPlan = PLAN) =>
  buildToday({ plan, minutes: MINUTES, workouts, today }).card;

describe('buildToday card', () => {
  it('training day', () => {
    expect(card(d(2027, 1, 11))).toEqual({
      title: 'Грудь и спина',
      details: '2 упражнения, около часа',
      action: { label: 'Начать тренировку', to: '/workout' },
    });
  });

  it('rest day names the next training day', () => {
    expect(card(d(2027, 1, 12))).toEqual({
      title: 'День отдыха',
      details: 'Следующая: Ноги и пресс, среда, 13 января',
      action: null,
    });
  });

  it('finished today', () => {
    expect(card(d(2027, 1, 11), [workout({ date: '2027-01-11' })])).toEqual({
      title: 'Готово на сегодня',
      details: 'Следующая: Ноги и пресс, среда, 13 января',
      action: null,
    });
  });

  it('started workout continues on a later day', () => {
    expect(card(d(2027, 1, 12), [workout({ date: '2027-01-11', state: 'active' })])).toEqual({
      title: 'Грудь и спина',
      details: '2 упражнения, около часа',
      action: { label: 'Продолжить тренировку', to: '/workout' },
    });
  });

  it('first day of the plan', () => {
    expect(card(d(2027, 1, 4)).action).toEqual({ label: 'Начать тренировку', to: '/workout' });
  });

  it('before the start, also on a chosen week day', () => {
    expect(card(d(2027, 1, 2))).toEqual({
      title: 'День отдыха',
      details: 'Следующая: Грудь и спина, понедельник, 4 января',
      action: null,
    });
    expect(card(d(2026, 12, 28)).title).toBe('День отдыха');
    expect(card(d(2026, 12, 28)).action).toBeNull();
  });

  it('last training day finished: nothing left', () => {
    expect(card(d(2027, 1, 27), [workout({ date: '2027-01-27' })])).toEqual({
      title: 'Готово на сегодня',
      details: 'Тренировок в плане больше нет',
      action: null,
    });
  });

  it('last day inside the window is a rest day', () => {
    expect(card(d(2027, 1, 31))).toEqual({
      title: 'День отдыха',
      details: 'Тренировок в плане больше нет',
      action: null,
    });
  });

  it('plan over at start + 28 days', () => {
    expect(card(d(2027, 2, 1))).toEqual({
      title: 'План закончился',
      details: '4 недели позади',
      action: { label: 'Открыть план', to: '/plan' },
    });
  });

  it('not enough exercises', () => {
    expect(card(d(2027, 1, 11), [], NOT_ENOUGH)).toEqual({
      title: 'Не хватает упражнений',
      details: 'Добавь оборудование или проверь, что беречь.',
      action: { label: 'Выбрать оборудование', to: '/onboarding?step=4' },
    });
  });

  it('invalid start date throws RangeError', () => {
    expect(() => card(d(2027, 1, 11), [], { ...PLAN, startDate: 'bad' } as StoredPlan)).toThrow(RangeError);
  });
});

describe('weekStrip', () => {
  it('Mon..Sun with today and dots', () => {
    const strip = weekStrip(d(2027, 1, 12), PLAN);
    expect(strip.map((s) => s.label)).toEqual(['Пн', 'Вт', 'Ср', 'Чт', 'Пт', 'Сб', 'Вс']);
    expect(strip.map((s) => s.day)).toEqual([11, 12, 13, 14, 15, 16, 17]);
    expect(strip.filter((s) => s.today).map((s) => s.day)).toEqual([12]);
    expect(strip.filter((s) => s.workout).map((s) => s.day)).toEqual([11, 13]);
  });

  it('no dots for a not-enough plan', () => {
    expect(weekStrip(d(2027, 1, 12), NOT_ENOUGH).some((s) => s.workout)).toBe(false);
  });

  it('crosses a month end', () => {
    expect(weekStrip(d(2026, 12, 31), PLAN).map((s) => s.day)).toEqual([28, 29, 30, 31, 1, 2, 3]);
  });
});

describe('findGrowth', () => {
  const today = '2027-01-11';
  it('more weight', () => {
    const last = workout({ sets: sets([42.5, 42.5, 40]) });
    expect(findGrowth(chest, [last], today)).toEqual({
      caption: 'Сегодня тяжелее: жим штанги лёжа',
      value: '42,5 → 45 кг',
      to: '/plan',
    });
  });

  it('same weight, more reps', () => {
    const last = workout({ sets: sets([45, 45, 45], 8) });
    const day = { ...chest, exercises: [{ ...chest.exercises[0], reps: 9 }] };
    expect(findGrowth(day, [last], today)?.value).toBe('8 → 9 повторов');
  });

  it('the first exercise in order wins', () => {
    const last = workout({ sets: [...sets([40]), ...sets([25], 8, 'row')] });
    expect(findGrowth(chest, [last], today)?.value).toBe('40 → 45 кг');
  });

  it('no row when the plan weight is lower', () => {
    expect(findGrowth(chest, [workout({ sets: sets([50]) })], today)).toBeNull();
  });

  it('ignores an active workout', () => {
    expect(findGrowth(chest, [workout({ sets: sets([40]), state: 'active' })], today)).toBeNull();
  });

  it('no row without an earlier workout', () => {
    expect(findGrowth(chest, [], today)).toBeNull();
  });

  it('ignores a workout dated today', () => {
    expect(findGrowth(chest, [workout({ date: today, sets: sets([40]) })], today)).toBeNull();
  });
});

describe('text helpers', () => {
  it('sessionTime', () => {
    expect([45, 60, 75, 90].map(sessionTime)).toEqual([
      'около 45 минут',
      'около часа',
      'около 75 минут',
      'около полутора часов',
    ]);
    expect(sessionTime(50)).toBe('около 50 минут');
  });

  it('exerciseCount', () => {
    expect([1, 4, 5, 11, 21].map(exerciseCount)).toEqual([
      '1 упражнение',
      '4 упражнения',
      '5 упражнений',
      '11 упражнений',
      '21 упражнение',
    ]);
  });

  it('repsWord', () => {
    expect([1, 3, 9, 12].map(repsWord)).toEqual(['повтор', 'повтора', 'повторов', 'повторов']);
  });

  it('longDate', () => {
    expect(longDate('2026-12-30')).toBe('среда, 30 декабря');
  });
});
