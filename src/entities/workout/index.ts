/* entities/workout/index — the ONLY public import surface of the workout
   entity slice (FSAA entities layer). Features and other entities import
   from here, never from ./types, ./rules, ./workingWeight or ./modelDecision
   directly. Explicit named exports only: no default export, no test helpers,
   no internal rounding helpers. */

export type {
  Decision,
  RepRange,
  WeightRule,
  WeightRuleInput,
  WeightRuleResult,
} from './types';
export { getWorkingWeightKg } from './workingWeight';
export { recommendNextExercise } from './rules';
export { isModelDecisionAllowed } from './modelDecision';
