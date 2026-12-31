/* entities/profile/types — the answers of the onboarding form, docs/plan.md section 6.
   No data access in this task: the record is stored on the phone by task 02. */

import type { Equipment, SoreArea } from '@entities/exercise';

/** Days of the week, Monday first. Kept here because an entity may not import a feature. */
export type WeekDay = 'mon' | 'tue' | 'wed' | 'thu' | 'fri' | 'sat' | 'sun';

/** Health flags that block a plan until a doctor confirms training — docs/plan.md section 5. */
export interface MedicalFlags {
  heart: boolean;
  bloodPressure: boolean;
  surgery: boolean;
  freshInjury: boolean;
  diabetes: boolean;
  kidney: boolean;
  stomach: boolean;
}

/** One profile record. The closed lists of goals, experience and equipment are fixed by
    task 05 (onboarding), so they stay open words here. */
export interface Profile {
  schemaVersion: number;
  goal: string;
  heightCm: number;
  weightKg: number;
  age: number;
  experience: string;
  breakMonths: number;
  days: WeekDay[];
  minutes: number;
  equipment: string[];
  soreAreas: string[];
  medical: MedicalFlags;
  doctorConfirmed: boolean;
  /** Free text about what hurts, 0..500 characters; '' = none. */
  healthDetails: string;
}

/** Every record carries a schema version; a change needs a migration and a test.
    WHY: plan 06 step 1 - `Profile.healthDetails` was added, so 1 -> 2. */
export const PROFILE_SCHEMA_VERSION = 2;

/** The 4 keys of MedicalFlags that block a plan until a doctor confirms (docs/plan.md section 5). */
export const DOCTOR_FLAGS = ['heart', 'bloodPressure', 'surgery', 'freshInjury'] as const;
export type DoctorFlag = (typeof DOCTOR_FLAGS)[number];

/** Session lengths the onboarding offers, in minutes. */
export const SESSION_MINUTES = [45, 60, 75, 90] as const;

/** True when at least one doctor flag is set and the doctor's answer is not confirmed.
    A missing `medical` counts as no flag. One rule for the flow and the gate loader.
    @param medical flags of a profile (only the 4 doctor flags are looked at)
    @param confirmed the stored confirmation; only `true` confirms */
export function doctorBlocks(medical: Partial<Record<DoctorFlag, unknown>> | undefined, confirmed: unknown): boolean {
  if (medical === undefined || medical === null) return false;
  return DOCTOR_FLAGS.some((flag) => medical[flag] === true) && confirmed !== true;
}

/** Closed list of training goals, in the order the onboarding shows them. */
export const GOALS = ['comeback', 'mass', 'strength', 'cut'] as const;
export type Goal = (typeof GOALS)[number];

/** Closed list of experience levels before the break. */
export const EXPERIENCES = ['beginner', 'intermediate', 'advanced'] as const;
export type Experience = (typeof EXPERIENCES)[number];

/** Answers of an unfinished onboarding. null = not answered yet. */
export interface OnboardingDraft {
  /** = PROFILE_SCHEMA_VERSION: the draft lives in the profile store. */
  schemaVersion: number;
  /** Screen the user is on, 1..6. */
  step: number;
  goal: Goal | null;
  heightCm: number | null;
  weightKg: number | null;
  age: number | null;
  breakMonths: number | null;
  experience: Experience | null;
  /** Date key of the bodyWeight record made by the first saved weight. */
  weightDate: string | null;
  /** Training days in week order; [] = none chosen. */
  days: WeekDay[];
  /** One of SESSION_MINUTES; null = not answered (60 is shown). */
  minutes: number | null;
  /** Equipment chosen, in EQUIPMENT order, never 'body-weight'. */
  equipment: Equipment[];
  soreAreas: SoreArea[];
  doctorFlags: DoctorFlag[];
  doctorConfirmed: boolean;
  /** Free text, 0..500 characters. */
  healthDetails: string;
}

/** A fresh onboarding: step 1, nothing answered. Do not mutate; spread it. */
export const EMPTY_DRAFT: OnboardingDraft = {
  schemaVersion: PROFILE_SCHEMA_VERSION,
  step: 1,
  goal: null,
  heightCm: null,
  weightKg: null,
  age: null,
  breakMonths: null,
  experience: null,
  weightDate: null,
  days: [],
  minutes: null,
  equipment: [],
  soreAreas: [],
  doctorFlags: [],
  doctorConfirmed: false,
  healthDetails: '',
};
