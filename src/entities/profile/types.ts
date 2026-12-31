/* entities/profile/types — the answers of the onboarding form, docs/plan.md section 6.
   No data access in this task: the record is stored on the phone by task 02. */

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
}

/** Every record carries a schema version; a change needs a migration and a test. */
export const PROFILE_SCHEMA_VERSION = 1;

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
};
