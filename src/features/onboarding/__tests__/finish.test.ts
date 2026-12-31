/* tests for features/onboarding/model/finish — saved, blocked and failed, with a memory driver. */
import { describe, expect, it } from 'vitest';
import { createMemoryDriver } from '@shared/libs/storage/testing/memory-driver';
import { createStorage } from '@shared/libs/storage';
import { STORES } from '@shared/config/storage';
import { EMPTY_DRAFT, readProfile, type OnboardingDraft } from '@entities/profile';
import { finishOnboarding } from '../model/finish';

const ALL = [STORES.profile, STORES.settings, STORES.bodyWeight];
const harness = () => {
  const driver = createMemoryDriver(ALL);
  return { driver, storage: createStorage(driver, ALL) };
};
const DRAFT: OnboardingDraft = {
  ...EMPTY_DRAFT,
  step: 6,
  goal: 'comeback',
  days: ['tue', 'thu'],
  equipment: ['machines'],
};

describe('finishOnboarding', () => {
  it('saves a complete draft as the profile', async () => {
    const { storage } = harness();
    expect(await finishOnboarding(DRAFT, storage)).toBe('saved');
    expect(await readProfile(storage)).toMatchObject({ goal: 'comeback', days: ['tue', 'thu'], minutes: 60, healthDetails: '' });
  });

  it('writes nothing while a doctor flag is not confirmed', async () => {
    const { storage } = harness();
    expect(await finishOnboarding({ ...DRAFT, doctorFlags: ['bloodPressure'] }, storage)).toBe('blocked');
    expect(await readProfile(storage)).toBeNull();
  });

  it('reports a failed write and leaves no profile', async () => {
    const { driver, storage } = harness();
    driver.failNextWrite();
    expect(await finishOnboarding(DRAFT, storage)).toBe('failed');
    expect(await readProfile(storage)).toBeNull();
  });
});
