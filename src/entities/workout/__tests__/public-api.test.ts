/* entities/workout/__tests__/public-api — wiring test for the workout barrel
   (FSAA entities layer). Proves importing from ../index resolves the three
   runtime functions and compiles against the exported types. It supplements
   the workingWeight/rules/rules.behavior/modelDecision suites; it replaces
   none of them. */

import { describe, expect, it } from 'vitest';

import {
  WORKOUT_SCHEMA_VERSION,
  getWorkingWeightKg,
  listWorkouts,
  workoutRecord,
  saveWorkout,
  workoutEntry,
  WORKOUT_MIGRATIONS,
  isModelDecisionAllowed,
  recommendNextExercise,
  type Decision,
  type RepRange,
  type WeightRule,
  type WeightRuleInput,
  type WeightRuleResult,
} from '../index';

describe('workout public API barrel', () => {
  it('getWorkingWeightKg through the barrel resolves a tie to the lower weight', () => {
    expect(getWorkingWeightKg([45, 40, 45, 40])).toBe(40);
  });

  it('recommendNextExercise through the barrel returns a full result', () => {
    const repRange: RepRange = { min: 8, max: 10 };
    const input: WeightRuleInput = {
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
    // WHY: annotated as the barrel's exported type — assignment must compile.
    const result: WeightRuleResult = recommendNextExercise(input);
    expect(result).toEqual({ decision: 'more-reps', weightKg: 45, reps: 9, rule: 5 });
  });

  it('isModelDecisionAllowed through the barrel rejects a bolder decision', () => {
    const code: WeightRuleResult = {
      decision: 'no-change',
      weightKg: 45,
      reps: 8,
      rule: 4,
    };
    const bolder: Decision = 'more-weight';
    expect(isModelDecisionAllowed(code, bolder)).toBe(false);
  });

  it('WeightRule accepts both rule numbers and the introductory branch', () => {
    const rule: WeightRule = 'first-two-weeks';
    expect(rule).toBe('first-two-weeks');
  });

  it('exports the stored workout read api and backup entry', () => {
    expect(typeof listWorkouts).toBe('function');
    expect(typeof saveWorkout).toBe('function');
    expect(typeof workoutEntry).toBe('function');
    expect(WORKOUT_MIGRATIONS).toHaveLength(1);
    expect(workoutRecord.store).toBe('workout');
    expect(WORKOUT_SCHEMA_VERSION).toBe(2);
  });
});
