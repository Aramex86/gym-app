/* entities/settings — data access for the settings record. The one rule that
   shapes everything here: the access code never reaches a backup file
   (`toFile` drops it) and never comes back from one (`fromFile` ignores it),
   because a strict wipe after a restore would otherwise lock the owner out
   of the model. */

import type { RecordBackup, Storage } from '@shared/libs/storage';
import { migrateRecord } from '@shared/libs/storage';
import { STORES, getStorage } from '@shared/config/storage';
import { SETTINGS_DEFAULTS, SETTINGS_SCHEMA_VERSION, type Settings } from './types';

export const SETTINGS_KEY = 'current';

/** How the settings record takes part in a backup: the file has no access
    code, and when the file has no settings entry the phone keeps its own. */
export const settingsRecord: RecordBackup = {
  store: STORES.settings,
  version: SETTINGS_SCHEMA_VERSION,
  migrations: [],
  keepWhenMissing: true,
  toFile: (value) => {
    // WHY: this single line keeps the access code out of the file. A copy
    // without the key, never a null field — grep for the code must find nothing.
    const copy: Record<string, unknown> = { ...value };
    delete copy.accessCode;
    return copy;
  },
  fromFile: (file, current) => ({
    schemaVersion: SETTINGS_SCHEMA_VERSION,
    // The code on the phone stays; a hand-edited file cannot inject one.
    accessCode: typeof current?.accessCode === 'string' ? current.accessCode : null,
    lastBackupAt: typeof file.lastBackupAt === 'string' ? file.lastBackupAt : null,
  }),
};

/** The settings on the phone; the defaults when nothing was saved yet. A
    failed read rejects — the defaults replace only an absent record. */
export async function readSettings(storage: Storage = getStorage()): Promise<Settings> {
  const stored = await storage.get(STORES.settings, SETTINGS_KEY);
  if (stored === undefined) return { ...SETTINGS_DEFAULTS };
  const migrated = migrateRecord(stored, settingsRecord.migrations, SETTINGS_SCHEMA_VERSION);
  return {
    ...SETTINGS_DEFAULTS,
    ...migrated,
    // A missing field becomes null, never undefined (docs/plan.md §6 record shape).
    schemaVersion: SETTINGS_SCHEMA_VERSION,
    accessCode: typeof migrated.accessCode === 'string' ? migrated.accessCode : null,
    lastBackupAt: typeof migrated.lastBackupAt === 'string' ? migrated.lastBackupAt : null,
  };
}

/** Writes the whole settings record. A wrong schemaVersion is a caller bug. */
export async function saveSettings(settings: Settings, storage: Storage = getStorage()): Promise<void> {
  if (settings.schemaVersion !== SETTINGS_SCHEMA_VERSION) {
    throw new RangeError(`saveSettings expects schemaVersion ${SETTINGS_SCHEMA_VERSION}, got ${settings.schemaVersion}`);
  }
  await storage.put(STORES.settings, SETTINGS_KEY, settings);
}

/** Trims the code; an empty (or only blank) string clears it. Never touches
    `lastBackupAt`: it reads, changes and writes one record. */
export async function saveAccessCode(code: string, storage: Storage = getStorage()): Promise<void> {
  const trimmed = code.trim();
  const current = await readSettings(storage);
  await saveSettings({ ...current, accessCode: trimmed === '' ? null : trimmed }, storage);
}

/** Records the moment a backup file reached the disk. */
export async function markBackupMade(at: string, storage: Storage = getStorage()): Promise<void> {
  if (Number.isNaN(new Date(at).getTime())) {
    throw new RangeError('markBackupMade expects an ISO date');
  }
  const current = await readSettings(storage);
  await saveSettings({ ...current, lastBackupAt: at }, storage);
}
