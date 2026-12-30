/* tests for entities/backup/parseBackup — the whole-file validation. */
import { describe, expect, it } from 'vitest';
import { BACKUP_FORMAT_VERSION } from '../types';
import { parseBackup, RestoreError } from '../parse';

const validFile = (): string => JSON.stringify({
  formatVersion: BACKUP_FORMAT_VERSION,
  createdAt: '2026-12-30T10:00:00.000Z',
  records: [
    {
      store: 'profile',
      entries: [{ key: 'current', value: { schemaVersion: 1, goal: 'mass' } }],
    },
    { store: 'settings', entries: [] },
  ],
});

const codeOf = (text: string): string => {
  try {
    parseBackup(text);
  } catch (error) {
    expect(error).toBeInstanceOf(RestoreError);
    return (error as RestoreError).code;
  }
  return 'no-error';
};

describe('parseBackup', () => {
  it('parses a correct file and keeps its entries', () => {
    const file = parseBackup(validFile());
    expect(file.formatVersion).toBe(BACKUP_FORMAT_VERSION);
    expect(file.records).toHaveLength(2);
    expect(file.records[0]).toEqual({
      store: 'profile',
      entries: [{ key: 'current', value: { schemaVersion: 1, goal: 'mass' } }],
    });
  });

  it('rejects text that is not JSON', () => {
    expect(codeOf('not json')).toBe('invalid-json');
  });

  it('rejects JSON that is not a gym-app backup', () => {
    expect(codeOf('{"hello":1}')).toBe('not-a-backup');
  });

  it('rejects a file whose format version is unsupported in either direction', () => {
    const newer = JSON.parse(validFile()) as { formatVersion: number };
    newer.formatVersion = 2;
    expect(codeOf(JSON.stringify(newer))).toBe('unsupported-version');
    const older = JSON.parse(validFile()) as { formatVersion: number };
    older.formatVersion = 0;
    expect(codeOf(JSON.stringify(older))).toBe('unsupported-version');
  });

  it('rejects a file missing createdAt', () => {
    const file = JSON.parse(validFile()) as Record<string, unknown>;
    delete file.createdAt;
    expect(codeOf(JSON.stringify(file))).toBe('not-a-backup');
  });

  it('rejects an unknown store', () => {
    const file = JSON.parse(validFile()) as { records: [{ store: string }] };
    file.records[0].store = 'foo';
    expect(codeOf(JSON.stringify(file))).toBe('invalid-record');
    expect(() => parseBackup(JSON.stringify(file))).toThrow(/records\[0\]/);
  });

  it('rejects an entry without an integer schemaVersion', () => {
    const file = JSON.parse(validFile()) as { records: [{ entries: [{ value: Record<string, unknown> }] }] };
    delete file.records[0].entries[0].value.schemaVersion;
    expect(codeOf(JSON.stringify(file))).toBe('invalid-record');
    file.records[0].entries[0].value.schemaVersion = 1.5;
    expect(codeOf(JSON.stringify(file))).toBe('invalid-record');
  });

  it('rejects a repeated store + key and a non-array entries', () => {
    const duplicate = JSON.parse(validFile()) as { records: [{ entries: unknown[] }] };
    duplicate.records[0].entries.push(duplicate.records[0].entries[0]);
    expect(codeOf(JSON.stringify(duplicate))).toBe('invalid-record');
    const brokenEntries = JSON.parse(validFile()) as { records: [{ entries: unknown }] };
    brokenEntries.records[0].entries = 'oops';
    expect(codeOf(JSON.stringify(brokenEntries))).toBe('invalid-record');
  });

  it('accepts unknown extra keys on the file', () => {
    const file = JSON.parse(validFile()) as Record<string, unknown>;
    file.someFutureField = { a: 1 };
    expect(() => parseBackup(JSON.stringify(file))).not.toThrow();
  });
});
