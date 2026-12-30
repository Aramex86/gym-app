/* entities/backup — reads every record on the phone into a backup file object
   and restores a file back in one transaction. Nothing here writes a file to
   disk (task 16 does the Blob download) and nothing shows UI. */

import type { RecordBackup, Storage } from '@shared/libs/storage';
import { migrateRecord, MigrationError } from '@shared/libs/storage';
import { RECORD_STORES, getStorage } from '@shared/config/storage';
import type { BackupFile, BackupStore } from './types';
import { BACKUP_FORMAT_VERSION } from './types';
import { parseBackup, RestoreError } from './parse';
import { RECORD_BACKUPS } from './registry';

/** Every record on the phone, at the current schema version, minus what the
    entities keep off the file (the settings access code). Changes nothing:
    no write to the database happens here. */
export async function createBackup(storage: Storage = getStorage()): Promise<BackupFile> {
  const records: BackupStore[] = [];
  for (const record of RECORD_BACKUPS) {
    const entries = [];
    for (const entry of await storage.list(record.store)) {
      // A `too-new` MigrationError propagates unchanged: the phone holds a
      // record this build cannot put into a file, and a silent drop would
      // make a backup that loses data.
      const migrated = migrateRecord(entry.value, record.migrations, record.version);
      const inFile = record.toFile(migrated);
      if (inFile !== null) entries.push({ key: entry.key, value: inFile });
    }
    records.push({ store: record.store, entries });
  }
  return {
    formatVersion: BACKUP_FORMAT_VERSION,
    createdAt: new Date().toISOString(),
    records,
  };
}

/** The text of the one JSON file a later screen saves with a Blob download. */
export function backupToJson(file: BackupFile): string {
  return JSON.stringify(file, null, 2);
}

/** Checks the whole file, then replaces all data in one transaction. Throws
    RestoreError before anything is written if the file is not valid — that
    includes a record whose schema this build cannot migrate (review P2) —
    and on a failed write the transaction aborts, so the old data stays. */
export async function restoreBackup(json: string, storage: Storage = getStorage()): Promise<void> {
  const file = parseBackup(json);

  // This read is outside the transaction on purpose: it only feeds `fromFile`
  // (the phone's access code). A failed read means nothing was written yet.
  const byStore = new Map<string, Map<string, Record<string, unknown>>>();
  try {
    for (const store of RECORD_STORES) {
      const rows = await storage.list(store);
      byStore.set(store, new Map(rows.map((row) => [row.key, row.value as Record<string, unknown>])));
    }
  } catch {
    throw new RestoreError('read-failed', 'Could not read the current data; nothing was changed.');
  }

  // Build the whole write list in memory first — still writing nothing.
  const puts: { store: string; key: string; value: Record<string, unknown> }[] = [];
  for (const record of RECORD_BACKUPS) {
    const fileStoreIndex = file.records.findIndex((candidate) => candidate.store === record.store);
    const fileStore = fileStoreIndex >= 0 ? file.records[fileStoreIndex] : undefined;
    if (!fileStore || fileStore.entries.length === 0) {
      // WHY: the file has nothing for this store, but the record type told us
      // to keep the phone's data (the access code must survive every restore).
      if (record.keepWhenMissing) {
        const current = byStore.get(record.store);
        if (current) {
          for (const [key, value] of current) puts.push({ store: record.store, key, value });
        }
      }
      continue;
    }
    const currentStore = byStore.get(record.store) ?? new Map<string, Record<string, unknown>>();
    for (const [entryIndex, entry] of fileStore.entries.entries()) {
      let migrated: Record<string, unknown>;
      try {
        migrated = migrateRecord(entry.value, record.migrations, record.version);
      } catch (error) {
        if (error instanceof MigrationError) {
          // WHY: the parser already accepted this file, so its caller is owed
          // the documented contract: one error type, RestoreError. 'too-new'
          // keeps its own code; every other migration failure is a record
          // this build cannot read (`missing-step`, `not-a-record`).
          throw new RestoreError(
            error.code === 'too-new' ? 'too-new-record' : 'unreadable-record',
            `records[${fileStoreIndex}].entries[${entryIndex}]: schemaVersion ${entry.value.schemaVersion} cannot be migrated to ${record.version}: ${error.message}`,
          );
        }
        throw error;
      }
      puts.push({ store: record.store, key: entry.key, value: record.fromFile(migrated, currentStore.get(entry.key)) });
    }
  }

  try {
    await storage.replaceAll({ clear: RECORD_STORES, puts });
  } catch {
    throw new RestoreError('write-failed', 'The data was not changed.');
  }
}
