/* entities/exercise/types — the closed domain lists and the exercise contract
   of the repository-local exercise catalogue (FSAA entities layer).
   No storage, no network, no UI: this slice is bundled typed data. */

/** All equipment the app can plan around. One exercise uses exactly one value. */
export const EQUIPMENT = [
  'barbell',
  'dumbbells',
  'cables',
  'machines',
  'pull-up-bar',
  'kettlebells',
  'body-weight',
] as const;
export type Equipment = (typeof EQUIPMENT)[number];

/** Closed muscle-group taxonomy: prime movers and meaningful synergists only. */
export const MUSCLE_GROUPS = [
  'chest',
  'back',
  'shoulders',
  'biceps',
  'triceps',
  'core',
  'glutes',
  'quadriceps',
  'hamstrings',
  'calves',
] as const;
export type MuscleGroup = (typeof MUSCLE_GROUPS)[number];

/** Health areas a user may want to keep unloaded; tags come from plan section 5. */
export const SORE_AREAS = [
  'back',
  'knees',
  'shoulders',
  'neck',
  'elbows',
  'wrists',
] as const;
export type SoreArea = (typeof SORE_AREAS)[number];

/** Repeatable rep bounds; timed holds are not encoded as repetitions. */
export interface RepRange {
  readonly min: number;
  readonly max: number;
}

export interface Exercise {
  readonly id: string;
  /** Canonical Russian display name; history refers to the stable id. */
  readonly name: string;
  readonly muscleGroups: readonly MuscleGroup[];
  readonly equipment: Equipment;
  readonly soreAreas: readonly SoreArea[];
  /** Increment the load comes in: null for body-weight and unweighted pull-up-bar work. */
  readonly weightStepKg: number | null;
  /**
   * Careful novice starting load, aligned to weightStepKg. Weight meaning: total bar
   * weight for barbell, per implement for dumbbells/kettlebells, selected stack/load
   * for cables/machines. null for body-weight and unweighted pull-up-bar entries;
   * it is a starting point, not a recommendation to increase it.
   */
  readonly startingWeightKg: number | null;
  readonly repRange: RepRange;
  /** Directional suggested alternatives; must share a muscle group and stay valid. */
  readonly replacementIds: readonly string[];
}
