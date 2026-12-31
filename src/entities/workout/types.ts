/* entities/workout/types — the closed decision/rule unions and the immutable
   input/result contracts of the workout entity (FSAA entities layer).
   Pure, typed, no storage, no clock, no React, no network: callers supply
   every value, this slice only derives and guards decisions. */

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
