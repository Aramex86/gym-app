/* tests for entities/plan/api — save, versions, restart, failures, over an in-memory storage. */
import { describe, expect, it } from 'vitest';
import { createMemoryDriver } from '@shared/libs/storage/testing/memory-driver';
import { createStorage, MigrationError } from '@shared/libs/storage';
import { STORES } from '@shared/config/storage';
import { PROFILE_SCHEMA_VERSION, readProfile, type Profile } from '@entities/profile';
import { readCurrentPlan, savePlanVersion, saveProfileWithPlan } from '../api';
import type { HealthBasis, PlanContent } from '../types';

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
const basis: HealthBasis = { soreAreas: [], doctorFlags: [], doctorConfirmed: false, healthDetails: '' };
const ready: PlanContent = {
  status: 'ready',
  startDate: '2026-12-31',
  weeks: [{
    week: 1,
    intro: true,
    days: [{ weekDay: 'thu', title: 'Всё тело', exercises: [] }],
  }],
};
const NOW = new Date(2026, 11, 30);

describe('plan api', () => {
  it('saves the profile and plan version 1', async () => {
    const { storage } = harness();
    await saveProfileWithPlan(profile(), ready, basis, storage, NOW);
    expect(await readCurrentPlan(storage)).toMatchObject({ version: 1, createdOn: '2026-12-30', basis, ...ready });
    expect(await readProfile(storage)).toEqual(profile());
  });

  it('a second save is version 2 and keeps version 1', async () => {
    const { storage } = harness();
    await saveProfileWithPlan(profile(), ready, basis, storage, NOW);
    await saveProfileWithPlan(profile(), ready, basis, storage, NOW);
    expect((await readCurrentPlan(storage))?.version).toBe(2);
    expect(await storage.list(STORES.plan)).toHaveLength(2);
  });

  it('returns the same plan after a restart', async () => {
    const { driver, storage } = harness();
    await saveProfileWithPlan(profile(), ready, basis, storage, NOW);
    const first = await readCurrentPlan(storage);
    const second = await readCurrentPlan(createStorage(driver, ALL));
    expect(second).toEqual(first);
  });

  it('a failed write leaves no profile and no plan', async () => {
    const { driver, storage } = harness();
    driver.failNextWrite();
    await expect(saveProfileWithPlan(profile(), ready, basis, storage, NOW)).rejects.toThrow();
    expect(await readProfile(storage)).toBeNull();
    expect(await storage.list(STORES.plan)).toHaveLength(0);
  });

  it('a record with a newer schemaVersion rejects with MigrationError', async () => {
    const { storage } = harness();
    await storage.put(STORES.plan, '000001', { schemaVersion: 2, version: 1 });
    await expect(readCurrentPlan(storage)).rejects.toBeInstanceOf(MigrationError);
  });

  it('stores and reads back not-enough', async () => {
    const { storage } = harness();
    await saveProfileWithPlan(profile(), { status: 'not-enough' }, basis, storage, NOW);
    expect(await readCurrentPlan(storage)).toMatchObject({ status: 'not-enough', version: 1 });
  });

  it('an empty store reads as null', async () => {
    expect(await readCurrentPlan(harness().storage)).toBeNull();
  });

  it('savePlanVersion writes version 2 and the extra entry together', async () => {
    const { storage } = harness();
    await saveProfileWithPlan(profile(), ready, basis, storage, NOW);
    const extra = [{ store: STORES.settings, key: 'x', value: { a: 1 } }];
    const stored = await savePlanVersion(ready, basis, extra, storage, NOW);
    expect(stored.version).toBe(2);
    expect(await storage.list(STORES.plan)).toHaveLength(2);
    expect(await storage.get(STORES.settings, 'x')).toEqual({ a: 1 });
  });

  it('a failed savePlanVersion rejects and keeps only version 1', async () => {
    const { driver, storage } = harness();
    await saveProfileWithPlan(profile(), ready, basis, storage, NOW);
    const failing = createStorage({ ...driver, replaceAll: () => Promise.reject(new Error('boom')) }, ALL);
    const extra = [{ store: STORES.settings, key: 'x', value: { a: 1 } }];
    await expect(savePlanVersion(ready, basis, extra, failing, NOW)).rejects.toThrow();
    expect(await storage.list(STORES.plan)).toHaveLength(1);
    expect(await storage.get(STORES.settings, 'x')).toBeUndefined();
  });
});
