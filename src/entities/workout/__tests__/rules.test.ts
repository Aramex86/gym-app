/* entities/workout/__tests__/rules — the ten checked examples of docs/plan.md
   section 4 (FSAA entities layer), asserted as complete results
   (decision, weightKg, reps, rule) in source-table order, plus an input
   immutability check. Not a replacement for rules.behavior.test.ts. */

import { describe, expect, it } from 'vitest';

import { recommendNextExercise } from '../rules';
import type {
  RepRange,
  WeightRuleInput,
  WeightRuleResult,
  WeightRule,
} from '../types';

/** Single fixture factory for this file: every test overrides only the
 *  fields named by its example row, so an unrelated default cannot hide
 *  a broken rule. Defaults: 45 kg, 8 reps, range 8–10, step 2.5, average 3,
 *  week 3, everything else false. */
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

/** Expected complete result of one checked example. */
interface Example {
  readonly name: string;
  readonly overrides: Partial<WeightRuleInput>;
  readonly expected: WeightRuleResult;
}

const EXAMPLES: readonly Example[] = [
  {
    name: 'example 1: 40 kg, average 2 -> +5% nearest step raises',
    overrides: { setWeightsKg: [40], averageRating: 2 },
    expected: { decision: 'more-weight', weightKg: 42.5, reps: 8, rule: 6 },
  },
  {
    name: 'example 2: 35 kg heavy set at max reps -> nearest step raises',
    overrides: {
      setWeightsKg: [35],
      reps: 10,
      repRange: { min: 10, max: 12 },
      averageRating: 2,
    },
    expected: { decision: 'more-weight', weightKg: 37.5, reps: 10, rule: 6 },
  },
  {
    name: 'example 3: average 3 below max reps -> one more rep',
    overrides: {},
    expected: { decision: 'more-reps', weightKg: 45, reps: 9, rule: 5 },
  },
  {
    name: 'example 4: average 3 at max reps -> rule 6 raises',
    overrides: { reps: 10, averageRating: 3 },
    expected: { decision: 'more-weight', weightKg: 47.5, reps: 8, rule: 6 },
  },
  {
    name: 'example 5: 20 kg below half step gain -> fallback rep',
    overrides: { setWeightsKg: [20], averageRating: 2 },
    expected: { decision: 'more-reps', weightKg: 20, reps: 9, rule: 7 },
  },
  {
    name: 'example 6: 12 kg below half step gain -> fallback rep',
    overrides: {
      setWeightsKg: [12],
      reps: 10,
      repRange: { min: 10, max: 12 },
      weightStepKg: 2,
      averageRating: 2,
    },
    expected: { decision: 'more-reps', weightKg: 12, reps: 11, rule: 7 },
  },
  {
    name: 'example 7: rep fallback exhausted -> one full step, min reps',
    overrides: {
      setWeightsKg: [12],
      reps: 15,
      repRange: { min: 10, max: 12 },
      weightStepKg: 2,
      averageRating: 2,
    },
    expected: { decision: 'more-weight', weightKg: 14, reps: 10, rule: 7 },
  },
  {
    name: 'example 8: average 4 in week 3 -> holds, no change',
    overrides: {
      setWeightsKg: [15],
      reps: 12,
      repRange: { min: 12, max: 14 },
      averageRating: 4,
    },
    expected: { decision: 'no-change', weightKg: 15, reps: 12, rule: 4 },
  },
  {
    name: 'example 9: second hard workout in a row -> 10% floor reduction',
    overrides: {
      setWeightsKg: [40],
      averageRating: 5,
      previousWorkoutWasHard: true,
    },
    expected: { decision: 'less-weight', weightKg: 35, reps: 8, rule: 2 },
  },
  {
    name: 'example 10: pain -> replacement, current values preserved',
    overrides: { pain: true },
    expected: { decision: 'replacement', weightKg: 45, reps: 8, rule: 1 },
  },
];

describe('recommendNextExercise checked examples', () => {
  for (const example of EXAMPLES) {
    it(example.name, () => {
      const result = recommendNextExercise(makeInput(example.overrides));
      expect(result).toEqual(example.expected);
    });
  }

  it('does not mutate the factory input, its setWeightsKg, or its repRange', () => {
    const overrides = {
      setWeightsKg: [40, 45, 40],
      reps: 10,
      repRange: { min: 10, max: 12 } as RepRange,
      averageRating: 2,
    };
    const input = makeInput(overrides);
    const weights = [...input.setWeightsKg];
    const snapshot = { ...input, repRange: { ...input.repRange } };
    recommendNextExercise(input);
    expect(input).toEqual(snapshot);
    // WHY: `weights` is a copy taken before the call — `overrides.setWeightsKg`
    // still shares the input's array reference, so comparing against `overrides`
    // could never detect an in-place mutation (review P2, rules.test.ts:141).
    expect(input.setWeightsKg).toEqual(weights);
    expect(input.repRange).toEqual(overrides.repRange);
  });
});
