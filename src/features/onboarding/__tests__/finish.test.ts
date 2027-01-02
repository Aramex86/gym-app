/* tests for features/onboarding/model/finish — saved, blocked and failed, with a memory driver. */
import { describe, expect, it, vi } from 'vitest';
import { createMemoryDriver } from '@shared/libs/storage/testing/memory-driver';
import { createStorage } from '@shared/libs/storage';
import { STORES } from '@shared/config/storage';
import { EMPTY_DRAFT, readProfile, type OnboardingDraft } from '@entities/profile';
import { readCurrentPlan } from '@entities/plan';
import { finishOnboarding } from '../model/finish';

const ALL = [STORES.profile, STORES.settings, STORES.bodyWeight, STORES.plan];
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
  it('saves a complete draft as the profile and plan version 1', async () => {
    const { storage } = harness();
    expect(await finishOnboarding(DRAFT, storage)).toBe('saved');
    expect(await readProfile(storage)).toMatchObject({ goal: 'comeback', days: ['tue', 'thu'], minutes: 60, healthDetails: '' });
    const plan = await readCurrentPlan(storage);
    expect(plan).toMatchObject({ version: 1, status: 'ready' });
    if (plan?.status !== 'ready') throw new Error('plan is not ready');
    expect(plan.weeks[0].days.map((d) => d.weekDay)).toEqual(['tue', 'thu']);
  });

  it('writes nothing while a doctor flag is not confirmed', async () => {
    const { storage } = harness();
    expect(await finishOnboarding({ ...DRAFT, doctorFlags: ['bloodPressure'] }, storage)).toBe('blocked');
    expect(await readProfile(storage)).toBeNull();
    expect(await readCurrentPlan(storage)).toBeNull();
  });

  it('reports a failed write and leaves no profile and no plan', async () => {
    const { driver, storage } = harness();
    driver.failNextWrite();
    expect(await finishOnboarding(DRAFT, storage)).toBe('failed');
    expect(await readProfile(storage)).toBeNull();
    expect(await readCurrentPlan(storage)).toBeNull();
  });

  it('a second finish makes version 2', async () => {
    const { storage } = harness();
    await finishOnboarding(DRAFT, storage);
    await finishOnboarding(DRAFT, storage);
    expect((await readCurrentPlan(storage))?.version).toBe(2);
  });

  it('starts on the next training day after the press', async () => {
    const { storage } = harness();
    // 2026-12-30 is a Wednesday; the next of tue/thu is Thursday.
    await finishOnboarding(DRAFT, storage, new Date(2026, 11, 30));
    const plan = await readCurrentPlan(storage);
    expect(plan?.status === 'ready' && plan.startDate).toBe('2026-12-31');
  });

  describe('persistent storage question', () => {
    const NOW = new Date(2026, 11, 30);

    it('asks once after a save', async () => {
      const { storage } = harness();
      const spy = vi.fn().mockResolvedValue(true);
      expect(await finishOnboarding(DRAFT, storage, NOW, spy)).toBe('saved');
      expect(spy).toHaveBeenCalledTimes(1);
    });

    it('does not ask when blocked', async () => {
      const { storage } = harness();
      const spy = vi.fn().mockResolvedValue(true);
      expect(await finishOnboarding({ ...DRAFT, doctorFlags: ['bloodPressure'] }, storage, NOW, spy)).toBe('blocked');
      expect(spy).toHaveBeenCalledTimes(0);
    });

    it('does not ask when the write failed', async () => {
      const { driver, storage } = harness();
      driver.failNextWrite();
      const spy = vi.fn().mockResolvedValue(true);
      expect(await finishOnboarding(DRAFT, storage, NOW, spy)).toBe('failed');
      expect(spy).toHaveBeenCalledTimes(0);
    });

    it('stays saved when the question rejects', async () => {
      const { storage } = harness();
      const spy = vi.fn().mockRejectedValue(new Error('no'));
      expect(await finishOnboarding(DRAFT, storage, NOW, spy)).toBe('saved');
      await Promise.resolve();
      expect(spy).toHaveBeenCalledTimes(1);
    });
  });
});
