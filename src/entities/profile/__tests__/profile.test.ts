/* tests for entities/profile — read, save, delete and the migration ladder
   over an in-memory storage (vitest node environment). */
import { describe, expect, it } from 'vitest';
import { createMemoryDriver } from '@shared/libs/storage/testing/memory-driver';
import { createStorage, Storage } from '@shared/libs/storage';
import { STORES } from '@shared/config/storage';
import { PROFILE_SCHEMA_VERSION, type Profile } from '../types';
import { PROFILE_KEY, deleteProfile, readProfile, saveProfile } from '../api';

const profile = (): Profile => ({
  schemaVersion: PROFILE_SCHEMA_VERSION,
  goal: 'mass',
  heightCm: 180,
  weightKg: 80,
  age: 30,
  experience: 'beginner',
  breakMonths: 0,
  days: ['mon', 'wed'],
  minutes: 45,
  equipment: ['dumbbells'],
  soreAreas: [],
  medical: {
    heart: false, bloodPressure: false, surgery: false, freshInjury: false,
    diabetes: false, kidney: false, stomach: false,
  },
  doctorConfirmed: true,
});

const makeStorage = (): Storage => createStorage(createMemoryDriver([STORES.profile, STORES.settings]), [STORES.profile, STORES.settings]);

describe('profile api', () => {
  it('save → read returns the same profile', async () => {
    const storage = makeStorage();
    const value = profile();
    await saveProfile(value, storage);
    expect(await readProfile(storage)).toEqual(value);
  });

  it('read with nothing stored gives null', async () => {
    const storage = makeStorage();
    expect(await readProfile(storage)).toBeNull();
  });

  it('delete after save → read gives null', async () => {
    const storage = makeStorage();
    await saveProfile(profile(), storage);
    await deleteProfile(storage);
    expect(await readProfile(storage)).toBeNull();
  });

  it('a version-0 record is read as version 1 with doctorConfirmed false, and reading does not write back', async () => {
    const storage = makeStorage();
    await storage.put(STORES.profile, PROFILE_KEY, { schemaVersion: 0, goal: 'mass' });
    const read = await readProfile(storage);
    expect(read).toEqual({ ...(await storage.get(STORES.profile, PROFILE_KEY)) as object, schemaVersion: 1, doctorConfirmed: false });
    expect(read?.doctorConfirmed).toBe(false);
    expect(read?.schemaVersion).toBe(1);
    // the stored row is still version 0 — read does not write
    expect(await storage.get(STORES.profile, PROFILE_KEY)).toMatchObject({ schemaVersion: 0 });
  });

  it('a version-2 record is refused with too-new', async () => {
    const storage = makeStorage();
    await storage.put(STORES.profile, PROFILE_KEY, { schemaVersion: 2, goal: 'mass' });
    let error: unknown;
    try {
      await readProfile(storage);
    } catch (caught) {
      error = caught;
    }
    expect((error as { code?: string }).code).toBe('too-new');
    expect((error as Error).name).toBe('MigrationError');
  });

  it('saveProfile refuses a wrong schemaVersion and the store stays empty', async () => {
    const storage = makeStorage();
    await expect(saveProfile({ ...profile(), schemaVersion: 0 }, storage)).rejects.toThrow(RangeError);
    expect(await storage.list(STORES.profile)).toEqual([]);
  });
});
