/* tests for features/install/model/startPersist — which answer, and when the browser is asked. */
import { describe, expect, it, vi } from 'vitest';
import { createMemoryDriver } from '@shared/libs/storage/testing/memory-driver';
import { createStorage } from '@shared/libs/storage';
import { STORES } from '@shared/config/storage';
import { PROFILE_SCHEMA_VERSION, saveProfile, type Profile } from '@entities/profile';
import { askPersistOnStart } from '../model/startPersist';

const ALL = [STORES.profile, STORES.settings, STORES.bodyWeight, STORES.plan];
const harness = () => {
  const driver = createMemoryDriver(ALL);
  return { driver, storage: createStorage(driver, ALL) };
};
const profile = (): Profile => ({
  schemaVersion: PROFILE_SCHEMA_VERSION,
  goal: 'mass',
  heightCm: 180,
  weightKg: 80,
  age: 30,
  experience: 'beginner',
  breakMonths: 0,
  days: ['mon'],
  minutes: 45,
  equipment: [],
  soreAreas: [],
  medical: {
    heart: false, bloodPressure: false, surgery: false, freshInjury: false,
    diabetes: false, kidney: false, stomach: false,
  },
  doctorConfirmed: true,
  healthDetails: '',
});
const notGranted = async () => 'not-granted' as const;

describe('askPersistOnStart', () => {
  it('does not ask when the data is kept already', async () => {
    const { storage } = harness();
    const askPersist = vi.fn(async () => 'granted' as const);
    expect(await askPersistOnStart({ readPersisted: async () => 'granted', askPersist, storage })).toBe('kept-already');
    expect(askPersist).not.toHaveBeenCalled();
  });

  it('reports unsupported without asking', async () => {
    const { storage } = harness();
    const askPersist = vi.fn(async () => 'granted' as const);
    expect(await askPersistOnStart({ readPersisted: async () => 'unsupported', askPersist, storage })).toBe('unsupported');
    expect(askPersist).not.toHaveBeenCalled();
  });

  it('does not ask without a profile', async () => {
    const { storage } = harness();
    const askPersist = vi.fn(async () => 'granted' as const);
    expect(await askPersistOnStart({ readPersisted: notGranted, askPersist, storage })).toBe('no-profile');
    expect(askPersist).not.toHaveBeenCalled();
  });

  it('asks once with a profile and reports granted', async () => {
    const { storage } = harness();
    await saveProfile(profile(), storage);
    const askPersist = vi.fn(async () => 'granted' as const);
    expect(await askPersistOnStart({ readPersisted: notGranted, askPersist, storage })).toBe('asked-granted');
    expect(askPersist).toHaveBeenCalledTimes(1);
  });

  it('reports denied', async () => {
    const { storage } = harness();
    await saveProfile(profile(), storage);
    const askPersist = vi.fn(async () => 'denied' as const);
    expect(await askPersistOnStart({ readPersisted: notGranted, askPersist, storage })).toBe('asked-denied');
    expect(askPersist).toHaveBeenCalledTimes(1);
  });

  it('reports read-error and does not ask when the storage read throws', async () => {
    const { driver, storage } = harness();
    await saveProfile(profile(), storage);
    driver.failNextRead();
    const askPersist = vi.fn(async () => 'granted' as const);
    expect(await askPersistOnStart({ readPersisted: notGranted, askPersist, storage })).toBe('read-error');
    expect(askPersist).not.toHaveBeenCalled();
  });
});
