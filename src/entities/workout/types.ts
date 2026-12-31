/* entities/workout/types — the closed decision/rule unions and the immutable
   input/result contracts of the workout entity (FSAA entities layer).
   It also holds the shape of the stored workout (docs/plan.md section 6).
   Pure, typed, no React, no network: callers supply every value, this
   file only declares shapes. */

/** Repeatable rep bounds for one exercise; mirrors the exercise entity shape
 *  locally so the workout entity never depends on another entity. */
export interface RepRange {
  readonly min: number;
  readonly max: number;
}

/** The five decisions the code engine can output (and the model is judged on). */
export type Decision =
  | 'more-weight'
  | 'more-reps'
  | 'no-change'
  | 'less-weight'
  | 'replacement';

/** Which rule produced a result. Numbers follow docs/plan.md section 4 order;
 *  the two-week introductory branch is named rather than numbered. */
export type WeightRule = 1 | 2 | 3 | 4 | 5 | 6 | 7 | 'first-two-weeks';

/** Everything the recommendation engine needs; all fields are domain-valid
 *  (positive aligned weights, ratings 1–5, min <= max, nonnegative reps). */
export interface WeightRuleInput {
  /** Completed-set weights of the current workout; empty on the reps-only path. */
  readonly setWeightsKg: readonly number[];
  /** Current working reps value (already averaged by the caller if needed). */
  readonly reps: number;
  readonly repRange: RepRange;
  /** Load increment; null marks the reps-only/body-weight path. */
  readonly weightStepKg: number | null;
  /** Average rating across the workout's sets, 1–5. */
  readonly averageRating: number;
  readonly missedReps: boolean;
  /** True when the immediately preceding workout for this exercise was
   *  difficult (its average rating >= 4.5 or it missed reps). */
  readonly previousWorkoutWasHard: boolean;
  /** One-based caller-supplied plan week; never derived from a clock here. */
  readonly workoutWeek: number;
  readonly pain: boolean;
}

/** What the engine decided and which rule decided it. On the reps-only path
 *  weightKg is always null; a pain result keeps current values untouched. */
export interface WeightRuleResult {
  readonly decision: Decision;
  readonly weightKg: number | null;
  readonly reps: number;
  readonly rule: WeightRule;
}

/** Schema version of one stored workout record; a change needs a migration and a test. */
export const WORKOUT_SCHEMA_VERSION = 2;

/** active = started, not finished; finished = done; reviewed = the model review is done. */
export const WORKOUT_STATES = ['active', 'finished', 'reviewed'] as const;
export type WorkoutState = (typeof WORKOUT_STATES)[number];

/** Local copy of the profile week day, so this slice imports no other entity. */
export type WorkoutWeekDay = 'mon' | 'tue' | 'wed' | 'thu' | 'fri' | 'sat' | 'sun';

/** One done set of a workout. */
export interface WorkoutSet {
  exerciseId: string;
  /** null = own body weight. */
  weightKg: number | null;
  reps: number;
  /** 1 = very easy .. 5 = limit. */
  rating: number;
  pain: boolean;
}

/** One exercise of the workout, copied from the plan day at the start. */
export interface WorkoutExercise {
  exerciseId: string;
  name: string;
  /** Planned weight; null = own body weight. */
  weightKg: number | null;
  /** Planned sets. */
  sets: number;
  /** Planned reps. */
  reps: number;
  repRange: RepRange;
  /** Step of the catalogue; null = own body weight. */
  weightStepKg: number | null;
  /** "Болит" marked: the remaining sets are closed. */
  pain: boolean;
}

/** Rest after a set: the end time is stored, the screen only reads the clock. */
export interface WorkoutRest {
  endsAt: number;
  totalSeconds: number;
}

/** The plan day the workout was started from, copied at the start. */
export interface WorkoutPlanDay {
  planVersion: number;
  /** 1..4 */
  week: number;
  weekDay: WorkoutWeekDay;
  title: string;
  /** Order of the plan day. */
  exerciseIds: string[];
}

/** One stored workout. Key in the `workout` store = `id`. */
export interface StoredWorkout {
  /** = WORKOUT_SCHEMA_VERSION. */
  schemaVersion: number;
  /** Record key, unique. */
  id: string;
  /** Local 'YYYY-MM-DD' of the start. */
  date: string;
  planDay: WorkoutPlanDay;
  sets: WorkoutSet[];
  comment: string;
  state: WorkoutState;
  exercises: WorkoutExercise[];
  /** Start time, ms since epoch; null after migration from v1. */
  startedAt: number | null;
  rest: WorkoutRest | null;
  currentExerciseId: string | null;
}
