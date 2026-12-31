/* entities/workout/index — the ONLY public import surface of the workout
   entity slice (FSAA entities layer). Features and other entities import
   from here, never from ./types, ./rules, ./workingWeight, ./modelDecision
   or ./api directly. Holds the pure rules and the stored workouts. Explicit named exports only: no default export, no test
   helpers, no internal rounding helpers. */

export type {
  Decision,
  RepRange,
  StoredWorkout,
  WeightRule,
  WeightRuleInput,
  WeightRuleResult,
  WorkoutExercise,
  WorkoutPlanDay,
  WorkoutRest,
  WorkoutSet,
  WorkoutState,
  WorkoutWeekDay,
} from './types';
export { WORKOUT_SCHEMA_VERSION, WORKOUT_STATES } from './types';
export { listWorkouts, saveWorkout, workoutEntry, workoutRecord } from './api';
export { WORKOUT_MIGRATIONS } from './migrations';
export { getWorkingWeightKg } from './workingWeight';
export { recommendNextExercise } from './rules';
export { isModelDecisionAllowed } from './modelDecision';
