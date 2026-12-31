/* entities/workout/index — the ONLY public import surface of the workout
   entity slice (FSAA entities layer). Features and other entities import
   from here, never from ./types, ./rules, ./workingWeight, ./modelDecision
   or ./api directly. Holds the pure rules and the stored workouts (read only
   until task 09). Explicit named exports only: no default export, no test
   helpers, no internal rounding helpers. */

export type {
  Decision,
  RepRange,
  StoredWorkout,
  WeightRule,
  WeightRuleInput,
  WeightRuleResult,
  WorkoutPlanDay,
  WorkoutSet,
  WorkoutState,
  WorkoutWeekDay,
} from './types';
export { WORKOUT_SCHEMA_VERSION, WORKOUT_STATES } from './types';
export { listWorkouts, workoutRecord } from './api';
export { getWorkingWeightKg } from './workingWeight';
export { recommendNextExercise } from './rules';
export { isModelDecisionAllowed } from './modelDecision';
