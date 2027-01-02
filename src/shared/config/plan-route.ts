/**
 * Layer: shared/config. Wire contract for the plan route shared by api and app.
 */
import { s } from '../libs/schema/index.js';
import type { Infer } from '../libs/schema/index.js';

const WEEK_DAYS = ['mon', 'tue', 'wed', 'thu', 'fri', 'sat', 'sun'] as const;

/**
 * API route path for plan generation.
 * Do not use this for non-plan endpoints.
 */
export const PLAN_ROUTE = '/api/plan';

/**
 * Allowed set-count range for each exercise.
 * Do not use this for reps or rest constraints.
 */
export const PLAN_SETS = { min: 1, max: 6 } as const;

/**
 * Allowed rep range (min and max reps share this range).
 * Do not use this for set-count constraints.
 */
export const PLAN_REPS = { min: 1, max: 20 } as const;

/**
 * Allowed rest range, in seconds, between sets.
 * Do not use this for minute-based training session duration.
 */
export const PLAN_REST = { min: 30, max: 300 } as const;

/**
 * Fixed number of weeks expected in the generated plan.
 * Do not use this as a user-configurable value.
 */
export const PLAN_WEEK_COUNT = 4;

/**
 * Request body contract for the plan endpoint.
 * Do not use for partial updates; this is a strict full payload shape.
 */
export const planRequestSchema = s.object({
  goal: s.string({ min: 1, max: 40 }),
  heightCm: s.number(),
  weightKg: s.number(),
  age: s.number(),
  experience: s.string({ min: 1, max: 40 }),
  breakMonths: s.number(),
  days: s.array(s.enumOf(WEEK_DAYS), { min: 1, max: 7 }),
  minutes: s.number(),
  equipment: s.array(s.string(), { min: 0, max: 10 }),
  soreAreas: s.array(s.string(), { min: 0, max: 10 }),
  healthDetails: s.string({ max: 500 }),
  allowedExerciseIds: s.array(s.string({ min: 1, max: 60 }), { min: 1, max: 400 }),
});

const exerciseSchema = s.object({
  exerciseId: s.string(),
  sets: s.number({ min: PLAN_SETS.min, max: PLAN_SETS.max, integer: true }),
  repMin: s.number({ min: PLAN_REPS.min, max: PLAN_REPS.max, integer: true }),
  repMax: s.number({ min: PLAN_REPS.min, max: PLAN_REPS.max, integer: true }),
  restSeconds: s.number({ min: PLAN_REST.min, max: PLAN_REST.max, integer: true }),
});

const daySchema = s.object({
  weekDay: s.enumOf(WEEK_DAYS),
  exercises: s.array(exerciseSchema, { min: 1, max: 12 }),
});

const weekSchema = s.object({
  week: s.number({ min: 1, max: PLAN_WEEK_COUNT, integer: true }),
  days: s.array(daySchema, { min: 1, max: 7 }),
});

/**
 * Successful answer contract for the plan endpoint.
 * Do not use this as a request validator.
 */
export const planAnswerSchema = s.object({
  explanation: s.string({ min: 1, max: 300 }),
  weeks: s.array(weekSchema, { min: PLAN_WEEK_COUNT, max: PLAN_WEEK_COUNT }),
});

/**
 * Parsed request payload type for the plan endpoint.
 * Do not use for unknown JSON without schema validation first.
 */
export type PlanRequest = Infer<typeof planRequestSchema>;

/**
 * Parsed response payload type for the plan endpoint.
 * Do not use for arbitrary model output before validation.
 */
export type PlanAnswer = Infer<typeof planAnswerSchema>;
