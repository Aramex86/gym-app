/* shared/libs/storage — the one migration runner for stored records.
   Ladders (the record-specific steps) are supplied by the entity; this file
   only knows how to walk from one schemaVersion to the next. It never
   returns a record it cannot vouch for: unknown state throws. */

export interface MigrationStep {
  /** Version the step starts from. */
  from: number;
  /** Version the step produces. Must be greater than `from`. */
  to: number;
  /** Pure: returns a new object, does not touch its argument. */
  upgrade(value: Record<string, unknown>): Record<string, unknown>;
}

export type MigrationErrorCode = 'not-a-record' | 'missing-step' | 'too-new';

export class MigrationError extends Error {
  readonly code: MigrationErrorCode;

  constructor(code: MigrationErrorCode, message: string) {
    super(message);
    this.name = 'MigrationError';
    this.code = code;
  }
}

/** A stored record: a plain object whose `schemaVersion` is a whole number ≥ 0. */
interface VersionedRecord extends Record<string, unknown> {
  schemaVersion: number;
}

const isPlainObject = (value: unknown): value is Record<string, unknown> =>
  typeof value === 'object' && value !== null && !Array.isArray(value);

const isVersionedRecord = (value: unknown): value is VersionedRecord =>
  isPlainObject(value) &&
  typeof value.schemaVersion === 'number' &&
  Number.isInteger(value.schemaVersion) &&
  value.schemaVersion >= 0;

/* The plan only requires the step's result to be a non-array object; the
   runner overwrites `schemaVersion`, so its value there is irrelevant. */
const isUpgradeResult = (value: unknown): value is Record<string, unknown> => isPlainObject(value);

/** Brings a stored record to `targetVersion`, or throws — it never returns a
    record it cannot vouch for. The input object is never mutated. */
export function migrateRecord(
  value: unknown,
  steps: readonly MigrationStep[],
  targetVersion: number,
): Record<string, unknown> {
  if (!isVersionedRecord(value)) {
    throw new MigrationError('not-a-record', 'record must be an object with an integer schemaVersion');
  }
  if (value.schemaVersion === targetVersion) return value; // same reference
  if (value.schemaVersion > targetVersion) {
    throw new MigrationError('too-new', `record schemaVersion ${value.schemaVersion} is newer than ${targetVersion}`);
  }

  let current: Record<string, unknown> = { ...value }; // copy: the input object is never mutated
  for (let version = value.schemaVersion; version < targetVersion; ) {
    const step = steps.find((candidate) => candidate.from === version);
    // A step with `to <= from` is as good as no step at all.
    if (!step || step.to <= step.from) {
      throw new MigrationError('missing-step', `no migration from schemaVersion ${version}`);
    }
    const upgraded = step.upgrade(current);
    if (!isUpgradeResult(upgraded)) {
      throw new MigrationError('not-a-record', `migration ${step.from} → ${step.to} did not return a record object`);
    }
    // WHY: the runner sets schemaVersion itself — the version is never taken
    // from the step's return value.
    current = { ...upgraded, schemaVersion: step.to };
    version = step.to;
  }
  if (current.schemaVersion !== targetVersion) {
    throw new MigrationError('missing-step', `no migration path from schemaVersion ${value.schemaVersion} to ${targetVersion}`);
  }
  return current;
}
