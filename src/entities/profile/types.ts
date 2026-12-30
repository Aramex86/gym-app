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
