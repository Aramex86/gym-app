/* tests for features/onboarding/model — pure flow rules and the async loaders. */
import { describe, expect, it } from 'vitest';
import { createMemoryDriver } from '@shared/libs/storage/testing/memory-driver';
import { createStorage, type Storage } from '@shared/libs/storage';
import { STORES } from '@shared/config/storage';
import { EMPTY_DRAFT, PROFILE_KEY, saveOnboardingDraft, saveProfile, type Profile } from '@entities/profile';
import { bodyValues, breakValues, canLeaveGoal, gateView, nextStep, prevStep } from '../model/flow';
import { loadDraft, loadProfileStatus } from '../model/load';

const ALL = [STORES.profile, STORES.settings, STORES.bodyWeight];
const makeStorage = (): Storage => createStorage(createMemoryDriver(ALL), ALL);
const STEP_3 = {
  ...EMPTY_DRAFT,
  step: 3,
  goal: 'mass' as const,
  heightCm: 182,
  weightKg: 84,
  age: 35,
  breakMonths: 8,
  experience: 'advanced' as const,
};

describe('flow rules', () => {
  it('moves between steps inside 1..6', () => {
    expect(nextStep(3)).toBe(4);
    expect(nextStep(6)).toBe(6);
    expect(prevStep(1)).toBe(1);
    expect(prevStep(3)).toBe(2);
  });

  it('fills defaults and clamps to the ranges', () => {
    expect(bodyValues(EMPTY_DRAFT)).toEqual({ heightCm: 175, weightKg: 75, age: 30 });
    expect(bodyValues({ ...EMPTY_DRAFT, heightCm: 250 }).heightCm).toBe(220);
    expect(breakValues(EMPTY_DRAFT)).toEqual({ breakMonths: 6, experience: 'intermediate' });
  });

  it('allows leaving the goal screen only with a goal', () => {
    expect(canLeaveGoal(EMPTY_DRAFT)).toBe(false);
    expect(canLeaveGoal({ ...EMPTY_DRAFT, goal: 'cut' })).toBe(true);
  });

  it('maps every profile status to a gate view', () => {
    expect(gateView('loading')).toBe('wait');
    expect(gateView('none')).toBe('redirect');
    expect(gateView('error')).toBe('error');
    expect(gateView('done')).toBe('show');
  });
});

describe('loaders', () => {
  it('gives the empty draft on empty storage', async () => {
    expect(await loadDraft(makeStorage())).toEqual(EMPTY_DRAFT);
  });

  it('resumes on step 3 with the answers', async () => {
    const storage = makeStorage();
    await saveOnboardingDraft(STEP_3, storage);
    expect(await loadDraft(storage)).toMatchObject({ ...STEP_3, weightDate: expect.any(String) });
  });

  it('going back keeps every answer', async () => {
    const storage = makeStorage();
    await saveOnboardingDraft(STEP_3, storage);
    await saveOnboardingDraft({ ...(await loadDraft(storage)), step: 2 }, storage);
    expect(await loadDraft(storage)).toMatchObject({ ...STEP_3, step: 2, weightDate: expect.any(String) });
  });

  it('reports none, done and error for the profile', async () => {
    const empty = makeStorage();
    expect(await loadProfileStatus(empty)).toBe('none');

    const done = makeStorage();
    await saveProfile({ schemaVersion: 1 } as Profile, done);
    expect(await loadProfileStatus(done)).toBe('done');

    const broken = makeStorage();
    await broken.put(STORES.profile, PROFILE_KEY, { schemaVersion: 2 });
    expect(await loadProfileStatus(broken)).toBe('error');
  });
});
