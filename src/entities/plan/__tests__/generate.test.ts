/* tests for entities/plan/generate and templates — the coverage matrix of
   the card (7 day counts x 6 sore areas x 7 equipment x 4 lengths), the
   goal tables and the guards. 2026-12-30 is a Wednesday. */
import { describe, expect, it } from 'vitest';
import { EQUIPMENT, EXERCISES, MUSCLE_GROUPS, SORE_AREAS, type Exercise } from '@entities/exercise';
import type { WeekDay } from '@entities/profile';
import { generatePlan, type PlanInput } from '../generate';
import { EXERCISE_COUNT, PLAN_TEMPLATES } from '../templates';

const WEEK: readonly WeekDay[] = ['mon', 'tue', 'wed', 'thu', 'fri', 'sat', 'sun'];
const TODAY = new Date(2026, 11, 30);
const MINUTES = [45, 60, 75, 90] as const;
const FULL = EQUIPMENT.filter((e) => e !== 'body-weight');
const input = (over: Partial<PlanInput> = {}): PlanInput => ({
  goal: 'mass',
  minutes: 60,
  days: ['mon', 'tue', 'wed', 'thu'],
  equipment: FULL,
  soreAreas: [],
  ...over,
});

describe('templates', () => {
  it('has 4 templates with 1, 2, 3, 4 workouts of 10 known slots', () => {
    expect(Object.keys(PLAN_TEMPLATES)).toEqual(['1', '2', '3', '4']);
    for (const n of [1, 2, 3, 4] as const) {
      expect(PLAN_TEMPLATES[n]).toHaveLength(n);
      for (const workout of PLAN_TEMPLATES[n]) {
        expect(workout.slots).toHaveLength(10);
        for (const slot of workout.slots) expect(MUSCLE_GROUPS).toContain(slot);
      }
    }
  });
  it('has the 10 titles in order', () => {
    const titles = ([1, 2, 3, 4] as const).flatMap((n) => PLAN_TEMPLATES[n].map((w) => w.title));
    expect(titles).toEqual([
      'Всё тело', 'Верх тела', 'Ноги и пресс', 'Грудь и спина', 'Ноги и пресс', 'Руки и корпус',
      'Грудь и спина', 'Ноги и пресс', 'Плечи и руки', 'Ноги и корпус',
    ]);
  });
});

describe('generatePlan matrix', () => {
  it('1176 runs: ready without a forbidden exercise, or not-enough', () => {
    // WHY: one expect at the end. An expect per exercise made this test time out on CI.
    const broken: string[] = [];
    let runs = 0;
    for (let n = 1; n <= 7; n += 1) {
      for (const area of SORE_AREAS) {
        for (const equipment of EQUIPMENT) {
          for (const minutes of MINUTES) {
            runs += 1;
            const plan = generatePlan(input({ days: WEEK.slice(0, n), soreAreas: [area], equipment: [equipment], minutes }), TODAY);
            if (plan.status === 'not-enough') continue;
            const check = (ok: boolean, rule: string) => {
              if (!ok) broken.push(`${rule}: ${n} days, ${area}, ${equipment}, ${minutes} min`);
            };
            const { min, max } = EXERCISE_COUNT[minutes];
            check(plan.status === 'ready', 'status');
            check(plan.weeks.length === 4, '4 weeks');
            for (const week of plan.weeks) {
              check(week.days.length === Math.min(n, 4), 'days in a week');
              for (const d of week.days) {
                const ids = d.exercises.map((x) => x.exerciseId);
                check(new Set(ids).size === ids.length, 'no exercise twice in a day');
                check(ids.length >= min && ids.length <= max, 'number of exercises');
                for (const id of ids) {
                  const found = EXERCISES.find((x) => x.id === id);
                  check(found !== undefined, 'known exercise');
                  check(found?.equipment === equipment || found?.equipment === 'body-weight', 'equipment');
                  check(found?.soreAreas.includes(area) === false, 'sore area');
                }
              }
            }
          }
        }
      }
    }
    expect(broken).toEqual([]);
    expect(runs).toBe(1176);
  });

  it('full equipment, no sore area, 90 min gives 8 exercises on each of 4 days', () => {
    const plan = generatePlan(input({ minutes: 90 }), TODAY);
    expect(plan.status).toBe('ready');
    if (plan.status !== 'ready') return;
    for (const week of plan.weeks) {
      expect(week.days).toHaveLength(4);
      for (const d of week.days) expect(d.exercises).toHaveLength(8);
    }
  });
});

describe('generatePlan rules', () => {
  it('too few exercises gives not-enough', () => {
    const chest = EXERCISES.filter((e) => e.muscleGroups[0] === 'chest').slice(0, 3) as Exercise[];
    expect(generatePlan(input(), TODAY, chest)).toEqual({ status: 'not-enough' });
  });

  it('a sore area removes the tagged exercises', () => {
    const plan = generatePlan(input({ soreAreas: ['knees'] }), TODAY);
    expect(plan.status).toBe('ready');
    if (plan.status !== 'ready') return;
    for (const d of plan.weeks[0].days) {
      for (const e of d.exercises) {
        expect(EXERCISES.find((x) => x.id === e.exerciseId)!.soreAreas).not.toContain('knees');
      }
    }
  });

  it('machines only, no sore area, 4 days, 60 min gives a ready plan', () => {
    const plan = generatePlan(input({ equipment: ['machines'], minutes: 60 }), TODAY);
    expect(plan.status).toBe('ready');
    if (plan.status !== 'ready') return;
    expect(plan.weeks[0].days).toHaveLength(4);
    for (const d of plan.weeks[0].days) expect(d.exercises.length).toBeGreaterThanOrEqual(5);
  });

  it('a filled day stays in its half of the body', () => {
    const upper = ['chest', 'back', 'shoulders', 'biceps', 'triceps', 'core'];
    const legs = ['quadriceps', 'hamstrings', 'glutes', 'calves', 'core'];
    const halves: Record<string, string[]> = {
      'Грудь и спина': upper, 'Плечи и руки': upper, 'Ноги и пресс': legs, 'Ноги и корпус': legs,
    };
    // WHY: machines only forces the fill step (slots alone cannot reach the maximum), so the half limit is exercised.
    const plan = generatePlan(input({ equipment: ['machines'], minutes: 90 }), TODAY);
    expect(plan.status).toBe('ready');
    if (plan.status !== 'ready') return;
    for (const d of plan.weeks[0].days) {
      for (const e of d.exercises) {
        expect(halves[d.title]).toContain(EXERCISES.find((x) => x.id === e.exerciseId)!.muscleGroups[0]);
      }
    }
  });

  it('goal tables', () => {
    const rows = (goal: string) => {
      const plan = generatePlan(input({ goal }), TODAY);
      if (plan.status !== 'ready') throw new Error('not ready');
      return plan.weeks[0].days[0].exercises;
    };
    const strength = rows('strength');
    expect(strength.map((e) => e.sets)).toEqual(strength.map(() => 5));
    expect(strength[0]).toMatchObject({ reps: 5, repRange: { min: 5, max: 6 } });
    expect(rows('mass')[0]).toMatchObject({ sets: 4, reps: 8, repRange: { min: 8, max: 12 } });
    for (const goal of ['comeback', 'cut']) {
      const list = rows(goal);
      expect(list.slice(0, 4).map((e) => e.sets)).toEqual([4, 4, 3, 3]);
      expect(list[0]).toMatchObject({ reps: 10, repRange: { min: 10, max: 12 } });
    }
  });

  it('weights are the catalogue weights in all weeks; weeks 1-2 are intro', () => {
    const plan = generatePlan(input(), TODAY);
    if (plan.status !== 'ready') throw new Error('not ready');
    expect(plan.weeks.map((w) => w.intro)).toEqual([true, true, false, false]);
    for (const week of plan.weeks) {
      for (const d of week.days) {
        for (const e of d.exercises) {
          expect(e.weightKg).toBe(EXERCISES.find((x) => x.id === e.exerciseId)!.startingWeightKg);
        }
      }
    }
  });

  it('five days use the first four', () => {
    const plan = generatePlan(input({ days: ['mon', 'tue', 'wed', 'thu', 'fri'] }), TODAY);
    if (plan.status !== 'ready') throw new Error('not ready');
    expect(plan.weeks[0].days.map((d) => d.weekDay)).toEqual(['mon', 'tue', 'wed', 'thu']);
  });

  it('is deterministic', () => {
    expect(generatePlan(input(), TODAY)).toEqual(generatePlan(input(), TODAY));
  });

  it('throws RangeError on an unknown goal or length', () => {
    expect(() => generatePlan(input({ goal: 'fly' }), TODAY)).toThrow(RangeError);
    expect(() => generatePlan(input({ minutes: 50 }), TODAY)).toThrow(RangeError);
  });
});
