/* entities/profile — the profile model of an athlete (FSAA entities layer).
   Types hold the onboarding answers; api.ts reads and writes the record on
   the phone (task 02). */

export type { MedicalFlags, Profile, WeekDay } from './types';
export { PROFILE_SCHEMA_VERSION } from './types';
export { PROFILE_MIGRATIONS } from './migrations';
export {
  PROFILE_KEY,
  profileRecord,
  readProfile,
  saveProfile,
  deleteProfile,
} from './api';
