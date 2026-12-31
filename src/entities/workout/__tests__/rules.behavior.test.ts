/* entities/workout/__tests__/rules.behavior — boundary and safety coverage of
   the recommendation engine (FSAA entities layer): rating borders, rounding
   with tie-down, the two-week introductory rule, the reps-only body-weight
   path, and the deterministic pain table. Complete-result assertions;
   does not duplicate the ten source-table examples of rules.test.ts. */

import { describe, expect, it } from 'vitest';

import { recommendNextExercise } from '../rules';
import type {
  RepRange,
  WeightRuleInput,
  WeightRuleResult,
} from '../types';

/** Single fixture factory: 45 kg, 8 reps, range 8–10, step 2.5, average 3,
 *  missed/previous-hard/pain false, week 3. Tests override only named fields. */
function makeInput(overrides: Partial<WeightRuleInput> = {}): WeightRuleInput {
  const repRange: RepRange = { min: 8, max: 10 };
  const base: WeightRuleInput = {
    setWeightsKg: [45],
    reps: 8,
    repRange,
    weightStepKg: 2.5,
    averageRating: 3,
    missedReps: false,
    previousWorkoutWasHard: false,
    workoutWeek: 3,
    pain: false,
  };
  return { ...base, ...overrides };
}

/** Assert the complete result of one call against the expected record. */
function expectResult(
  overrides: Partial<WeightRuleInput>,
  expected: WeightRuleResult,
): void {
  expect(recommendNextExercise(makeInput(overrides))).toEqual(expected);
}

describe('rating borders and ordered rules', () => {
  it('average 2.5 inclusive gives rule 5 one more rep below max', () => {
    expectResult(
      { averageRating: 2.5 },
      { decision: 'more-reps', weightKg: 45, reps: 9, rule: 5 },
    );
  });

  it('average 2.49 misses rule 5 and reaches rule 6 at 47.5 kg', () => {
    expectResult(
      { averageRating: 2.49 },
      { decision: 'more-weight', weightKg: 47.5, reps: 8, rule: 6 },
    );
  });

  it('average 3.49 still gives rule 5 near the top border', () => {
    expectResult(
      { averageRating: 3.49 },
      { decision: 'more-reps', weightKg: 45, reps: 9, rule: 5 },
    );
  });

  it('average 3.5 crosses into rule 4 no-change', () => {
    expectResult(
      { averageRating: 3.5 },
      { decision: 'no-change', weightKg: 45, reps: 8, rule: 4 },
    );
  });

  it('average 4.49 stays rule 4 no-change', () => {
    expectResult(
      { averageRating: 4.49 },
      { decision: 'no-change', weightKg: 45, reps: 8, rule: 4 },
    );
  });

  it('average 4.5 alone is rule 3 hold (no second hard workout)', () => {
    expectResult(
      { averageRating: 4.5 },
      { decision: 'no-change', weightKg: 45, reps: 8, rule: 3 },
    );
  });

  it('average 4.5 with previous hard becomes rule 2 reduction', () => {
    expectResult(
      { averageRating: 4.5, previousWorkoutWasHard: true },
      { decision: 'less-weight', weightKg: 40, reps: 8, rule: 2 },
    );
  });

  it('missed reps alone is rule 3 hold', () => {
    expectResult(
      { averageRating: 3, missedReps: true },
      { decision: 'no-change', weightKg: 45, reps: 8, rule: 3 },
    );
  });

  it('missed reps with previous hard becomes rule 2 reduction', () => {
    expectResult(
      { averageRating: 3, missedReps: true, previousWorkoutWasHard: true },
      { decision: 'less-weight', weightKg: 40, reps: 8, rule: 2 },
    );
  });

  it('average 2.5–3.5 at max reps skips rule 5 and rule 6 raises', () => {
    expectResult(
      { averageRating: 3, reps: 10 },
      { decision: 'more-weight', weightKg: 47.5, reps: 8, rule: 6 },
    );
  });
});

describe('rounding and fallback', () => {
  it('tie-down: 50 kg x step 5 rounds to 50 kg then falls back to a rep', () => {
    expectResult(
      { setWeightsKg: [50], weightStepKg: 5, averageRating: 2 },
      { decision: 'more-reps', weightKg: 50, reps: 9, rule: 7 },
    );
  });

  it('at max + 2 the unchanged candidate adds the final rep', () => {
    expectResult(
      {
        setWeightsKg: [12],
        reps: 14,
        repRange: { min: 10, max: 12 },
        weightStepKg: 2,
        averageRating: 2,
      },
      { decision: 'more-reps', weightKg: 12, reps: 15, rule: 7 },
    );
  });

  it('at max + 3 the fallback adds one full step and resets reps to min', () => {
    expectResult(
      {
        setWeightsKg: [12],
        reps: 15,
        repRange: { min: 10, max: 12 },
        weightStepKg: 2,
        averageRating: 2,
      },
      { decision: 'more-weight', weightKg: 14, reps: 10, rule: 7 },
    );
  });

  it('10% reduction floors to a step: 40 kg -> 35 kg, not 37.5', () => {
    expectResult(
      { setWeightsKg: [40], averageRating: 5, previousWorkoutWasHard: true },
      { decision: 'less-weight', weightKg: 35, reps: 8, rule: 2 },
    );
  });
});

describe('first two weeks', () => {
  const introductory: Partial<WeightRuleInput> = {
    setWeightsKg: [40],
    averageRating: 4,
  };

  it('week 1 average exactly 4 lowers 40 kg to 35 kg and resets reps', () => {
    expectResult(
      { ...introductory, workoutWeek: 1 },
      {
        decision: 'less-weight',
        weightKg: 35,
        reps: 8,
        rule: 'first-two-weeks',
      },
    );
  });

  it('week 2 behaves like week 1 with rule first-two-weeks', () => {
    expectResult(
      { ...introductory, workoutWeek: 2 },
      {
        decision: 'less-weight',
        weightKg: 35,
        reps: 8,
        rule: 'first-two-weeks',
      },
    );
  });

  it('week 3 restores normal rules and holds under rule 4', () => {
    expectResult(
      { ...introductory, workoutWeek: 3 },
      { decision: 'no-change', weightKg: 40, reps: 8, rule: 4 },
    );
  });

  it('week 1 average 3.99 gets no introductory reduction (rule 4)', () => {
    expectResult(
      { setWeightsKg: [45], averageRating: 3.99, workoutWeek: 1 },
      { decision: 'no-change', weightKg: 45, reps: 8, rule: 4 },
    );
  });

  it('week 1 missed reps below average 4 is rule 3, not introductory', () => {
    expectResult(
      {
        setWeightsKg: [45],
        averageRating: 3,
        missedReps: true,
        workoutWeek: 1,
      },
      { decision: 'no-change', weightKg: 45, reps: 8, rule: 3 },
    );
  });

  it('week 1 with previous hard uses rule 2, not the introductory rule', () => {
    expectResult(
      {
        setWeightsKg: [45],
        averageRating: 5,
        previousWorkoutWasHard: true,
        workoutWeek: 1,
      },
      { decision: 'less-weight', weightKg: 40, reps: 8, rule: 2 },
    );
  });
});

describe('body-weight / reps-only path', () => {
  // Every case here strips the load: empty set weights and a null step.
  const bodyWeight: Partial<WeightRuleInput> = {
    setWeightsKg: [],
    weightStepKg: null,
  };

  it('average 2 adds a fallback rep, weight stays null (rule 7)', () => {
    expectResult(
      { ...bodyWeight, averageRating: 2 },
      { decision: 'more-reps', weightKg: null, reps: 9, rule: 7 },
    );
  });

  it('average 3 adds one rep under rule 5, weight stays null', () => {
    expectResult(
      { ...bodyWeight, averageRating: 3 },
      { decision: 'more-reps', weightKg: null, reps: 9, rule: 5 },
    );
  });

  it('at max + 3 nothing is invented: hold at 13 reps, rule 7', () => {
    expectResult(
      { ...bodyWeight, averageRating: 2, reps: 13 },
      { decision: 'no-change', weightKg: null, reps: 13, rule: 7 },
    );
  });

  it('hard two-in-a-row resets reps to min with no weight reduction', () => {
    expectResult(
      { ...bodyWeight, averageRating: 5, previousWorkoutWasHard: true, reps: 13 },
      { decision: 'no-change', weightKg: null, reps: 8, rule: 2 },
    );
  });

  it('week 1 average 4 resets reps to min as first-two-weeks, no weight', () => {
    expectResult(
      { ...bodyWeight, averageRating: 4, workoutWeek: 1 },
      {
        decision: 'no-change',
        weightKg: null,
        reps: 8,
        rule: 'first-two-weeks',
      },
    );
  });

  it('average 5 alone holds under rule 3, weight and reps unchanged', () => {
    expectResult(
      { ...bodyWeight, averageRating: 5 },
      { decision: 'no-change', weightKg: null, reps: 8, rule: 3 },
    );
  });
});

describe('pain can never increase', () => {
  const averages = [2, 3.5, 4.5, 5] as const;
  const missed = [false, true] as const;
  const previousHard = [false, true] as const;
  const weeks = [1, 3] as const;
  const repLevels = [
    { label: 'below max', reps: 8 },
    { label: 'at max + 3', reps: 13 },
  ] as const;
  const modes = ['weighted', 'reps-only'] as const;

  it('every pain combination returns replacement with preserved values', () => {
    for (const averageRating of averages) {
      for (const missedReps of missed) {
        for (const previousWorkoutWasHard of previousHard) {
          for (const workoutWeek of weeks) {
            for (const { reps } of repLevels) {
              for (const mode of modes) {
                const overrides: Partial<WeightRuleInput> = {
                  setWeightsKg: mode === 'weighted' ? [45] : [],
                  weightStepKg: mode === 'weighted' ? 2.5 : null,
                  reps,
                  averageRating,
                  missedReps,
                  previousWorkoutWasHard,
                  workoutWeek,
                  pain: true,
                };
                const expected: WeightRuleResult = mode === 'weighted'
                  ? { decision: 'replacement', weightKg: 45, reps, rule: 1 }
                  : { decision: 'replacement', weightKg: null, reps, rule: 1 };
                expectResult(overrides, expected);
              }
            }
          }
        }
      }
    }
  });

  it('weighted pain keeps 45 kg and 8 reps explicitly', () => {
    expectResult(
      { pain: true, setWeightsKg: [45], weightStepKg: 2.5 },
      { decision: 'replacement', weightKg: 45, reps: 8, rule: 1 },
    );
  });

  it('reps-only pain keeps null weight and 8 reps explicitly', () => {
    expectResult(
      { pain: true, setWeightsKg: [], weightStepKg: null },
      { decision: 'replacement', weightKg: null, reps: 8, rule: 1 },
    );
  });
});
