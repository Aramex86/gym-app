/* entities/backup — the whole-file check that runs before a single byte is
   written to the phone. A file passes completely or nothing is restored:
   validate first, then hand the parsed file to the restore. */

import { RECORD_STORES } from '@shared/config/storage';
import type { BackupEntry, BackupFile, BackupStore } from './types';
import { BACKUP_FORMAT_VERSION } from './types';

export type RestoreErrorCode =
  | 'invalid-json'         // the text is not JSON
  | 'not-a-backup'         // JSON, but not a gym-app backup
  | 'unsupported-version'  // made by a newer app build (or an unknown older one)
  | 'invalid-record'       // a broken or unknown record inside an otherwise valid file
  | 'too-new-record'       // a record whose schemaVersion is newer than this build reads
  | 'unreadable-record'    // a record this build cannot migrate to its current schema
  | 'read-failed'          // current data could not be read; nothing was written
  | 'write-failed';        // the one transaction aborted; nothing was written

export class RestoreError extends Error {
  readonly code: RestoreErrorCode;

  constructor(code: RestoreErrorCode, message: string) {
    super(message);
    this.name = 'RestoreError';
    this.code = code;
  }
}

const isPlainObject = (value: unknown): value is Record<string, unknown> =>
  typeof value === 'object' && value !== null && !Array.isArray(value);

/** Checks the whole file (JSON, header, stores, entries, no repeated key).
    Throws RestoreError on the first failure, with the failing path in the
    message; writes nothing. Unknown extra keys are ignored. */
export function parseBackup(text: string): BackupFile {
  let parsed: unknown;
  try {
    parsed = JSON.parse(text);
  } catch (error) {
    throw new RestoreError('invalid-json', `Backup file is not JSON: ${(error as Error).message}`);
  }
  if (!isPlainObject(parsed) || typeof parsed.formatVersion !== 'number' ||
      !Number.isInteger(parsed.formatVersion) || !Array.isArray(parsed.records)) {
    throw new RestoreError(
      'not-a-backup',
      `Not a gym-app backup file: formatVersion is ${isPlainObject(parsed) ? 'missing' : 'not a whole number'}`,
    );
  }
  if (parsed.formatVersion !== BACKUP_FORMAT_VERSION) {
    // There is no older format yet, so both directions are unsupported.
    throw new RestoreError(
      'unsupported-version',
      `Backup format version ${parsed.formatVersion} is ${parsed.formatVersion > BACKUP_FORMAT_VERSION ? 'newer' : 'older'} than ${BACKUP_FORMAT_VERSION}`,
    );
  }
  if (typeof parsed.createdAt !== 'string' || parsed.createdAt === '') {
    throw new RestoreError('not-a-backup', 'Not a gym-app backup file: createdAt is missing');
  }

  const seen = new Set<string>();
  const records: BackupStore[] = [];
  for (const [index, rawStore] of (parsed.records as unknown[]).entries()) {
    if (!isPlainObject(rawStore) || typeof rawStore.store !== 'string' ||
        !(RECORD_STORES as readonly string[]).includes(rawStore.store)) {
      throw new RestoreError(
        'invalid-record',
        `records[${index}].store ${isPlainObject(rawStore) && typeof rawStore.store === 'string' ? `"${rawStore.store}"` : ''} is not a store of this app`,
      );
    }
    if (!Array.isArray(rawStore.entries)) {
      throw new RestoreError('invalid-record', `records[${index}].entries is not an array`);
    }
    const entries: BackupEntry[] = [];
    for (const [entryIndex, rawEntry] of (rawStore.entries as unknown[]).entries()) {
      if (!isPlainObject(rawEntry) || typeof rawEntry.key !== 'string' || rawEntry.key === '') {
        throw new RestoreError('invalid-record', `records[${index}].entries[${entryIndex}] must have a non-empty string key`);
      }
      if (!isPlainObject(rawEntry.value) || typeof rawEntry.value.schemaVersion !== 'number' ||
          !Number.isInteger(rawEntry.value.schemaVersion) || rawEntry.value.schemaVersion < 0) {
        throw new RestoreError('invalid-record', `records[${index}].entries[${entryIndex}] must be an object with an integer schemaVersion`);
      }
      const identity = `${rawStore.store}\u0000${rawEntry.key}`;
      if (seen.has(identity)) {
        throw new RestoreError('invalid-record', `records[${index}].entries[${entryIndex}] repeats key "${rawEntry.key}"`);
      }
      seen.add(identity);
      entries.push({ key: rawEntry.key, value: rawEntry.value });
    }
    records.push({ store: rawStore.store, entries });
  }
  return { formatVersion: parsed.formatVersion, createdAt: parsed.createdAt, records };
}
