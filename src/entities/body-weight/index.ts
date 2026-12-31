/* entities/body-weight — daily body weight of the athlete (FSAA entities layer).
   Written by entities/profile during onboarding, read by later progress screens. */

export type { BodyWeight } from './types';
export { BODY_WEIGHT_SCHEMA_VERSION } from './types';
export {
  localDateKey,
  bodyWeightRecord,
  bodyWeightEntry,
  listBodyWeights,
  saveBodyWeight,
} from './api';
