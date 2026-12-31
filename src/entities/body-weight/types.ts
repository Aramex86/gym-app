/* entities/body-weight/types — one body-weight record per day (FSAA entities layer).
   First written by the onboarding (task 05), later by the progress screens. */

/** Every record carries a schema version; a change needs a migration and a test. */
export const BODY_WEIGHT_SCHEMA_VERSION = 1;

/** The weight of the athlete on one local day. Stored under the key `date`. */
export interface BodyWeight {
  schemaVersion: number;
  /** Local day, 'YYYY-MM-DD'. */
  date: string;
  weightKg: number;
}
