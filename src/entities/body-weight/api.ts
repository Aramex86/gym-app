/* entities/body-weight/api — data access for body-weight records (FSAA entities
   layer). Same pattern as entities/profile: storage port only, no UI, no fetch. */

import type { RecordBackup, Storage, StoredEntry } from '@shared/libs/storage';
import { STORES, getStorage } from '@shared/config/storage';
import { BODY_WEIGHT_SCHEMA_VERSION, type BodyWeight } from './types';

const DATE_PATTERN = /^\d{4}-\d{2}-\d{2}$/;

/** Local day as 'YYYY-MM-DD'. Use it for the athlete's own day, not for UTC dates.
    @param now the moment to format; defaults to the current time. */
export function localDateKey(now: Date = new Date()): string {
  // WHY: toISOString() is UTC and would give the wrong day near midnight.
  const month = String(now.getMonth() + 1).padStart(2, '0');
  const day = String(now.getDate()).padStart(2, '0');
  return `${now.getFullYear()}-${month}-${day}`;
}

/** How body-weight records take part in a backup file: unchanged. */
export const bodyWeightRecord: RecordBackup = {
  store: STORES.bodyWeight,
  version: BODY_WEIGHT_SCHEMA_VERSION,
  migrations: [],
  toFile: (value) => ({ ...value }),
  fromFile: (file) => ({ ...file }),
  keepWhenMissing: false,
};

/** A ready store entry for `storage.replaceAll`, so another entity can write a
    weight inside its own transaction. Does not validate; for a plain write use saveBodyWeight.
    @param date local day key, also the record key
    @param weightKg the weight in kilograms */
export function bodyWeightEntry(date: string, weightKg: number): StoredEntry & { store: string } {
  const value: BodyWeight = { schemaVersion: BODY_WEIGHT_SCHEMA_VERSION, date, weightKg };
  return { store: STORES.bodyWeight, key: date, value };
}

/** All records, oldest day first. */
export async function listBodyWeights(storage: Storage = getStorage()): Promise<BodyWeight[]> {
  const entries = await storage.list(STORES.bodyWeight);
  return entries
    .map((entry) => entry.value as BodyWeight)
    .sort((a, b) => (a.date < b.date ? -1 : a.date > b.date ? 1 : 0));
}

/** Writes one record under its date; a second save on the same day replaces it.
    Throws RangeError on a wrong schemaVersion, a bad date or a weight that is not > 0. */
export async function saveBodyWeight(entry: BodyWeight, storage: Storage = getStorage()): Promise<void> {
  if (entry.schemaVersion !== BODY_WEIGHT_SCHEMA_VERSION) {
    throw new RangeError(`saveBodyWeight expects schemaVersion ${BODY_WEIGHT_SCHEMA_VERSION}, got ${entry.schemaVersion}`);
  }
  if (!DATE_PATTERN.test(entry.date)) {
    throw new RangeError(`saveBodyWeight expects date YYYY-MM-DD, got "${entry.date}"`);
  }
  if (!Number.isFinite(entry.weightKg) || entry.weightKg <= 0) {
    throw new RangeError(`saveBodyWeight expects weightKg > 0, got ${entry.weightKg}`);
  }
  await storage.put(STORES.bodyWeight, entry.date, entry);
}
