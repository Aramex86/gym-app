/* entities/profile — the profile model of an athlete (FSAA entities layer).
   Types hold the onboarding answers; api.ts reads and writes the record on
   the phone (task 02). */

export type { DoctorFlag, Experience, Goal, MedicalFlags, OnboardingDraft, Profile, WeekDay } from './types';
export {
  DOCTOR_FLAGS,
  EMPTY_DRAFT,
  EXPERIENCES,
  GOALS,
  PROFILE_SCHEMA_VERSION,
  SESSION_MINUTES,
  doctorBlocks,
} from './types';
export { PROFILE_MIGRATIONS } from './migrations';
export {
  ONBOARDING_STEPS,
  PROFILE_DRAFT_KEY,
  readOnboardingDraft,
  saveOnboardingDraft,
  PROFILE_KEY,
  profileRecord,
  readProfile,
  saveProfile,
  profileEntry,
  deleteProfile,
} from './api';
