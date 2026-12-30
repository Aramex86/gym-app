/* tests for shared/libs/storage/migrate — the schema-migration runner. */
import { describe, expect, it } from 'vitest';
import { migrateRecord, MigrationError, type MigrationStep } from '../migrate';

const twoSteps: MigrationStep[] = [
  { from: 0, to: 1, upgrade: (v) => ({ ...v, doctorConfirmed: v.doctorConfirmed === true }) },
  { from: 1, to: 2, upgrade: (v) => ({ ...v, nickname: 'unknown' }) },
];

describe('migrateRecord', () => {
  it('runs a 0 → 1 → 2 ladder in order and ends at version 2', () => {
    const result = migrateRecord({ schemaVersion: 0, goal: 'mass' }, twoSteps, 2);
    expect(result).toEqual({ schemaVersion: 2, goal: 'mass', doctorConfirmed: false, nickname: 'unknown' });
  });

  it('returns a record already at the target as the same reference', () => {
    const record = { schemaVersion: 2, goal: 'mass' };
    expect(migrateRecord(record, twoSteps, 2)).toBe(record);
  });

  it('refuses a version newer than the target instead of truncating it', () => {
    try {
      migrateRecord({ schemaVersion: 3 }, twoSteps, 1);
      expect.unreachable('must throw');
    } catch (error) {
      expect(error).toBeInstanceOf(MigrationError);
      expect((error as MigrationError).code).toBe('too-new');
      expect((error as Error).message).toContain('3');
    }
  });

  it('throws missing-step when a ladder step is absent', () => {
    const oneStep: MigrationStep[] = [twoSteps[0]];
    expect(() => migrateRecord({ schemaVersion: 1 }, oneStep, 2))
      .toThrow(MigrationError);
    try {
      migrateRecord({ schemaVersion: 1 }, oneStep, 2);
      expect.unreachable();
    } catch (error) {
      expect((error as MigrationError).code).toBe('missing-step');
    }
  });

  it('throws not-a-record for an array and for a step returning a string', () => {
    expect(() => migrateRecord([1, 2], twoSteps, 2)).toThrow(MigrationError);
    const badStep: MigrationStep[] = [{ from: 0, to: 1, upgrade: () => 'nope' as unknown as Record<string, unknown> }];
    expect(() => migrateRecord({ schemaVersion: 0 }, badStep, 1)).toThrow(MigrationError);
  });

  it('does not mutate the input object', () => {
    const input = { schemaVersion: 0, goal: 'mass' };
    migrateRecord(input, twoSteps, 2);
    expect(input).toEqual({ schemaVersion: 0, goal: 'mass' });
    expect(input.schemaVersion).toBe(0);
  });
});
