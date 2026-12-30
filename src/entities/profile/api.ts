/* entities/profile — data access for the one profile record on the phone
   (FSAA entities layer). Reads and writes go through src/shared/libs/storage;
   no fetch, no UI, no alert here. This entity becomes the first consumer of
   the backup registry (src/entities/backup). */

import type { RecordBackup, Storage } from '@shared/libs/storage';
import { migrateRecord, MigrationError } from '@shared/libs/storage';
import { STORES, getStorage } from '@shared/config/storage';
import { PROFILE_SCHEMA_VERSION, type Profile } from './types';
import { PROFILE_MIGRATIONS } from './migrations';

/** Singleton record: the phone belongs to one athlete. */
export const PROFILE_KEY = 'current';

/** How the profile record takes part in a backup file: unchanged, and if the
    file has none, the phone keeps none. */
export const profileRecord: RecordBackup = {
  store: STORES.profile,
  version: PROFILE_SCHEMA_VERSION,
  migrations: PROFILE_MIGRATIONS,
  toFile: (value) => ({ ...value }),
  fromFile: (file) => ({ ...file }),
  keepWhenMissing: false,
};

/** The stored profile at the current schema version, or null when the phone
    has none. Reading never writes the migrated value back: a read must not
    fail because of a write, and the migration is deterministic anyway. */
export async function readProfile(storage: Storage = getStorage()): Promise<Profile | null> {
  const stored = await storage.get(STORES.profile, PROFILE_KEY);
  if (stored === undefined) return null;
  // A MigrationError (e.g. `too-new`) propagates unchanged: the caller gets
  // the reason and no profile in its place.
  const migrated = migrateRecord(stored, PROFILE_MIGRATIONS, PROFILE_SCHEMA_VERSION);
  if (migrated.schemaVersion !== PROFILE_SCHEMA_VERSION) {
    throw new MigrationError(
      'missing-step',
      `profile ladder ends at schemaVersion ${migrated.schemaVersion}, expected ${PROFILE_SCHEMA_VERSION}`,
    );
  }
  return migrated as unknown as Profile;
}

/** Writes the whole profile as one record. A wrong schemaVersion is a caller
    bug (a silent rewrite would hide it), so it throws instead of fixing it. */
export async function saveProfile(profile: Profile, storage: Storage = getStorage()): Promise<void> {
  if (profile.schemaVersion !== PROFILE_SCHEMA_VERSION) {
    throw new RangeError(`saveProfile expects schemaVersion ${PROFILE_SCHEMA_VERSION}, got ${profile.schemaVersion}`);
  }
  await storage.put(STORES.profile, PROFILE_KEY, profile);
}

/** Removes the profile record. */
export async function deleteProfile(storage: Storage = getStorage()): Promise<void> {
  await storage.remove(STORES.profile, PROFILE_KEY);
}
