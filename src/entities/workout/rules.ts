/* entities/workout/rules — the pure recommendation engine of the workout
   entity (FSAA entities layer). Applies the ordered rules of docs/plan.md
   section 4 to one exercise: pain first, then the hard-workout reduction,
   the two-week introductory reduction, and the normal 3–7 ladder.
   No storage, no clock, no React, no network, no input mutation. */

import type {
  WeightRuleInput,
  WeightRuleResult,
} from './types';
import { getWorkingWeightKg } from './workingWeight';

/**
 * Recommend the next weight/reps for one exercise from its completed sets.
 * Priority: pain (rule 1) -> rule 2 (hard two-in-a-row) -> first-two-weeks
 * (week 1–2, average >= 4) -> rules 3–7. A null weightStepKg selects the
 * reps-only path: weightKg stays null and reduction branches reset reps to
 * min with decision 'no-change' because no weight reduction exists there.
 * The input and its nested rep range/array are read only, never mutated.
 */
export function recommendNextExercise(
  input: WeightRuleInput,
): WeightRuleResult {
  if (input.pain) {
    // WHY: plan Step 2 rule 1 — pain offers a replacement, weight/reps untouched.
    return {
      decision: 'replacement',
      weightKg: input.weightStepKg === null ? null : getWorkingWeightKg(input.setWeightsKg),
      reps: input.reps,
      rule: 1,
    };
  }

  const difficult = input.averageRating >= 4.5 || input.missedReps;

  if (difficult && input.previousWorkoutWasHard) {
    return reduced(input, 2);
  }

  if (input.workoutWeek <= 2 && input.averageRating >= 4) {
    return reduced(input, 'first-two-weeks');
  }

  if (difficult) {
    // Rule 3: a single hard workout holds, it does not reduce yet.
    return current(input, 3);
  }

  if (input.averageRating >= 3.5 && input.averageRating < 4.5) {
    return current(input, 4);
  }

  if (input.averageRating >= 2.5 && input.averageRating < 3.5) {
    if (input.reps < input.repRange.max) {
      return { decision: 'more-reps', weightKg: workingWeightOf(input), reps: input.reps + 1, rule: 5 };
    }
    // Reps at max: fall through to rule 6 with the unchanged ladder.
  }

  // Rule 6: +5% rounded to the nearest step, exact half-step ties down.
  if (input.weightStepKg !== null) {
    const workingWeight = getWorkingWeightKg(input.setWeightsKg);
    const step = input.weightStepKg;
    const ratio = (workingWeight * 1.05) / step;
    // WHY: ceil(ratio - 0.5) not floor(ratio + 0.5) — the latter rounds a
    // tie upward; the plan mandates tie-down (plan Step 2 rule 8).
    const candidate = Math.ceil(ratio - 0.5) * step;
    if (candidate > workingWeight) {
      return { decision: 'more-weight', weightKg: candidate, reps: input.repRange.min, rule: 6 };
    }
  }

  // Rule 7: the fallback ladder — one more rep, then one full step.
  if (input.reps < input.repRange.max + 3) {
    return { decision: 'more-reps', weightKg: workingWeightOf(input), reps: input.reps + 1, rule: 7 };
  }

  if (input.weightStepKg !== null) {
    const workingWeight = getWorkingWeightKg(input.setWeightsKg);
    return {
      decision: 'more-weight',
      weightKg: workingWeight + input.weightStepKg,
      reps: input.repRange.min,
      rule: 7,
    };
  }

  // Reps-only at max + 3: no step exists, nothing can increase safely.
  return { decision: 'no-change', weightKg: null, reps: input.reps, rule: 7 };
}

/** Working weight for the result; null on the reps-only path (Step 2 rule 4). */
function workingWeightOf(input: WeightRuleInput): number | null {
  return input.weightStepKg === null ? null : getWorkingWeightKg(input.setWeightsKg);
}

/** Unchanged weight/reps result (rule 3 / rule 4). */
function current(input: WeightRuleInput, rule: 3 | 4): WeightRuleResult {
  return { decision: 'no-change', weightKg: workingWeightOf(input), reps: input.reps, rule };
}

/**
 * Reduction result for rule 2 and the first-two-weeks branch: 10% cut
 * floored to a step and reps reset to min. On the reps-only path there is
 * no weight to reduce, so the safety-preserving result is 'no-change'
 * with reps at min and the weight still null (plan Step 2 rule 4).
 */
function reduced(
  input: WeightRuleInput,
  rule: 2 | 'first-two-weeks',
): WeightRuleResult {
  const step = input.weightStepKg;
  if (step === null) {
    return { decision: 'no-change', weightKg: null, reps: input.repRange.min, rule };
  }
  const workingWeight = getWorkingWeightKg(input.setWeightsKg);
  const reducedWeight = Math.floor((workingWeight * 0.9) / step) * step;
  return { decision: 'less-weight', weightKg: reducedWeight, reps: input.repRange.min, rule };
}
