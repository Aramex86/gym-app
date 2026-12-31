/* tests for features/workout-review/model/changes — pure review rows, applyRows and hasLaterDay. */
import { describe, expect, it } from 'vitest';
import type { PlanDay, StoredPlan } from '@entities/plan';
import type { StoredWorkout, WorkoutExercise, WorkoutSet } from '@entities/workout';
import { applyRows, buildRows, hasLaterDay } from '../model/changes';

/** Tuesday of plan week 1; feeds the fixture and the assertions. */
const WORKOUT_DATE = '2027-01-05';
const START = '2027-01-04';

const exercise = (over: Partial<WorkoutExercise> = {}): WorkoutExercise => ({
  exerciseId: 'bench', name: 'Жим', weightKg: 45, sets: 3, reps: 8,
  repRange: { min: 8, max: 10 }, weightStepKg: 2.5, pain: false, ...over,
});
const sets = (n: number, weightKg: number | null, reps: number, rating: number, id = 'bench'): WorkoutSet[] =>
  Array.from({ length: n }, () => ({ exerciseId: id, weightKg, reps, rating, pain: false }));
const workout = (over: Partial<StoredWorkout> = {}): StoredWorkout => ({
  schemaVersion: 2, id: 'w2', date: WORKOUT_DATE,
  planDay: { planVersion: 1, week: 3, weekDay: 'tue', title: 'День', exerciseIds: ['bench'] },
  sets: [], comment: '', state: 'active', exercises: [exercise()],
  startedAt: 1, rest: null, currentExerciseId: null, ...over,
});

describe('buildRows', () => {
  it('avg rating 3 at 45 x 8 gives reps 8 -> 9', () => {
    const [row] = buildRows(workout({ sets: sets(3, 45, 8, 3) }), []);
    expect(row.kind).toBe('reps');
    expect(row.text).toBe('8 → 9 повторов');
    expect(row.next).toEqual({ weightKg: 45, reps: 9 });
  });

  it('avg rating 2 at 40 x 8 gives 40 -> 42,5 кг', () => {
    const w = workout({ exercises: [exercise({ weightKg: 40 })], sets: sets(3, 40, 8, 2) });
    const [row] = buildRows(w, []);
    expect(row.kind).toBe('weight');
    expect(row.text).toBe('40 → 42,5 кг');
  });

  it('pain without a drop gives kind null and the pain text', () => {
    const w = workout({ exercises: [exercise({ pain: true })], sets: sets(2, 47.5, 8, 3) });
    const [row] = buildRows(w, []);
    expect(row.kind).toBeNull();
    expect(row.text).toBe('Болело, без прибавки');
    expect(row.next).toBeNull();
  });

  it('pain with lower weight and reps gives a swap row', () => {
    const w = workout({ exercises: [exercise({ pain: true })], sets: sets(2, 42.5, 6, 4) });
    const [row] = buildRows(w, []);
    expect(row.kind).toBe('swap');
    expect(row.next).toEqual({ weightKg: 42.5, reps: 6 });
  });

  it('pain with zero sets gives the pain text and kind null', () => {
    const [row] = buildRows(workout({ exercises: [exercise({ pain: true })] }), []);
    expect(row).toMatchObject({ text: 'Болело, без прибавки', kind: null, next: null });
  });

  it('an exercise without sets stays as it is', () => {
    const [row] = buildRows(workout(), []);
    expect(row).toMatchObject({ text: 'Без изменений', kind: null, next: null });
  });

  it('missed reps keep the planned reps', () => {
    const [row] = buildRows(workout({ sets: sets(3, 45, 6, 3) }), []);
    expect(row).toMatchObject({ kind: null, next: null, text: 'Без изменений' });
  });

  it('more reps than planned count as the working reps', () => {
    const [row] = buildRows(workout({ sets: sets(3, 45, 9, 3) }), []);
    expect(row.next).toEqual({ weightKg: 45, reps: 10 });
  });

  it('pain with 0 reps never plans fewer than 1 rep', () => {
    const w = workout({ exercises: [exercise({ pain: true })], sets: sets(1, 45, 0, 5) });
    const [row] = buildRows(w, []);
    expect(row.next).toEqual({ weightKg: 45, reps: 1 });
  });

  it('missed reps after a hard workout lowers the weight by 10 %', () => {
    const previous = workout({
      id: 'w1', date: '2026-12-29', state: 'finished',
      sets: sets(3, 40, 8, 5),
    });
    const w = workout({ exercises: [exercise({ weightKg: 40 })], sets: sets(3, 40, 7, 4) });
    const [row] = buildRows(w, [previous, w]);
    expect(row.kind).toBe('weight');
    expect(row.next?.weightKg).toBe(35);
  });

  it('never lowers below one step', () => {
    const previous = workout({
      id: 'w1', date: '2026-12-29', state: 'finished',
      exercises: [exercise({ weightKg: 2.5 })], sets: sets(3, 2.5, 8, 5),
    });
    const w = workout({ exercises: [exercise({ weightKg: 2.5 })], sets: sets(3, 2.5, 7, 4) });
    const [row] = buildRows(w, [previous, w]);
    expect(row.next?.weightKg ?? 2.5).toBe(2.5);
    expect(row.text).not.toContain('0 кг');
  });
});

const lines = (id: string) => [
  { exerciseId: id, name: id, weightKg: 45, sets: 3, reps: 8, repRange: { min: 8, max: 10 } },
  { exerciseId: 'other', name: 'other', weightKg: 20, sets: 3, reps: 10, repRange: { min: 8, max: 12 } },
];
const day = (weekDay: PlanDay['weekDay'], id: string): PlanDay => ({ weekDay, title: weekDay, exercises: lines(id) });
const plan = (): StoredPlan & { status: 'ready' } => ({
  schemaVersion: 1, version: 1, createdOn: '2027-01-01',
  basis: { soreAreas: [], doctorFlags: [], doctorConfirmed: false, healthDetails: '' },
  status: 'ready', startDate: START,
  weeks: ([1, 2, 3, 4] as const).map((week) => ({
    week, intro: week <= 2, days: [day('mon', 'bench'), day('tue', 'bench')],
  })),
});

describe('applyRows', () => {
  const row = { exerciseId: 'bench', name: 'Жим', text: '', kind: 'weight' as const, next: { weightKg: 50, reps: 9 } };

  it('changes days after the workout date only', () => {
    const input = plan();
    const result = applyRows(input, WORKOUT_DATE, [row]);
    if (result.status !== 'ready') throw new Error('expected ready');
    expect(result.startDate).toBe(START);
    expect(result.weeks).toHaveLength(4);
    expect(result.weeks[0].days).toEqual(input.weeks[0].days);
    expect(result.weeks[1].days[0].exercises[0]).toMatchObject({ weightKg: 50, reps: 9 });
    expect(result.weeks[1].days[0].exercises[1]).toEqual(input.weeks[1].days[0].exercises[1]);
    expect(input.weeks[1].days[0].exercises[0].weightKg).toBe(45);
  });

  it('pain has no more weight and no more reps', () => {
    const input = plan();
    const swap = { ...row, kind: 'swap' as const, next: { weightKg: 60, reps: 12 } };
    const result = applyRows(input, WORKOUT_DATE, [swap]);
    if (result.status !== 'ready') throw new Error('expected ready');
    result.weeks.forEach((wk, w) =>
      wk.days.forEach((d, i) =>
        d.exercises.forEach((line, j) => {
          const old = input.weeks[w].days[i].exercises[j];
          expect(line.weightKg ?? 0).toBeLessThanOrEqual(old.weightKg ?? 0);
          expect(line.reps).toBeLessThanOrEqual(old.reps);
        }),
      ),
    );
  });
});

describe('hasLaterDay', () => {
  it('is true inside the plan and false after its last day', () => {
    expect(hasLaterDay(plan(), WORKOUT_DATE)).toBe(true);
    expect(hasLaterDay(plan(), '2027-02-28')).toBe(false);
  });

  it('is false for a not-enough plan', () => {
    const { basis, schemaVersion, version, createdOn } = plan();
    expect(hasLaterDay({ schemaVersion, version, createdOn, basis, status: 'not-enough' }, WORKOUT_DATE)).toBe(false);
  });
});
