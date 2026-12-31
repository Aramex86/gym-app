/* entities/plan/api — data access for stored plan versions (FSAA entities
   layer). Storage port only: no UI, no fetch. Versions are never deleted. */

import type { RecordBackup, Storage, StoredEntry, StoreName } from '@shared/libs/storage';
import { migrateRecord } from '@shared/libs/storage';
import { STORES, getStorage } from '@shared/config/storage';
import { localDateKey } from '@entities/body-weight';
import { profileEntry, type Profile } from '@entities/profile';
import { PLAN_SCHEMA_VERSION, type HealthBasis, type PlanContent, type StoredPlan } from './types';

/** How plan versions take part in a backup file: unchanged, and if the file
    has none, the phone keeps none. */
export const planRecord: RecordBackup = {
  store: STORES.plan,
  version: PLAN_SCHEMA_VERSION,
  migrations: [],
  toFile: (value) => ({ ...value }),
  fromFile: (file) => ({ ...file }),
  keepWhenMissing: false,
};

const planKey = (version: number): string => String(version).padStart(6, '0');

/** All stored versions, each at the current schema version, oldest first.
    A record newer than PLAN_SCHEMA_VERSION throws MigrationError('too-new'). */
async function readAll(storage: Storage): Promise<StoredPlan[]> {
  const entries = await storage.list(STORES.plan);
  return entries
    .map((entry) => migrateRecord(entry.value, [], PLAN_SCHEMA_VERSION) as unknown as StoredPlan)
    .sort((a, b) => a.version - b.version);
}

/** The plan with the highest version, or null when the store is empty. Read
    errors and MigrationError propagate: a failed read is never "no plan".
    @param storage defaults to the app storage */
export async function readCurrentPlan(storage: Storage = getStorage()): Promise<StoredPlan | null> {
  const all = await readAll(storage);
  return all.length === 0 ? null : all[all.length - 1];
}

/** Writes the profile and a new plan version (highest + 1, or 1) in ONE
    transaction; older versions stay. Returns the stored plan. On any error
    nothing is written. Do not use to save a profile alone.
    @param profile the profile to save
    @param content the generated plan or the not-enough result
    @param basis health answers the plan was built on
    @param storage defaults to the app storage
    @param now the moment of the press (createdOn) */
export async function saveProfileWithPlan(
  profile: Profile,
  content: PlanContent,
  basis: HealthBasis,
  storage: Storage = getStorage(),
  now: Date = new Date(),
): Promise<StoredPlan> {
  const entry = profileEntry(profile);
  const all = await readAll(storage);
  const version = all.length === 0 ? 1 : all[all.length - 1].version + 1;
  const stored: StoredPlan = {
    schemaVersion: PLAN_SCHEMA_VERSION,
    version,
    createdOn: localDateKey(now),
    basis,
    ...content,
  };
  await storage.replaceAll({
    clear: [],
    puts: [entry, { store: STORES.plan, key: planKey(version), value: stored }],
  });
  return stored;
}

/** Writes a new plan version (highest + 1, or 1) and `extra` entries in ONE transaction;
    older versions stay. Returns the stored plan. On any error nothing is written and it rejects.
    Do not use when the profile is saved too: that is saveProfileWithPlan.
    @param content the generated plan or the not-enough result
    @param basis health answers the plan was built on
    @param extra further entries written in the same transaction
    @param storage defaults to the app storage
    @param now the moment of the press (createdOn) */
export async function savePlanVersion(
  content: PlanContent,
  basis: HealthBasis,
  extra: readonly (StoredEntry & { store: StoreName })[],
  storage: Storage = getStorage(),
  now: Date = new Date(),
): Promise<StoredPlan> {
  const all = await readAll(storage);
  const version = all.length === 0 ? 1 : all[all.length - 1].version + 1;
  const stored: StoredPlan = {
    schemaVersion: PLAN_SCHEMA_VERSION,
    version,
    createdOn: localDateKey(now),
    basis,
    ...content,
  };
  await storage.replaceAll({
    clear: [],
    puts: [{ store: STORES.plan, key: planKey(version), value: stored }, ...extra],
  });
  return stored;
}
