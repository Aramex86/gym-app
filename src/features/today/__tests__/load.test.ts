/* tests for features/today/model/load — ready, missing and error states over an in-memory storage. */
import { describe, expect, it } from 'vitest';
import { createMemoryDriver } from '@shared/libs/storage/testing/memory-driver';
import { createStorage } from '@shared/libs/storage';
import { STORES } from '@shared/config/storage';
import { PROFILE_SCHEMA_VERSION, saveProfile, type Profile } from '@entities/profile';
import { saveProfileWithPlan, type PlanContent } from '@entities/plan';
import { loadToday } from '../model/load';

const ALL = [STORES.profile, STORES.settings, STORES.bodyWeight, STORES.plan, STORES.workout];
const harness = () => createStorage(createMemoryDriver(ALL), ALL);
const profile: Profile = {
  schemaVersion: PROFILE_SCHEMA_VERSION,
  goal: 'mass',
  heightCm: 180,
  weightKg: 80,
  age: 30,
  experience: 'beginner',
  breakMonths: 0,
  days: ['mon'],
  minutes: 60,
  equipment: [],
  soreAreas: [],
  medical: {
    heart: false, bloodPressure: false, surgery: false, freshInjury: false,
    diabetes: false, kidney: false, stomach: false,
  },
  doctorConfirmed: true,
  healthDetails: '',
};
const day = { weekDay: 'mon' as const, title: 'Всё тело', exercises: [] };
const content: PlanContent = {
  status: 'ready',
  startDate: '2027-01-04',
  weeks: ([1, 2, 3, 4] as const).map((week) => ({ week, intro: week <= 2, days: [day] })),
};
const basis = { soreAreas: [], doctorFlags: [], doctorConfirmed: false, healthDetails: '' };
const MONDAY = new Date(2027, 0, 11);

const withPlan = async () => {
  const storage = harness();
  await saveProfileWithPlan(profile, content, basis, storage, new Date(2026, 11, 30));
  return storage;
};

describe('loadToday', () => {
  it('ready on a training day', async () => {
    const result = await loadToday(await withPlan(), MONDAY);
    expect(result.kind).toBe('ready');
    if (result.kind === 'ready') expect(result.screen.card.action?.label).toBe('Начать тренировку');
  });

  it('missing without a plan', async () => {
    const storage = harness();
    await saveProfile(profile, storage);
    expect((await loadToday(storage, MONDAY)).kind).toBe('missing');
  });

  it('error on a plan record from a newer schema', async () => {
    const storage = await withPlan();
    // WHY: review P2 - a valid stored plan where only schemaVersion differs
    for (const { key, value } of await storage.list(STORES.plan)) {
      await storage.put(STORES.plan, key, { ...(value as object), schemaVersion: 2 });
    }
    expect((await loadToday(storage, MONDAY)).kind).toBe('error');
  });

  it('error on a workout record from a newer schema', async () => {
    const storage = await withPlan();
    await storage.put(STORES.workout, 'a', { schemaVersion: 3, id: 'a', date: '2027-01-04' });
    expect((await loadToday(storage, MONDAY)).kind).toBe('error');
  });
});
