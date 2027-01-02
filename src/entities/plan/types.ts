/* entities/plan/types — the shape of a stored training plan, docs/plan.md
   section 6 (FSAA entities layer). Types and constants only, no logic. */

import type { RepRange } from '@entities/exercise';
import type { DoctorFlag, WeekDay } from '@entities/profile';

/** Schema version of one stored plan record; a change needs a migration and a test. */
export const PLAN_SCHEMA_VERSION = 1;

/** The 4 weeks of a plan. */
export const PLAN_WEEKS = [1, 2, 3, 4] as const;
export type PlanWeekNumber = (typeof PLAN_WEEKS)[number];

/** One exercise line of a plan day. */
export interface PlanExercise {
  /** Catalogue id. */
  exerciseId: string;
  /** Catalogue name at the time of the plan. */
  name: string;
  /** = startingWeightKg of the catalogue; null = own body weight. */
  weightKg: number | null;
  sets: number;
  /** Shown reps = repRange.min. */
  reps: number;
  /** Range of the goal, not of the catalogue. */
  repRange: RepRange;
  /** Optional rest between sets in seconds. */
  restSeconds?: number;
}

/** One training day of a week. */
export interface PlanDay {
  weekDay: WeekDay;
  title: string;
  exercises: PlanExercise[];
}

/** One week; `intro` marks the introduction weeks. */
export interface PlanWeek {
  week: PlanWeekNumber;
  intro: boolean;
  days: PlanDay[];
}

/** Health answers of the draft at "Составить план"; a different stored draft makes the plan stale. */
export interface HealthBasis {
  soreAreas: string[];
  doctorFlags: DoctorFlag[];
  doctorConfirmed: boolean;
  healthDetails: string;
}

/** What generatePlan returns: no version, no basis yet. */
export type PlanContent =
  /** startDate is 'YYYY-MM-DD'; weeks.length === 4. */
  | {
      status: 'ready';
      startDate: string;
      weeks: PlanWeek[];
      explanation?: string;
    }
  | { status: 'not-enough' };

/** One stored plan version. Key in the `plan` store = String(version).padStart(6, '0'). */
export type StoredPlan = {
  /** = PLAN_SCHEMA_VERSION. */
  schemaVersion: number;
  /** 1, 2, 3 … */
  version: number;
  /** Local 'YYYY-MM-DD' of the press. */
  createdOn: string;
  basis: HealthBasis;
} & PlanContent;
