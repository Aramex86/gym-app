/* entities/profile — data access for the one profile record on the phone
   (FSAA entities layer). Reads and writes go through src/shared/libs/storage;
   no fetch, no UI, no alert here. This entity becomes the first consumer of
   the backup registry (src/entities/backup). */

import type { RecordBackup, Storage, StoredEntry } from '@shared/libs/storage';
import { migrateRecord, MigrationError } from '@shared/libs/storage';
import { STORES, getStorage } from '@shared/config/storage';
import { bodyWeightEntry, localDateKey } from '@entities/body-weight';
import { EQUIPMENT, SORE_AREAS, type Equipment, type SoreArea } from '@entities/exercise';
import {
  DOCTOR_FLAGS,
  EXPERIENCES,
  GOALS,
  PROFILE_SCHEMA_VERSION,
  SESSION_MINUTES,
  type DoctorFlag,
  type Experience,
  type Goal,
  type OnboardingDraft,
  type Profile,
  type WeekDay,
} from './types';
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

/** A ready store entry for `storage.replaceAll`, so the plan entity can write
    the profile in its own transaction. Throws RangeError on a wrong
    schemaVersion (same rule as saveProfile). */
export function profileEntry(profile: Profile): StoredEntry & { store: string } {
  if (profile.schemaVersion !== PROFILE_SCHEMA_VERSION) {
    throw new RangeError(`profileEntry expects schemaVersion ${PROFILE_SCHEMA_VERSION}, got ${profile.schemaVersion}`);
  }
  return { store: STORES.profile, key: PROFILE_KEY, value: profile };
}

/** Removes the profile record. */
export async function deleteProfile(storage: Storage = getStorage()): Promise<void> {
  await storage.remove(STORES.profile, PROFILE_KEY);
}

/** Key of the unfinished onboarding in the profile store. `readProfile` reads
    only PROFILE_KEY, so a draft is never taken for a finished profile. */
export const PROFILE_DRAFT_KEY = 'draft';

/** Number of onboarding screens; a saved step outside 1..this reads back as 1. */
export const ONBOARDING_STEPS = 6;

const DATE_PATTERN = /^\d{4}-\d{2}-\d{2}$/;
const WEEK_ORDER: readonly WeekDay[] = ['mon', 'tue', 'wed', 'thu', 'fri', 'sat', 'sun'];
const DRAFT_EQUIPMENT: readonly Equipment[] = EQUIPMENT.filter((item) => item !== 'body-weight');
/** Same limit as HEALTH_DETAILS_MAX in the onboarding config; an entity may not import a feature. */
const DETAILS_MAX = 500;
/** Members of `allowed` found in `raw`, once each, in the order of `allowed`. Not an array -> []. */
const pickFrom = <T extends string>(raw: unknown, allowed: readonly T[]): T[] =>
  Array.isArray(raw) ? allowed.filter((item) => raw.includes(item)) : [];
const finiteOrNull =(value: unknown): number | null =>
  typeof value === 'number' && Number.isFinite(value) ? value : null;

/** The stored onboarding draft, or null when there is none. A field that is not
    valid becomes its "not answered" value; ranges are not checked here (UI config).
    A MigrationError (e.g. `too-new`) propagates unchanged. */
export async function readOnboardingDraft(storage: Storage = getStorage()): Promise<OnboardingDraft | null> {
  const stored = await storage.get(STORES.profile, PROFILE_DRAFT_KEY);
  if (stored === undefined) return null;
  const raw = migrateRecord(stored, PROFILE_MIGRATIONS, PROFILE_SCHEMA_VERSION) as Record<string, unknown>;
  const step = raw.step;
  return {
    schemaVersion: PROFILE_SCHEMA_VERSION,
    step: typeof step === 'number' && Number.isInteger(step) && step >= 1 && step <= ONBOARDING_STEPS ? step : 1,
    goal: (GOALS as readonly unknown[]).includes(raw.goal) ? (raw.goal as Goal) : null,
    heightCm: finiteOrNull(raw.heightCm),
    weightKg: finiteOrNull(raw.weightKg),
    age: finiteOrNull(raw.age),
    breakMonths: finiteOrNull(raw.breakMonths),
    experience: (EXPERIENCES as readonly unknown[]).includes(raw.experience) ? (raw.experience as Experience) : null,
    weightDate: typeof raw.weightDate === 'string' && DATE_PATTERN.test(raw.weightDate) ? raw.weightDate : null,
    days: pickFrom(raw.days, WEEK_ORDER),
    minutes: (SESSION_MINUTES as readonly unknown[]).includes(raw.minutes) ? (raw.minutes as number) : null,
    equipment: pickFrom(raw.equipment, DRAFT_EQUIPMENT),
    soreAreas: pickFrom<SoreArea>(raw.soreAreas, SORE_AREAS),
    doctorFlags: pickFrom<DoctorFlag>(raw.doctorFlags, DOCTOR_FLAGS),
    doctorConfirmed: raw.doctorConfirmed === true,
    healthDetails: typeof raw.healthDetails === 'string' ? raw.healthDetails.slice(0, DETAILS_MAX) : '',
  };
}

/** Writes the whole draft. When it holds a weight, the bodyWeight record of that
    day is written in the SAME transaction (date = draft.weightDate, else today).
    Returns the saved draft with `weightDate` filled, so the caller can keep it.
    A wrong schemaVersion is a caller bug and throws RangeError before any write. */
export async function saveOnboardingDraft(
  draft: OnboardingDraft,
  storage: Storage = getStorage(),
  now: Date = new Date(),
): Promise<OnboardingDraft> {
  if (draft.schemaVersion !== PROFILE_SCHEMA_VERSION) {
    throw new RangeError(`saveOnboardingDraft expects schemaVersion ${PROFILE_SCHEMA_VERSION}, got ${draft.schemaVersion}`);
  }
  if (draft.weightKg === null) {
    await storage.put(STORES.profile, PROFILE_DRAFT_KEY, draft);
    return draft;
  }
  const date = draft.weightDate ?? localDateKey(now);
  const saved: OnboardingDraft = { ...draft, weightDate: date };
  await storage.replaceAll({
    clear: [],
    puts: [
      { store: STORES.profile, key: PROFILE_DRAFT_KEY, value: saved },
      bodyWeightEntry(date, draft.weightKg),
    ],
  });
  return saved;
}
