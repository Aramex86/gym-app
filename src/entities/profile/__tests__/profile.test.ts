/* tests for entities/profile — read, save, delete and the migration ladder
   over an in-memory storage (vitest node environment). */
import { describe, expect, it } from 'vitest';
import { createMemoryDriver } from '@shared/libs/storage/testing/memory-driver';
import { createStorage, Storage } from '@shared/libs/storage';
import { STORES } from '@shared/config/storage';
import { PROFILE_SCHEMA_VERSION, doctorBlocks, type Profile } from '../types';
import { PROFILE_KEY, deleteProfile, profileEntry, readProfile, saveProfile } from '../api';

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
  healthDetails: '',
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

  it('a version-0 record is read as the current version with doctorConfirmed false, and reading does not write back', async () => {
    const storage = makeStorage();
    await storage.put(STORES.profile, PROFILE_KEY, { schemaVersion: 0, goal: 'mass' });
    const read = await readProfile(storage);
    expect(read).toEqual({
      ...((await storage.get(STORES.profile, PROFILE_KEY)) as object),
      schemaVersion: PROFILE_SCHEMA_VERSION,
      doctorConfirmed: false,
      healthDetails: '',
    });
    expect(read?.doctorConfirmed).toBe(false);
    expect(read?.schemaVersion).toBe(PROFILE_SCHEMA_VERSION);
    // the stored row is still version 0 — read does not write
    expect(await storage.get(STORES.profile, PROFILE_KEY)).toMatchObject({ schemaVersion: 0 });
  });

  it('a version-1 record reads with healthDetails empty and keeps its confirmation', async () => {
    const storage = makeStorage();
    await storage.put(STORES.profile, PROFILE_KEY, { schemaVersion: 1, goal: 'mass', doctorConfirmed: true });
    const read = await readProfile(storage);
    expect(read).toMatchObject({ schemaVersion: PROFILE_SCHEMA_VERSION, healthDetails: '', doctorConfirmed: true });
  });

  it('doctorBlocks is true only for a doctor flag that is not confirmed', () => {
    expect(doctorBlocks({ bloodPressure: true }, false)).toBe(true);
    expect(doctorBlocks({ bloodPressure: true }, true)).toBe(false);
    expect(doctorBlocks({}, false)).toBe(false);
    expect(doctorBlocks(undefined, false)).toBe(false);
    expect(doctorBlocks({ diabetes: true } as never, false)).toBe(false);
  });

  it('a record newer than this build is refused with too-new', async () => {
    const storage = makeStorage();
    await storage.put(STORES.profile, PROFILE_KEY, { schemaVersion: PROFILE_SCHEMA_VERSION + 1, goal: 'mass' });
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

  it('profileEntry gives the profile store entry', () => {
    const value = profile();
    expect(profileEntry(value)).toEqual({ store: 'profile', key: 'current', value });
  });

  it('profileEntry refuses a wrong schemaVersion', () => {
    expect(() => profileEntry({ ...profile(), schemaVersion: 1 })).toThrow(RangeError);
  });
});
